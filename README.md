# File Worksets

A focused, Explorer-like sidebar for the files that matter to the task at hand.
Pick files and folders from anywhere in the workspace and save them as a workset.

Switching worksets only changes which files the sidebar shows. It doesn't open or close any tabs.

![The Workset and Worksets views in the Explorer, with the status bar hover](images/screenshot.png)

- **Workset** view: only the active workset's files, grouped by folder like the Explorer.
- **Worksets** view: lists all saved worksets. Click one to activate it, or expand it to browse its files.
- **Switch/New Workset…** quick pick (also from the status bar) for keyboard navigation.
- Names of files and folders in the active workset are **colored** in the Explorer and editor tabs.
	- Use `fileWorksets.explorerDecoration` to switch to a badge or turn it off, and `fileWorksets.worksetFileForeground` in `workbench.colorCustomizations` to change the color.
- Add files or whole folders from the Explorer context menu, the editor tab menu, drag and drop, or the Workset view toolbar.
- Add the files committed on the current Git branch or the files changed in a commit. Each workset records the branch and commit it was created at.
- Files you edit are added to the active workset automatically. You can switch this to opened files or turn it off with `fileWorksets.autoAdd` or the toggle in the Workset view title bar.


## Getting started

1. Right-click a file or folder in the Explorer and choose **Add to Active Workset**. If no workset is active, a new one is created. The file shows up in the **Workset** view in the Explorer sidebar. You can also drag and drop files to add them.
2. Keep working. Files you edit are added to the active workset automatically.
3. Click the **status bar** item or in the **Worksets** list view to switch to another workset or create a new one.

New worksets have no name and are shown by their creation time until you rename them (pencil button or <kbd>F2</kbd>).


## Storage

By default worksets are saved in VS Code's per-workspace extension storage. Nothing is written to the repository, and each workspace and editor keeps its own worksets.

To share worksets through the repository, set `fileWorksets.storageLocation` to `workspaceFolder`. They're then saved to `.vscode/file-worksets.json` as workspace-relative paths, which you can commit or add to `.gitignore`.

The active workset and last-used times are always kept in VS Code's per-workspace storage, so switching worksets never changes the file.


## Development

Requires Node 26 (`nvm use`).

```sh
npm install
npm run build          # bundle to dist/extension.cjs
npm run typecheck
npm run lint           # ESLint: tabs, `let` over `const`
npm run test:unit      # pure logic, runs TypeScript directly in Node
npm run test:integration   # runs inside a downloaded VS Code
npm test               # typecheck + lint + unit + integration
npm run package        # build a .vsix, install with: code --install-extension .\file-worksets-X.Y.Z.vsix
npm run build:icons    # rebuild resources/file-worksets.ttf from design/*.svg
```

To check the minimum VS Code version in `engines.vscode`, run the integration tests against it: `VSCODE_TEST_VERSION=1.90.0 npm run test:integration` (PowerShell: `$env:VSCODE_TEST_VERSION='1.90.0'; npm run test:integration`). Keep `@types/vscode` at that same version, so the type check flags newer APIs.

Press <kbd>F5</kbd> in VS Code to launch an Extension Development Host.


### Releasing

Commit everything first, then run:

```sh
npm version patch        # or minor, major, or an exact version such as 0.2.0
git push --follow-tags   # the release commit and its tag; the tag starts the publish workflow
```

`npm version` does this:

1. `preversion` checks that `CHANGELOG.md` has entries under `[Unreleased]` and runs the tests.
2. `version` runs `scripts/release-changelog.ts`, which turns the `[Unreleased]` heading into the new version's, with today's date and a link to the changes on GitHub.
3. npm commits the version bump and the changelog as "release X.Y.Z", and tags the commit `vX.Y.Z`.

Pushing the tag starts `.github/workflows/publish.yml` on GitHub Actions. It checks that the tag matches the version in `package.json`, builds the `.vsix` and publishes it with `vsce publish --oidc`. Then it creates a GitHub release for the tag, with the same `.vsix` attached and that version's `CHANGELOG.md` entries as its text. It doesn't run the tests; `preversion` already has.

The workflow signs in through Marketplace Trusted Publishing, so no access token is stored. That needs a policy, created once: on the [publisher management page](https://marketplace.visualstudio.com/manage)


### Folders

- `src/`: the extension's source. `src/core/` holds the logic that doesn't depend on VS Code, which is what the unit tests cover.
- `test/`: the `unit/` and `integration/` tests, and `fixtures/` with the workspace the integration tests run in.
- `resources/`: the files shipped in the extension package: the listing icon, the icon font and the dimmed auto-add icons.
- `images/`: the README's screenshots. When packaging, `vsce` rewrites the README's image links to point at this folder on GitHub, so a screenshot only shows on the extension page once it's pushed to the default branch.
- `design/`: the sources for the files in `resources/`.
	- The font's icons as SVGs.
	- The original 1024×1024 listing icon, from which the 256×256 `resources/icon.png` is cropped and masked.
- `scripts/`: development scripts.
- `.github/workflows/`: the GitHub Actions workflow that publishes a release and creates its GitHub release.
- `dist/` and `out/`: build output (the extension bundle and the compiled integration tests). Not in Git.


## Credits

AI-assisted: Designed and tested by the author, coded mostly by AI agents, and reviewed by other frontier AI models.

The icon used for the views and the status bar is based on the `files` icon from [Codicons](https://github.com/microsoft/vscode-codicons) by Microsoft, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). A star was added. The auto-add icons are based on the Codicons `eye` icon (dimmed, or with a pencil added).

The extension listing icon was generated with an AI image model.


## License

[MIT](LICENSE)
