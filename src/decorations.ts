import * as vscode from 'vscode';
import { selfAndAncestors } from './core/paths.ts';
import { MISSING_QUERY } from './fileTree.ts';
import type { WorkspaceRoots } from './roots.ts';
import type { WorksetStore } from './store.ts';

export type DecorationStyle = 'badge' | 'color' | 'both' | 'off';

const DEFAULT_BADGE = '★';
const COLOR_ID = 'fileWorksets.worksetFileForeground';

function readStyle(): DecorationStyle {
	let value = vscode.workspace.getConfiguration('fileWorksets').get<string>('explorerDecoration', 'color');
	return value === 'badge' || value === 'both' || value === 'off' ? value : 'color';
}

/** VS Code rejects badges longer than 2 characters. */
function readBadge(): string {
	let value = vscode.workspace.getConfiguration('fileWorksets').get<string>('explorerDecorationBadge', DEFAULT_BADGE).trim();
	return value && value.length <= 2 ? value : DEFAULT_BADGE;
}

/** The ext host caps a decoration change event at 250 URIs (keeping only some folders), so larger ones are split. */
const MAX_EVENT_SIZE = 250;

type Mark = 'entry' | 'contains';

/**
 * Marks the active workset's files and folders wherever VS Code shows file decorations
 * (Explorer, tabs, Open Editors). Contents of folders added as a whole are not marked individually,
 * only the folder itself.
 *
 * Parent folders are colored explicitly ("contains"). VS Code's own propagation (`propagate`) only
 * reaches a parent once it has asked about the child, i.e. after the child was shown, so collapsed
 * folders would stay uncolored until opened. Propagation is kept for VS Code's "contains" dot.
 */
export class WorksetFileDecorations implements vscode.FileDecorationProvider, vscode.Disposable {
	private readonly emitter = new vscode.EventEmitter<vscode.Uri[]>();
	readonly onDidChangeFileDecorations = this.emitter.event;
	private marked = new Map<string, { readonly uri: vscode.Uri; readonly mark: Mark }>();
	private style = readStyle();
	private badge = readBadge();
	private readonly disposables: vscode.Disposable[];
	private readonly store: WorksetStore;
	private readonly roots: WorkspaceRoots;

	constructor(store: WorksetStore, roots: WorkspaceRoots) {
		this.store = store;
		this.roots = roots;
		this.disposables = [
			this.emitter,
			store.onDidChange(() => this.update()),
			vscode.workspace.onDidChangeWorkspaceFolders(() => this.update()),
			vscode.workspace.onDidChangeConfiguration((event) => {
				if (
					event.affectsConfiguration('fileWorksets.explorerDecoration') ||
					event.affectsConfiguration('fileWorksets.explorerDecorationBadge')
				) {
					this.style = readStyle();
					this.badge = readBadge();
					this.update(true);
				}
			}),
		];
		this.update();
	}

	provideFileDecoration(uri: vscode.Uri): vscode.FileDecoration | undefined {
		let active = this.store.active;
		let mark = this.marked.get(uri.toString())?.mark;
		if (this.style === 'off' || !active || uri.query === MISSING_QUERY || !mark) {
			return undefined;
		}
		let color = this.style === 'badge' ? undefined : new vscode.ThemeColor(COLOR_ID);
		if (mark === 'contains') {
			// Only the color; the "contains" dot comes from the children's propagation once they're known.
			return color ? new vscode.FileDecoration(undefined, 'Contains files in active workset', color) : undefined;
		}
		let decoration = new vscode.FileDecoration(
			this.style === 'color' ? undefined : this.badge,
			// Kept short: VS Code adds it to every hover of the file, including in the Workset view.
			'In active workset',
			color,
		);
		decoration.propagate = true;
		return decoration;
	}

	/** Recomputes the marked URIs and refreshes the ones that changed (`all`: every old and new one). */
	private update(all = false): void {
		let next = new Map<string, { uri: vscode.Uri; mark: Mark }>();
		let entries = this.store.active?.entries ?? [];
		for (let entry of entries) {
			let uri = this.roots.uriFor(entry.root, entry.path);
			if (uri) {
				next.set(uri.toString(), { uri, mark: 'entry' });
			}
		}
		for (let entry of entries) {
			for (let path of selfAndAncestors(entry.path).slice(0, -1)) {
				let uri = this.roots.uriFor(entry.root, path);
				if (uri && !next.has(uri.toString())) {
					next.set(uri.toString(), { uri, mark: 'contains' });
				}
			}
		}
		let changed: vscode.Uri[] = [];
		for (let key of new Set([...this.marked.keys(), ...next.keys()])) {
			let before = this.marked.get(key);
			let after = next.get(key);
			if (all || before?.mark !== after?.mark) {
				changed.push((after ?? before)!.uri);
			}
		}
		this.marked = next;
		for (let start = 0; start < changed.length; start += MAX_EVENT_SIZE) {
			this.emitter.fire(changed.slice(start, start + MAX_EVENT_SIZE));
		}
	}

	dispose(): void {
		for (let disposable of this.disposables) {
			disposable.dispose();
		}
	}
}
