# File Worksets

A focused, Explorer-like sidebar for the files that matter to the task at hand.
Pick files and folders from anywhere in the workspace, save them as a named **workset**.

![The Workset and Worksets views in the Explorer, with the status bar hover](images/screenshot.png)

- **Workset** view: only the active workset's files, grouped by folder like the Explorer.
- **Worksets** view: all saved worksets. Click one to activate it, or expand it to browse its files.
- **Switch/New Workset…** quick pick (also from the status bar) for keyboard navigation.
- Add files or whole folders from the Explorer context menu, the editor tab menu, drag and drop, or the Workset view toolbar.
- Add the files committed on the current Git branch, or changed in a commit, and from the Source Control view. Each workset records the branch and commit it was created at.
- Files you edit are added to the active workset automatically. You can switch this to opened files or turn it off with `fileWorksets.autoAdd` or the toggle in the Workset view title bar.
- Files and folders in the active workset are tinted in the Explorer, editor tabs and other places that show file decorations. You can turn it off with `fileWorksets.explorerDecoration`, and change the color with `fileWorksets.worksetFileForeground` in `workbench.colorCustomizations`.

See [FEATURES.md](FEATURES.md) for the full feature list and what's planned next.


## Storage

By default worksets are saved in VS Code's per-workspace extension storage. Nothing is written to the repository, and each workspace and editor keeps its own worksets. To share worksets through the repository, set `fileWorksets.storageLocation` to `workspaceFolder`. They're then saved to `.vscode/file-worksets.json` as workspace-relative paths, which you can commit or add to `.gitignore`.

New worksets have no name and are shown by their creation time until you rename them (pencil button or <kbd>F2</kbd>). Adding a file while no workset is active creates one.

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
npm run package        # build a .vsix, install with: code --install-extension .\file-worksets-0.1.0.vsix
npm run build:icons    # rebuild resources/file-worksets.ttf from design/*.svg
```

To check the minimum VS Code version in `engines.vscode`, run the integration tests against it: `VSCODE_TEST_VERSION=1.90.0 npm run test:integration` (PowerShell: `$env:VSCODE_TEST_VERSION='1.90.0'; npm run test:integration`). Keep `@types/vscode` at that same version, so the type check flags newer APIs.

Press <kbd>F5</kbd> in VS Code to launch an Extension Development Host.

**Folders:** `resources/` holds the files shipped in the extension package (the listing icon, the icon font and the dimmed auto-add icons). `images/` holds the README's screenshots, which are packaged too, so the README shows them in VS Code's extension page. `design/` holds their sources, which aren't packaged: the font's icons as SVGs, and the original 1024×1024 listing icon, from which the 256×256 `resources/icon.png` is cropped and masked. `scripts/build-icon-font.mjs` (`npm run build:icons`) builds the font from the SVGs. Fonts only hold filled shapes, so it flattens each SVG first (unites its paths and cuts out masks); add new glyphs to its list with a new code point, and reference that in `contributes.icons`.


## License

[MIT](LICENSE).


## Credits

AI-assisted: Designed and tested by the author, coded mostly by AI agents, and reviewed by other frontier AI models.

The icon used for the views and the status bar is based on the `files` icon from [Codicons](https://github.com/microsoft/vscode-codicons) by Microsoft, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). A star was added. The auto-add icons are based on the Codicons `eye` icon (dimmed, or with a pencil added).

The extension listing icon was generated with an AI image model.
