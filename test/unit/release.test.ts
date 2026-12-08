import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { releaseChangelog, releaseNotes } from '../../scripts/release-changelog.ts';

const REPO = 'https://github.com/owner/repo';

describe('releaseChangelog', () => {
	test('turns the unreleased heading into the new version, linked to the diff', () => {
		let before = [
			'# Changelog',
			'',
			'## [Unreleased]',
			'',
			'### Changed',
			'',
			'- New.',
			'',
			'',
			'## [0.1.0] - 2026-12-04',
			'',
			'- Old.',
			'',
			'',
			`[Unreleased]: ${REPO}/compare/v0.1.0...HEAD`,
			`[0.1.0]: ${REPO}/releases/tag/v0.1.0`,
			'',
		];
		let after = [
			'# Changelog',
			'',
			'## [0.1.1] - 2026-12-08',
			'',
			'### Changed',
			'',
			'- New.',
			'',
			'',
			'## [0.1.0] - 2026-12-04',
			'',
			'- Old.',
			'',
			'',
			`[0.1.1]: ${REPO}/compare/v0.1.0...v0.1.1`,
			`[0.1.0]: ${REPO}/releases/tag/v0.1.0`,
			'',
		];

		assert.equal(releaseChangelog(before.join('\r\n'), '0.1.1', '2026-12-08', REPO), after.join('\r\n'));
	});

	test('the first release links to its tag, starts the list of links and gets two blank lines before its heading', () => {
		let before = ['# Changelog', '', 'Intro.', '', '## [Unreleased]', '', '- First.', ''];
		let after = [
			'# Changelog',
			'',
			'Intro.',
			'',
			'',
			'## [0.1.0] - 2026-12-04',
			'',
			'- First.',
			'',
			'',
			`[0.1.0]: ${REPO}/releases/tag/v0.1.0`,
			'',
		];

		assert.equal(releaseChangelog(before.join('\n'), '0.1.0', '2026-12-04', REPO), after.join('\n'));
	});

	test('refuses to release without entries, without the heading, or the same version twice', () => {
		let release = (changelog: string[], version = '0.2.0') => () => releaseChangelog(changelog.join('\n'), version, '2026-12-08', REPO);
		let links = [`[0.1.0]: ${REPO}/releases/tag/v0.1.0`, ''];

		assert.throws(release(['## [Unreleased]', '', '', '## [0.1.0] - 2026-12-04', '', '- Old.']), /nothing under \[Unreleased\]/);
		assert.throws(release(['## [Unreleased]', '', '', ...links]), /nothing under \[Unreleased\]/);
		assert.throws(release(['## [0.1.0] - 2026-12-04', '', '- Old.']), /no "## \[Unreleased\]" heading/);
		assert.throws(release(['## [Unreleased]', '', '- New.', '', '## [0.1.0] - 2026-12-04'], '0.1.0'), /already has a \[0\.1\.0\] heading/);
	});
});

describe('releaseNotes', () => {
	let changelog = [
		'# Changelog',
		'',
		'',
		'## [0.1.1] - 2026-12-08',
		'',
		'### Changed',
		'',
		'- New.',
		'',
		'',
		'### Development',
		'',
		'- Tooling.',
		'',
		'',
		'## [0.1.0] - 2026-12-04',
		'',
		'Initial release.',
		'',
		'',
		`[0.1.1]: ${REPO}/compare/v0.1.0...v0.1.1`,
		`[0.1.0]: ${REPO}/releases/tag/v0.1.0`,
		'',
	].join('\r\n');

	test('returns one version\'s entries, without its heading, the other versions or the links', () => {
		assert.equal(releaseNotes(changelog, '0.1.1'), '### Changed\n\n- New.\n\n\n### Development\n\n- Tooling.');
		assert.equal(releaseNotes(changelog, '0.1.0'), 'Initial release.');
	});

	test('refuses a version that is missing or has no entries', () => {
		assert.throws(() => releaseNotes(changelog, '0.2.0'), /no \[0\.2\.0\] heading/);
		assert.throws(() => releaseNotes('## [0.2.0] - 2026-12-09\n\n\n## [0.1.0] - 2026-12-04\n\n- Old.\n', '0.2.0'), /nothing under \[0\.2\.0\]/);
	});
});
