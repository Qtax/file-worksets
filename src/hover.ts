import * as vscode from 'vscode';
import { describeWorkset } from './actions.ts';
import { formatRelativeTime, worksetLabel, type Workset } from './core/model.ts';

/** Space between parts of a hover line and between its links, instead of separator dots. */
const GAP = '&emsp;';

const HOVER_COMMANDS = [
	'fileWorksets.switchWorkset',
	'fileWorksets.createWorkset',
	'fileWorksets.renameWorkset',
	'fileWorksets.addActiveEditor',
	'fileWorksets.addOpenEditors',
	'fileWorksets.deactivateWorkset',
];

export function escapeMarkdown(text: string): string {
	return text.replace(/[\\`*_{}[\]()#+\-.!|<>$]/g, '\\$&');
}

/** Text in the theme's description color; VS Code allows theme colors (`var(--vscode-*)`) in span styles. */
function faded(text: string): string {
	return `<span style="color:var(--vscode-descriptionForeground);">${text}</span>`;
}

function newHover(): vscode.MarkdownString {
	let hover = new vscode.MarkdownString(undefined, true);
	// Only for the faded spans.
	hover.supportHtml = true;
	return hover;
}

/** The workset's details, shared by the status bar and Worksets list hovers. Text can be selected and copied. */
function appendDetails(hover: vscode.MarkdownString, workset: Workset, lastUsed: Readonly<Record<string, string>>): void {
	hover.appendMarkdown(
		`$(file-worksets) **${escapeMarkdown(worksetLabel(workset))}** ${faded(describeWorkset(workset))}  \n`,
	);
	// Relative times, so the hover must be built when shown (or refreshed regularly). Last used is faded on
	// the same line, and left out when it's the same as the creation time.
	let used = lastUsed[workset.id];
	let usedText = used && Math.abs(Date.parse(used) - Date.parse(workset.createdAt)) >= 60_000 ? formatRelativeTime(used) : undefined;
	hover.appendMarkdown(`Created ${escapeMarkdown(formatRelativeTime(workset.createdAt))}${usedText ? ` ${faded(`used ${escapeMarkdown(usedText)}`)}` : ''}`);
	if (workset.git) {
		let branch = workset.git.branch ? `\`${workset.git.branch.replace(/`/g, '')}\` @ ` : '';
		hover.appendMarkdown(`  \n$(git-branch) ${branch}\`${workset.git.commit.slice(0, 7)}\``);
	}
}

/** Hover of a workset in the Worksets list: the same details as the status bar, without actions. */
export function worksetHover(workset: Workset, lastUsed: Readonly<Record<string, string>>): vscode.MarkdownString {
	let hover = newHover();
	appendDetails(hover, workset, lastUsed);
	return hover;
}

/** Rich status bar hover, like Git's: the active workset's details plus command links. */
export function statusBarHover(active: Workset | undefined, lastUsed: Readonly<Record<string, string>>): vscode.MarkdownString {
	let hover = newHover();
	hover.isTrusted = { enabledCommands: HOVER_COMMANDS };
	let link = (icon: string, title: string, command: string): string => `[$(${icon}) ${title}](command:${command} "${title}")`;
	if (active) {
		appendDetails(hover, active, lastUsed);
		hover.appendMarkdown('\n\n---\n\n');
		hover.appendMarkdown(
			[
				link('arrow-swap', 'Switch', 'fileWorksets.switchWorkset'),
				link('edit', 'Rename', 'fileWorksets.renameWorkset'),
				link('add', 'Add Active Editor', 'fileWorksets.addActiveEditor'),
				link('circle-slash', 'Deactivate', 'fileWorksets.deactivateWorkset'),
			].join(GAP),
		);
	} else {
		hover.appendMarkdown('$(file-worksets) **No active workset**\n\nNothing is added automatically. Adding a file creates a new workset.\n\n---\n\n');
		hover.appendMarkdown(
			[
				link('arrow-swap', 'Switch', 'fileWorksets.switchWorkset'),
				link('add', 'New Workset', 'fileWorksets.createWorkset'),
				link('add', 'Add Active Editor', 'fileWorksets.addActiveEditor'),
			].join(GAP),
		);
	}
	return hover;
}
