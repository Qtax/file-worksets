import * as vscode from 'vscode';
import type { WorksetActions } from './actions.ts';
import { commitFromArg, commitPickerMatches, CONFIRM_ABOVE, type HistoryItemRef } from './core/git.ts';
import { formatRelativeTime, type Workset } from './core/model.ts';
import type { ChangeSet, GitRepository, GitService } from './git.ts';
import type { WorksetStore } from './store.ts';
import { ACTIVE_VIEW_ID } from './views.ts';

const STAT_CONCURRENCY = 32;

async function exists(uri: vscode.Uri): Promise<boolean> {
	try {
		await vscode.workspace.fs.stat(uri);
		return true;
	} catch {
		return false;
	}
}

/** Resource URIs from Source Control menu arguments: resource states, or groups of them. */
export function scmUris(args: readonly unknown[]): vscode.Uri[] {
	let uris = new Map<string, vscode.Uri>();
	let visit = (value: unknown): void => {
		if (Array.isArray(value)) {
			value.forEach(visit);
		} else if (typeof value === 'object' && value !== null) {
			let { resourceUri, resourceStates } = value as { resourceUri?: unknown; resourceStates?: unknown };
			if (resourceUri instanceof vscode.Uri) {
				uris.set(resourceUri.toString(), resourceUri);
			} else if (Array.isArray(resourceStates)) {
				visit(resourceStates);
			}
		}
	};
	args.forEach(visit);
	return [...uris.values()];
}

/** Adding files from Git: the current branch, a commit, or Source Control and Timeline items. */
export class GitActions implements vscode.Disposable {
	private readonly git: GitService;
	private readonly actions: WorksetActions;
	private readonly store: WorksetStore;
	private running: string | undefined;
	private readonly busyEmitter = new vscode.EventEmitter<void>();
	/** Fires when a Git add starts or finishes. */
	readonly onDidChangeBusy = this.busyEmitter.event;

	constructor(git: GitService, actions: WorksetActions, store: WorksetStore) {
		this.git = git;
		this.actions = actions;
		this.store = store;
	}

	/** What's being added right now (e.g. "feature/login"), or undefined when idle. */
	get busy(): string | undefined {
		return this.running;
	}

	/**
	 * Runs one Git add at a time, since reading a big branch can take a while. Meanwhile the status bar
	 * and the Workset view show progress, and the Git commands are disabled (`fileWorksets.gitBusy`).
	 */
	private async exclusive(label: string, work: () => Promise<void>): Promise<void> {
		if (this.running !== undefined) {
			vscode.window.setStatusBarMessage(`$(loading~spin) Still adding files from ${this.running}…`, 3000);
			return;
		}
		this.setRunning(label);
		try {
			let title = `Adding files from ${label}…`;
			await vscode.window.withProgress({ location: vscode.ProgressLocation.Window, title }, () =>
				vscode.window.withProgress({ location: { viewId: ACTIVE_VIEW_ID } }, work),
			);
		} finally {
			this.setRunning(undefined);
		}
	}

	private setRunning(label: string | undefined): void {
		this.running = label;
		void vscode.commands.executeCommand('setContext', 'fileWorksets.gitBusy', label !== undefined);
		this.busyEmitter.fire();
	}

	dispose(): void {
		this.busyEmitter.dispose();
	}

	async addBranchFiles(): Promise<void> {
		if (!this.actions.requireWorkspace()) {
			return;
		}
		await this.exclusive(this.git.currentBranch() ?? 'branch', async () => {
			let repo = await this.git.chooseRepository();
			let changes = repo && (await this.git.branchChanges(repo));
			if (!changes) {
				return;
			}
			// Named after the branch: a workset created for this, or an active one that's unnamed and empty.
			let newName = changes.label;
			let active = this.store.active;
			let rename = active && !active.name && active.entries.length === 0 ? active.id : undefined;
			await this.add(changes, newName);
			if (rename && (this.store.get(rename)?.entries.length ?? 0) > 0) {
				this.store.rename(rename, newName);
			}
		});
	}

	/** Adds the files of a commit: `ref` if given (hash, tag, Timeline item), otherwise picked. */
	async addCommitFiles(ref?: unknown, uri?: unknown): Promise<void> {
		if (!this.actions.requireWorkspace()) {
			return;
		}
		let fromUri = uri instanceof vscode.Uri ? this.git.repositoryFor(uri) : undefined;
		let repo = fromUri ?? (await this.git.chooseRepository());
		if (!repo) {
			return;
		}
		let commit = commitFromArg(ref) ?? (await this.pickCommit(repo));
		if (!commit) {
			return;
		}
		let label = /^[0-9a-f]{8,}$/i.test(commit) ? commit.slice(0, 7) : commit;
		await this.exclusive(label, async () => {
			let changes = await this.git.commitChanges(repo, commit);
			if (changes) {
				await this.add(changes);
			}
		});
	}

	/** Adds the files of commits dragged from the Source Control graph, to `target` or the active workset. */
	async addCommits(refs: readonly HistoryItemRef[], target?: Workset): Promise<void> {
		if (refs.length === 0 || !this.actions.requireWorkspace()) {
			return;
		}
		let rootPath = refs.find((ref) => ref.rootPath)?.rootPath;
		let repo = (rootPath && this.git.repositoryFor(vscode.Uri.file(rootPath))) || (await this.git.chooseRepository());
		if (!repo) {
			return;
		}
		let first = refs[0]!.commit.slice(0, 7);
		await this.exclusive(refs.length === 1 ? first : `${refs.length} commits`, () => this.addCommitsFrom(repo, refs, target));
	}

	private async addCommitsFrom(repo: GitRepository, refs: readonly HistoryItemRef[], target?: Workset): Promise<void> {
		let uris = new Map<string, vscode.Uri>();
		let labels: string[] = [];
		for (let { commit } of refs) {
			let changes = await this.git.commitChanges(repo, commit);
			for (let changed of changes?.uris ?? []) {
				uris.set(changed.toString(), changed);
			}
			if (changes) {
				labels.push(changes.label);
			}
		}
		if (uris.size) {
			let label = labels.length <= 3 ? labels.join(', ') : `${labels.length} commits`;
			await this.add({ uris: [...uris.values()], label }, undefined, target);
		}
	}

	/** "Add to Active Workset" on files or change groups in the Source Control view. */
	async addScmResources(...args: unknown[]): Promise<void> {
		let uris = scmUris(args);
		let { existing, missing } = await this.partition(uris);
		if (existing.length === 0) {
			if (missing) {
				void vscode.window.showInformationMessage('File Worksets: The selected files were deleted, so there is nothing to add.');
			}
			return;
		}
		await this.actions.addUris(existing, undefined, { notFound: missing });
	}

	private async add(changes: ChangeSet, newName?: string, target?: Workset): Promise<void> {
		let { existing, missing } = await this.partition(changes.uris);
		if (existing.length === 0) {
			void vscode.window.showInformationMessage(`File Worksets: None of the files from ${changes.label} exist anymore.`);
			return;
		}
		if (existing.length > CONFIRM_ABOVE) {
			let choice = await vscode.window.showWarningMessage(
				`Add ${existing.length} files from ${changes.label}?`,
				{ modal: true },
				'Add',
			);
			if (choice !== 'Add') {
				return;
			}
		}
		await this.actions.addUris(existing, target, { from: changes.label, newName, notFound: missing });
	}

	private async partition(uris: readonly vscode.Uri[]): Promise<{ existing: vscode.Uri[]; missing: number }> {
		let existing: vscode.Uri[] = [];
		for (let start = 0; start < uris.length; start += STAT_CONCURRENCY) {
			let batch = uris.slice(start, start + STAT_CONCURRENCY);
			let found = await Promise.all(batch.map(exists));
			existing.push(...batch.filter((_, index) => found[index]));
		}
		return { existing, missing: uris.length - existing.length };
	}

	private async pickCommit(repo: GitRepository): Promise<string | undefined> {
		type Item = vscode.QuickPickItem & { ref: string };
		let quickPick = vscode.window.createQuickPick<Item>();
		quickPick.placeholder = 'Select a commit, or type or paste a hash, tag or other ref';
		quickPick.matchOnDescription = true;
		quickPick.busy = true;
		let items: Item[] = [];
		let update = (): void => {
			let typed = quickPick.value.trim();
			let { hashMatches, offerRef } = commitPickerMatches(
				typed,
				items.map((item) => item.ref),
			);
			// The picker's own filter only sees short hashes, so matches of a longer hash are forced visible.
			let matched = items.filter((item) => hashMatches.includes(item.ref)).map((item) => ({ ...item, alwaysShow: true }));
			let rest = items.filter((item) => !hashMatches.includes(item.ref));
			let use: Item[] = offerRef ? [{ label: `Use "${typed}"`, description: 'hash, tag or other ref', ref: typed, alwaysShow: true }] : [];
			quickPick.items = [...matched, ...rest, ...use];
		};
		// Registered before loading, so text typed or pasted meanwhile is handled too.
		quickPick.onDidChangeValue(update);
		let result = new Promise<string | undefined>((resolve) => {
			quickPick.onDidAccept(() => {
				let [selected] = quickPick.selectedItems;
				if (!selected) {
					return;
				}
				resolve(selected.ref);
				quickPick.hide();
			});
			quickPick.onDidHide(() => {
				resolve(undefined);
				quickPick.dispose();
			});
		});
		quickPick.show();
		let commits = await this.git.recentCommits(repo);
		let head = repo.state.HEAD?.commit;
		items = commits.map((commit) => ({
			label: commit.message.split('\n')[0] ?? commit.hash,
			description: `${commit.hash.slice(0, 7)}${commit.hash === head ? ' · current' : ''}`,
			detail: [commit.authorName, commit.authorDate && formatRelativeTime(commit.authorDate.toISOString())]
				.filter(Boolean)
				.join(', '),
			ref: commit.hash,
		}));
		update();
		quickPick.busy = false;
		return result;
	}
}
