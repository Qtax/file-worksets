# File Worksets - features and roadmap

## Implemented

### Views

- **In the Explorer by default:** two sections below the folder tree, **Workset** (expanded) and **Worksets** (collapsed at first). There's no Activity Bar icon. Like any view, both can be dragged to another place (another container, the Activity Bar, the panel), and VS Code remembers it.
- **Workset**
  - Shows only the active workset's files, grouped by workspace-relative folder path.
  - Looks like the Explorer:
    - File icon theme.
    - Compact folders (`src \ lib \ deep`, using the OS path separator and thin spaces like the Explorer's margins), following `explorer.compactFolders`. This also applies to subfolder chains inside folders added as a whole.
    - The Explorer's sort settings: `explorer.sortOrder` (`default`, `mixed`, `filesFirst`, `type`; `modified` and `foldersNestsFiles` fall back to `default`) and `explorer.sortOrderLexicographicOptions`.
  - Remaining differences from the Explorer, all due to API limits:
    - The separator in compact folder names isn't dimmed. Extension tree labels are plain text.
    - The parts of a compact folder name can't be selected or targeted individually.
    - No inline rename.
    - No file nesting (`explorer.fileNesting`) and no `explorer.excludeGitIgnore`.
  - Clicking a file opens it (preview mode follows your editor settings). Clicking a folder expands or collapses it. Collapse All is available.
  - Git and problem decorations appear on files, the same as in the Explorer.
  - **Follows the active editor.** The open file is selected and revealed, using the Explorer's own settings:
    - `explorer.autoReveal` turns it on or off. `focusNoScroll` behaves like on, because the tree view API can't select without scrolling.
    - `explorer.autoRevealExclude` skips files under excluded folders, `node_modules` by default.
    - Files included through a folder entry are revealed too. Files that aren't in the workset leave the selection unchanged.
  - The header reads "WORKSET" followed by the active workset's name as a dimmed description (just "WORKSET" when none is active). Both views' `contextualTitle` equals their name, so when one is moved into a container of its own the header is just "WORKSET" or "WORKSETS", without a "File Worksets: " prefix. Whether VS Code also shows the description in that case is up to VS Code. Multi-select is supported.
  - Multi-root workspaces show one top-level node per workspace folder that has entries.
- **Worksets** (the list of worksets)
  - Lists all saved worksets. The active one has a filled check icon.
  - Each item shows its file and folder counts. Its hover has the same content as the status bar hover, without the action links. It's built when you hover, so its relative times are current.
  - Clicking an inactive workset activates it. Expanding any workset browses its files without activating it.
  - Sort by creation date (default, newest first), last used, or name using the title-bar **Sort** button (`fileWorksets.sortOrder`).
- **Status bar item** showing the active workset, with the extension's own icon. The icon (documents with a star; source `design/worksets.svg`) is bundled in an icon font (`resources/file-worksets.ttf`, built by `npm run build:icons`) and contributed as `$(file-worksets)`, which both views and the status bar use, so it follows the theme like built-in icons. Clicking it opens Switch/New Workset. Its hover, like Git's, is compact: the name with faded file and folder counts, then relative times, "Created 2 days ago" with a faded "used 5 min ago" on the same line (left out when it's the creation time; an HTML span in the theme's description color, which VS Code allows in hovers), and the branch and commit it was created at in code style on their own line. The hover is refreshed every minute so the relative times stay current. The text can be selected and copied, plus links: Switch, Rename, Add Active Editor and Deactivate (Switch, New Workset and Add Active Editor when none is active). Turn it off with `fileWorksets.showStatusBarItem`. It can't be a drop target: VS Code's status bar API has no drag and drop.
- **Explorer marks for the active workset.** Names of files and folders in the active workset are tinted with a themeable color, `fileWorksets.worksetFileForeground`. It defaults to the keyword purple of the default themes mixed 30% toward the default text color (`#C79BC4` in Dark+, `#981DB6` in Light+), so it reads as a light tint of normal text. High contrast themes use their `charts.purple`. Extension colors can't be computed from the theme at runtime, so these are fixed values per theme type. Override it with `workbench.colorCustomizations`. Their parent folders get VS Code's small "contains" dot, like Git's.
  - In color mode, parent folders are also tinted, including collapsed ones that haven't been opened yet. VS Code's own propagation only reaches a parent after the child has been shown, so the extension colors parents itself (hover: "Contains files in active workset"). The "contains" dot still appears only once VS Code has seen the child.
  - For folders added as a whole, only the folder itself is marked.
  - The hover just says "In active workset", without the workset's name, since VS Code adds it to every hover of the file (also in the Workset view).
  - `fileWorksets.explorerDecoration` switches between `color` (default; least crowded next to Git's letters), `badge`, `both`, and `off`.
  - The badge text is set with `fileWorksets.explorerDecorationBadge`: ★ by default, at most 2 characters. VS Code only allows text badges, not icons.
  - On files that Git also colors (modified, untracked, …), Git's color may take precedence.
  - VS Code applies file decorations everywhere a file is shown, so the badge also appears in editor tabs, Open Editors, and on the items in the Workset view. An extension can't limit it to the Explorer without also losing Git's decorations in its own views.
- **Welcome content** for when no folder is open. It's only shown once the worksets have loaded. While VS Code starts up, the views show VS Code's thin progress bar instead of briefly flashing an empty state.
- **No active workset** and **empty workset** are shown as rows in the Workset view instead of welcome content, because welcome content hides the tree and the view's message area isn't a drop target either. A hint ("No active workset" / "This workset is empty", with a dimmed "Drop files here to create one" / "…to add them" on the next line; full text in the tooltip) is followed by **Add Active Editor** and **Add All Open Editors** rows that act as buttons (with no active workset, a **Switch/New Workset…** row comes first). Dropping anywhere in the view, including on these rows, creates a new workset or adds to the empty one.
- **No worksets:** the Worksets list shows the same kind of rows ("No worksets", dimmed "Drop files here to create one", then **New Workset**). Dropping there creates a new workset.


### Managing worksets

- Create, rename, duplicate, and delete worksets. The active workset can also be deleted from the Workset view "…" (More Actions) menu. Deleting happens right away, without a confirmation dialog. A notification ("Deleted workset "…".") offers **Undo**, which brings the worksets back with the same ID, name, creation time, files, and last-used time. A deleted active workset becomes active again, unless you've activated another one in the meantime.
- **New worksets have no name.** They're shown by their creation time ("2026-11-20 23:51") until you rename them.
  - **Date and time format** (`fileWorksets.dateTimeFormat`): `iso` (default) is always ISO date and 24-hour time. `locale` follows VS Code's display language, for example "11/20/26, 11:51 PM" in English (US). VS Code doesn't use the operating system's regional format; its locale can be changed with *Configure Display Language* or `"locale"` in `argv.json` (for example `sv` gives ISO dates with an English UI when no Swedish language pack is installed). Applies to unnamed workset names and to dates in hovers (times older than 30 days are shown as a date instead of "… ago").
  - Renaming is easy from several places:
    - The pencil button on the row.
    - <kbd>F2</kbd> in the Worksets list.
    - The right-click menu.
    - The Workset view "…" menu.
    - The rename button in Switch/New Workset.
  - Clearing the name makes the workset unnamed again. Names are only labels (worksets are identified by a stable ID), so several worksets may share a name.
- <kbd>Delete</kbd> (<kbd>Cmd+Backspace</kbd> on macOS) on selected worksets in the Worksets list deletes them, with Undo in the notification. With several worksets selected, all of them are deleted at once, from the key or the context menu. **Delete Workset** in the Command Palette opens a multi-select picker.
- **Switch/New Workset…** (palette, status bar, Workset view toolbar) opens a Quick Pick in the same order as the Worksets list (`fileWorksets.sortOrder`). The active workset is highlighted when it opens (or **No Active Workset** if none is active), so you see where you are. The Quick Pick also has inline rename and delete buttons and a **New Workset** entry. The other workset pickers (Add to Workset…, Copy/Move to Workset…, Delete Workset from the palette) use the same order.
- Switching only updates the sidebar. It never opens or closes tabs, changes Git state, or modifies files. Workset definitions aren't rewritten either; only the active workset and last-used time are recorded in VS Code's workspace state.
- **No active workset** is a valid state for working without a workset in mind. Nothing is auto-added and the Workset view is empty; deleting files in VS Code still removes them from any workset that contains them. You can get there in four ways:
  - **Deactivate Workset** in the Command Palette.
  - The ⊘ button on the active row in the Worksets list, or its context menu.
  - The Workset view "…" menu.
  - **No Active Workset** in Switch/New Workset.
- Explicitly adding files (menu, toolbar, drag and drop) while no workset is active creates a new unnamed workset and activates it.


### Adding and removing

- **Explorer context menu:** **Add to Active Workset** works on single or multi-selections of files and folders. It's the only File Worksets entry there; if no workset is active, a new one is created. **Add to Workset…** (pick the workset) is still in the Command Palette.
- **Editor tab context menu:** the same single entry.
- **Workset view toolbar:** **Add Active Editor** (works for text, custom, notebook, and diff editors), **Add All Open Editors**, and **Remove Active Editor**.
- If no workset is active, a new unnamed workset is created and activated, without asking.
- Adding something that's already included is a no-op, including a file inside an already-added folder. A short status bar message reports what was added.
- A file can belong to any number of worksets.
- **Folder entries** include everything in the folder. The contents come from disk when you expand the folder, so new and deleted files show up automatically. Entries matching `files.exclude` are hidden. Conditional patterns (`"when": "$(basename).ts"`) aren't supported, and invalid patterns are skipped. Folder entries are labeled "entire folder".
- **Remove from Workset** (inline ✕ button or context menu) removes only the reference. Removing an implicit folder or a workspace-root node removes all entries under it, without asking. Files that are shown only because their parent folder was added can't be removed individually; you'll be told which folder includes them.
- **Remove Missing Files from Workset** cleans up references whose files no longer exist.


### Git

Uses VS Code's built-in Git extension, read-only. Without Git or a repository, these commands are hidden. Design and details: [GIT-INTEGRATION.md](GIT-INTEGRATION.md).

- **Add Files from Branch:** adds the files *committed* on the current branch since it left its base branch. Deletions are skipped and renames use the new path; uncommitted and untracked changes aren't included.
  - **Base branch:** `fileWorksets.git.baseBranch`, otherwise detected (`origin/HEAD`, then `main`, `master`, `develop`; never the current branch), otherwise picked once and remembered per repository.
  - If no workset is active, the new one is named after the branch. The same goes for an active workset that's unnamed and empty.
- **Add Files from Commit…:** a picker of recent commits (HEAD marked *current*). Typing or pasting a hash (short or full) shows the matching commit even though the list only displays short hashes; any other hash, tag or ref (no spaces) offers *Use "…"*. Files are compared with the first parent; a root commit with the empty tree. Files that no longer exist are skipped and counted.
- Adding more than 200 files asks for confirmation first.
- **While it runs** (reading a big branch can take a while): the status bar shows a spinner with "Adding files from …", the Workset view shows a progress bar, the empty-state **Add Files from Branch** row turns into a spinning "Adding files…" row, and the Git add commands are disabled (`fileWorksets.gitBusy`). Only one Git add runs at a time; starting another meanwhile just shows "Still adding files from …".
- **Where:** the Workset view "…" menu, the Command Palette, and an **Add Files from Branch** row (showing the branch) in the empty and no-active states.
- **Source Control view:** **Add to Active Workset** on files and on the Staged/Changes/Untracked/Merge groups. Deleted files are skipped.
- **Timeline view:** **Add Files from This Commit to Workset** on Git commits of a file.
- **Source Control graph:**
  - **Drag** one or more commits onto the Workset view (adds to the active workset, or creates one), onto a workset in the Worksets list, or onto empty space there (creates a new workset).
  - **Right-click** on a commit isn't offered: that menu (`scm/historyItem/context`) is still a proposed VS Code API, which Marketplace extensions can't use. See the to-do list.
  - **Files inside an expanded commit** can't be added from the graph: VS Code doesn't let extensions contribute to their context menu (not even as a proposed API), and they don't carry drag data.
- **Created at:** new worksets record the branch and commit they were created at (`"git": { "branch", "commit" }` in storage, plus `root` in multi-root). Shown in the hovers of the status bar item and of worksets in the list (a branch line such as `feature/login` @ `1a2b3c4`), and in the Switch/New Workset picker. Older worksets have no record.


### Auto-add

- The `fileWorksets.autoAdd` setting adds files to the active workset automatically:
  - **Off.**
  - **Opened Files:** files opened in a regular tab. Single-click previews (italic tabs) aren't added until they become regular tabs, for example by double-clicking or editing.
  - **Edited Files** (default): files whose content changes in the active editor. Edits to other files don't count, so Replace All across files and rename refactorings don't add all the files they touch. VS Code doesn't report where an edit came from, so a refactoring that changes the active file does add it.
- A button in the **Workset view** title bar shows whether auto-add is on: an eye for opened files, an eye with a pencil for edited files, and a dimmed eye when it's off (as dim as VS Code's disabled toolbar icons). The pencil variant is a second glyph in the icon font (`$(file-worksets-auto-add-edited)`), so it follows the theme's icon color; the dimmed one is a pair of bundled SVGs, since font icons can't be made transparent in menus. Its tooltip names the mode. Clicking it opens a picker. **Set Auto-Add Mode…** in the Command Palette does the same.
- The button writes to user settings, unless the setting is already defined at workspace level, so it doesn't modify the repo's `.vscode/settings.json`.
- Nothing is added while no workset is active, and you're never prompted. The storage file `.vscode/file-worksets.json` itself is never added.
- A removed file comes back if you open or edit it again while auto-add is on.


### Drag and drop

- From the Explorer or editor tabs onto **Workset view**: adds the items to the active workset. With no active workset, dropping there creates a new one from the dropped items.
- From the Explorer onto a workset in **Worksets**: adds the items to that workset.
- From **Workset view** or another workset onto a workset: copies the items. Dropping an implicit folder copies all entries under it.
- Dragging a whole workset onto another workset, or onto the Workset view, merges its entries.
- Dropping onto empty space in **Worksets** creates a new workset from the dropped items.
- Dragging files out of either view into the editor area opens them.
- **Copy to Workset…** and **Move to Workset…** context menu commands handle explicit copy and move.
- Dropping items onto the workset they came from, or adding only items that are already in the workset, shows "Already in "WORKSET". Nothing changed." in the status bar. VS Code doesn't let extensions show a "not allowed" cursor or suppress the drop highlight for a specific target.


### Explorer-style context menu

VS Code doesn't let extensions reuse the Explorer's own context menu in their views, so the file items in both views get a copy of it. Entries use the same groups and order as the Explorer, and built-in commands are called with the item's URI:

- **Folders:** New File… and New Folder… (nested paths like `a/b.ts` work; the new item is added to the workset and new files open), Find in Folder…
- **Files:** Open to the Side, Open With…, Select for Compare, Compare with Selected, Compare Selected (when two files are selected).
- **Both:** Reveal in File Explorer / Reveal in Finder / Open Containing Folder, Open in Integrated Terminal, Reveal in Explorer View, Copy Path, Copy Relative Path.
- **Rename…** renames on disk through a `WorkspaceEdit`, so other extensions' rename handlers (such as import updates) run. References in all worksets follow.
- **Delete** asks for confirmation and moves the item to the Recycle Bin/Trash (honors `files.enableTrash`). Like any delete done in VS Code, it removes the references from all worksets (see below).
- Workset items at the end: Remove from Workset, Copy to Workset…, Move to Workset….
- **Keyboard shortcuts** in both views, the same as the Explorer's: <kbd>F2</kbd> Rename, <kbd>Ctrl+Enter</kbd> Open to the Side, Copy Path, Copy Relative Path, and Reveal in OS.
  - Rename is <kbd>F2</kbd> on Windows/Linux and <kbd>Enter</kbd> on macOS, the Explorer's defaults. On macOS, <kbd>Cmd+Down</kbd> opens the item, as in the Explorer.
  - On a workset row in the Worksets list, the rename key renames the workset.
  - VS Code doesn't let extensions read your keybindings, so if you've rebound the Explorer's rename, rebind **File Worksets: Rename…** too.
  - Renaming uses an input box at the top of the window. VS Code has no API for inline editing in extension tree views.
  - <kbd>Delete</kbd> (<kbd>Cmd+Backspace</kbd> on macOS) is **Remove from Workset** for files and folders, not delete from disk. On a workset row in the Worksets list, it deletes the workset.
- Not included:
  - Cut/Copy/Paste use the Explorer's internal clipboard.
  - Items contributed by other extensions (Git, Timeline, etc.) only appear in the real Explorer.


### Persistence

- Workset definitions are saved automatically. Where they go depends on `fileWorksets.storageLocation`:
  - **`workspaceState` (default):** VS Code's per-workspace extension storage. It's keyed by the workspace (folder or `.code-workspace` file) and kept separately by each editor (VS Code, Insiders, Cursor, …). Worksets never collide across repos, workspaces, or editors, and nothing is written to the repository. If a `.vscode/file-worksets.json` already exists, it's read until the first change is saved, so existing worksets aren't lost.
  - **`workspaceFolder`:** `.vscode/file-worksets.json` in the first workspace folder, for example to commit and share worksets. The `.vscode` folder is created only when the first workset is saved.
- In repo-file mode, the file is meant to be easy to review and edit by hand:
  - Paths are workspace-relative and always use `/`, including on Windows.
  - Paths are sorted, so diffs stay small.
  - Files and folders are stored in separate lists.
  - Multi-root entries are stored as `{ "root": "<folder name>", "path": "…" }`.
- The active workset and last-used times live in VS Code's workspace state, so switching never changes the repo.
- External changes to the file (manual edits, `git checkout`, `git pull`) are reloaded live.
  - **Outside edits aren't overwritten.** Before saving, the extension checks that the file still holds what it last read or wrote. If someone changed it in the meantime, the outside version is loaded, and a warning says your last change wasn't saved. VS Code's file API has no atomic "write only if unchanged", so an edit landing in the few milliseconds between that check and the write can still be lost.
  - **Unreadable or newer-format files:** if the file can't be parsed, or was written by a newer format version, a warning is shown. Worksets can't be changed until the file is fixed, so nothing is lost or overwritten.
  - **During a storage switch,** changes are blocked until the new location has been read.
- Changing `fileWorksets.storageLocation` copies your worksets to the new location if it's empty. Otherwise the worksets already stored there are loaded.
- Loaded data is validated. Absolute paths, drive letters, and `.`/`..` segments are rejected, so a committed file can't point outside the workspace.


### Missing, deleted and renamed files

- **Deleted in VS Code** (Explorer, Delete commands, refactorings, anything using `onDidDeleteFiles`): the file or folder is removed from **all** worksets automatically. A status bar message says how many items were removed.
- **Restored within 24 hours:** if a deleted path reappears on disk, for example through `git restore`, Discard Changes, undoing the delete, or switching back to a branch, it's added back to the worksets it was removed from. Each reference comes back only once its own path exists again: recreating one file from a deleted folder restores just that file. It's restored into the workspace folder it was deleted from, even if the default folder changed meanwhile. If saving the restore hits an outside edit, the record is kept and the restore is retried once against the loaded version. Pending restores are kept in workspace state, so they survive a reload. After loading, paths that came back while VS Code was closed are restored too.
- **Scales to large deletes:** records are grouped per deleted path and indexed by path, so each file event costs a lookup proportional to the path depth, not a scan of all records. Events are batched (50 ms) into one update per workset, and a path is checked on disk before it's restored, because file events can arrive late. The file watcher's "does this event touch a workset" check is indexed the same way, so a branch switch creating thousands of files stays cheap.
- **Gone from disk for other reasons** (switching git branches, `git checkout`, deleting from a terminal or another app): references are **kept**. They're greyed out with a `!` badge and labeled "missing", and they return to normal when the file reappears. VS Code only fires `onDidDeleteFiles` for its own deletes, which is what makes this distinction possible.
- Renaming or moving files and folders through VS Code (Explorer, refactorings) updates the references in all worksets.
- The views refresh automatically, debounced, when files are created or deleted at or under a referenced path.


### Engineering

- TypeScript (TS 7, strict, `noUncheckedIndexedAccess`), bundled by esbuild into a single CommonJS file. There are no runtime dependencies.
- Code style: tabs for indentation and spaces only for alignment (`.editorconfig`). `let` is used for all bindings; `const` only for top-level UPPER_CASE constants. ESLint enforces both, using `eslint-plugin-prefer-let` with `forceUpperCaseConst`, `@stylistic/indent` set to tabs, and `no-mixed-spaces-and-tabs` set to smart-tabs.
- ESLint uses typescript-eslint, which doesn't support TS 7 yet because TS 7 has no JavaScript API. Two workarounds cover this:
  - `eslint.config.mjs` registers a Node resolve hook that maps `typescript` to `@typescript/typescript6` for ESLint only.
  - An npm `overrides` entry satisfies the peer-dependency range.
  - Remove both once typescript-eslint supports TS 7.
- The pure logic in `src/core/` (paths, model, serialization, tree, glob) has no `vscode` import. It's covered by `node:test` unit tests that run the `.ts` files directly on Node 26.
- Integration tests use `@vscode/test-cli` and run in a real VS Code against a temporary copy of a fixture workspace. They cover adding, no-op re-adds, tree shape, folder entries, persistence, external reloads (including restoring older content), switching without side effects, removal, renames, missing files, and drag-and-drop through the real drag-data serialization.
- Drag and drop between the views carries workset references as a JSON string in a custom MIME type. Tree element objects aren't passed between views, so this is what works. The data is validated when dropped.
- Saves are queued. Reloads wait for pending writes and drop reads that raced with local edits or a storage switch. A failed write is retried on the next change.


## Next / left to do

### Likely next

- [ ] **Exclusions inside folder entries.** Let users remove individual files from a folder entry by storing an `excludes` list on the folder entry.
- [ ] **Undo for reference removals.** Deleting worksets can be undone. Removing files or folders from a workset can't yet; a similar notification could offer Undo there too.
- [ ] **Move semantics for drag and drop.** Drag-and-drop between worksets currently always copies, because the tree DnD API doesn't expose modifier keys. Move is available from the context menu. Possibly add a setting for the default.
- [ ] **More keyboard shortcuts.** The Explorer-equivalent shortcuts inside the views are done. Global ones for Switch/New Workset and "add active editor" are still missing, to avoid conflicts.
- [ ] **Explorer parity gaps.**
  - Cut/Copy/Paste of files.
  - New File/New Folder in the view title bar.
  - Inline rename in the tree. VS Code has no API for it, not even a proposed one; renaming uses an input box.
- [ ] **Filter/find in the Workset view.** The built-in tree find widget works. A filter for workset names in the Worksets view would help when there are many worksets.


### Automation ideas

- [ ] Create a workset from search results, a PR, or Problems.
- [ ] **Right-click a commit in the Source Control graph → Add Files to Workset**, once VS Code finalizes the `contribSourceControlHistoryItemMenu` proposal (`scm/historyItem/context` menu). It has been proposed since January 2024 (VS Code 1.86) and unchanged since August 2024; extensions using proposed APIs can't be published to the Marketplace. It was implemented and then removed for that reason, so the code is in Git history: a command receiving the repository (`rootUri`) and the selected history items (`{ id, parentIds }`), passing their IDs to the same code that handles dragged commits. Until then, commits can be dragged from the graph.
- [ ] Auto-add ignore list (globs such as `**/*.lock` or generated files), or limiting auto-add to files under certain folders.
- [ ] Suggest related files, for example a test next to its source (`foo.ts` ↔ `foo.test.ts`).
- [ ] Optionally restore a workset's editors on switch. This would be opt-in, since switching must have no side effects by default.


### Robustness and polish

- [ ] **Multi-root edge cases.**
  - Entries whose workspace folder isn't open are kept but hidden. Show them as missing under a placeholder root instead.
  - Roots are identified by folder name. If several workspace folders share a name, they're treated as ambiguous: their entries are hidden and adding from them is skipped. Renaming a folder or reusing a name for a different folder makes references follow the name. A unique root ID would fix both.
  - References added in a single-folder workspace are pinned to that folder's name when folders are added or removed. So they keep pointing at the folder they came from, instead of at whichever folder is first. This is tracked per storage source: when the folder change loads a different repo's `.vscode/file-worksets.json`, that file's references belong to its own folder and aren't pinned to the previous one. Worksets carried over when switching storage location are pinned to the current default folder first.
  - Storage always uses the first folder. Consider storing next to the `.code-workspace` file instead.
- [ ] **Path case on Windows and macOS.** Matching of references is case-sensitive, apart from the workspace folder part. A hand-edited `src/Readme.md` opens `src/README.md`, but doesn't match it for duplicate detection, delete events, auto-reveal, or Explorer marks. Paths added through VS Code always use the on-disk spelling.
- [ ] **Edit provenance for auto-add.** VS Code doesn't say whether a change to the active file was typed or came from a refactoring.
- [ ] **Links pointing outside the workspace.** Delete, rename and New File/Folder check this for local files (resolving symlinks and junctions) and refuse. Other file systems can't be checked.
- [ ] **Integration tests** depend on each other's state and call commands directly rather than through VS Code's menus and keybindings. Make each test independent and add a few UI smoke tests.
- [ ] **Files outside the workspace** are currently rejected. They could be supported with absolute URIs, stored only in workspace state.
- [ ] **Merge on storage-location change.** Today it either migrates into an empty location or loads the target.
- [ ] **Large folder entries.** Consider lazy paging and a respect-`.gitignore` option, similar to `explorer.excludeGitIgnore`.
- [ ] **Custom ordering** of worksets in the Worksets view, using drag to reorder.
- [ ] **Import/export** a workset as a plain list of paths, for example to share in a PR description.
- [ ] **Publishing.**
  - Replace the placeholder `publisher` (`local`) and add a license, icon, and screenshots.
  - Add CI (typecheck, unit, and integration tests) and Marketplace publishing.
