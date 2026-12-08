/**
 * Stamps CHANGELOG.md for a release. Run by `npm version` through the `preversion` and `version`
 * scripts in package.json, and by the publish workflow for the GitHub release's text:
 *
 *   node scripts/release-changelog.ts --check   only check that there is something to release
 *   node scripts/release-changelog.ts           turn the [Unreleased] heading into the new version's
 *   node scripts/release-changelog.ts --notes   print the entries of the version in package.json
 */
import { readFileSync, writeFileSync } from 'node:fs';

const CHANGELOG = 'CHANGELOG.md';
const UNRELEASED_HEADING = /^## \[Unreleased\]\s*$/i;
const VERSION_HEADING = /^## \[(\d+\.\d+\.\d+[^\]]*)\]/;
const HEADING = /^#{1,6} /;
const UNRELEASED_LINK = /^\[Unreleased\]:/i;
const LINK_DEFINITION = /^\[[^\]]+\]: /;

if (import.meta.main) {
	main();
}

function main() {
	let check = process.argv.includes('--check');
	let manifest = JSON.parse(readFileSync('package.json', 'utf8'));
	// `preversion` runs before the bump, when package.json still has the old version. npm passes the new one,
	// except when the check is run by hand.
	let version = process.env.npm_new_version ?? (check ? 'next' : manifest.version);
	let repository = manifest.repository.url.replace(/^git\+/, '').replace(/\.git$/, '');

	try {
		if (process.argv.includes('--notes')) {
			console.log(releaseNotes(readFileSync(CHANGELOG, 'utf8'), manifest.version));

			return;
		}

		let released = releaseChangelog(readFileSync(CHANGELOG, 'utf8'), version, today(), repository);

		if (!check) {
			writeFileSync(CHANGELOG, released);
			console.log(`${CHANGELOG}: [Unreleased] is now [${version}]`);
		}
	}
	catch (error) {
		console.error(`${CHANGELOG}: ${(error as Error).message}`);
		process.exitCode = 1;
	}
}

/**
 * Turns the `## [Unreleased]` heading into `## [version] - date`, so a released changelog has no
 * unreleased section, and adds the link definition at the end that makes the heading a link to the
 * diff on GitHub.
 */
export function releaseChangelog(changelog: string, version: string, date: string, repository: string): string {
	let eol = changelog.includes('\r\n') ? '\r\n' : '\n';
	let lines = changelog.split(/\r?\n/);
	let unreleased = lines.findIndex((line) => UNRELEASED_HEADING.test(line));

	if (unreleased < 0) {
		throw new Error('no "## [Unreleased]" heading');
	}

	if (lines.some((line) => line.startsWith(`## [${version}]`))) {
		throw new Error(`already has a [${version}] heading`);
	}

	let end = lines.findIndex((line, index) => index > unreleased && (line.startsWith('## ') || LINK_DEFINITION.test(line)));
	let entries = lines.slice(unreleased + 1, end < 0 ? undefined : end);

	if (!entries.some((line) => line.trim())) {
		throw new Error('nothing under [Unreleased] to release');
	}

	let previous = lines.map((line) => VERSION_HEADING.exec(line)?.[1]).find(Boolean);
	lines[unreleased] = `## [${version}] - ${date}`;
	spaceHeading(lines, unreleased);

	return withLinks(lines, version, previous, repository).join(eol);
}

/** The entries under a version's heading, without the heading: the text of that version's GitHub release. */
export function releaseNotes(changelog: string, version: string): string {
	let lines = changelog.split(/\r?\n/);
	let heading = lines.findIndex((line) => line.startsWith(`## [${version}]`));

	if (heading < 0) {
		throw new Error(`no [${version}] heading`);
	}

	let end = lines.findIndex((line, index) => index > heading && (line.startsWith('## ') || LINK_DEFINITION.test(line)));
	let notes = lines.slice(heading + 1, end < 0 ? undefined : end).join('\n').trim();

	if (!notes) {
		throw new Error(`nothing under [${version}]`);
	}

	return notes;
}

/** Two blank lines before a heading, or one when it directly follows another heading. */
function spaceHeading(lines: string[], heading: number) {
	let start = heading;

	while (start > 0 && lines[start - 1] === '') {
		start--;
	}

	if (start > 0) {
		let blanks = HEADING.test(lines[start - 1]!) ? 1 : 2;
		lines.splice(start, heading - start, ...new Array<string>(blanks).fill(''));
	}
}

/** The newest version is compared with the one before it; the first version links to its tag. */
function withLinks(lines: string[], version: string, previous: string | undefined, repository: string): string[] {
	let link = previous
		? `[${version}]: ${repository}/compare/v${previous}...v${version}`
		: `[${version}]: ${repository}/releases/tag/v${version}`;
	let kept = lines.filter((line) => !UNRELEASED_LINK.test(line));
	let first = kept.findIndex((line) => LINK_DEFINITION.test(line));

	if (first >= 0) {
		kept.splice(first, 0, link);

		return kept;
	}

	while (kept.at(-1) === '') {
		kept.pop();
	}

	return [...kept, '', '', link, ''];
}

function today(): string {
	let now = new Date();
	let pad = (value: number) => String(value).padStart(2, '0');

	return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
