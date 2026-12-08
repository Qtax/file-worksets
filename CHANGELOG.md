# Changelog

All notable changes to File Worksets are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).


## [Unreleased]

### Development

- The publish workflow now also creates a GitHub release, with the `.vsix` attached and the changelog entries as its text.


## [0.1.1] - 2026-12-08

### Changed

- Marketplace listing: new description and keywords, to make the extension easier to find.
- README: added "Getting started".


### Development

- Added `AGENTS.md` and `MARKETPLACE-SEARCH.md`. `FEATURES.md` is no longer packaged.
- `npm version` now stamps this file and tags the release.
- New GitHub Actions workflow that publishes the extension when a release tag is pushed.
- Unix line endings everywhere (`.editorconfig`, `.gitattributes`).


## [0.1.0] - 2026-12-04

Initial release.


### Added

- **Workset** view in the Explorer: only the active workset's files, grouped by folder like the Explorer, with compact folders, the Explorer's sort settings, file icons, and Git and problem decorations. Follows the active editor (`explorer.autoReveal`).
- **Worksets** view: all saved worksets, sortable by creation date, last use, or name. Click one to activate it, or expand it to browse its files.
- **Switch/New Workset…** quick pick and a status bar item with a hover showing the active workset's details and actions.
- Create, rename, duplicate, deactivate, and delete worksets, with Undo after deleting.
- Add files and folders from the Explorer and editor tab context menus, the Workset view toolbar, and drag and drop. Folders added as a whole follow their contents on disk.
- Automatic adding of edited or opened files to the active workset (`fileWorksets.autoAdd`).
- Explorer-style file operations in the Workset view: New File/Folder, Rename, Delete, Copy Path, Reveal in Explorer, Open to the Side.
- Git: add the files committed on the current branch or changed in a commit, add files from the Source Control view and Timeline, and drag commits from the Source Control graph. New worksets record the branch and commit they were created at.
- Files deleted in VS Code are removed from worksets and come back if restored within 24 hours. Files missing for other reasons, such as switching branches, are kept and shown as missing.
- Marks for the active workset's files in the Explorer (`fileWorksets.explorerDecoration`).
- Storage in VS Code's workspace storage by default, or in `.vscode/file-worksets.json` to share through the repository (`fileWorksets.storageLocation`).
- Date and time format setting (`fileWorksets.dateTimeFormat`): ISO by default, or VS Code's display language.


[0.1.1]: https://github.com/qtax/file-worksets/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/qtax/file-worksets/releases/tag/v0.1.0
