# Marketplace search and keywords

How VS Code Marketplace search treats the name, tags and description, and how to choose `keywords` in [package.json](package.json) because of it.


## Guidelines for choosing keywords

1. **Think in words, not phrases.** A search word finds the extension if it is the start of any word in the name, the tags or the description. `file groups` and `group files` are the same two words.
2. **Use the plural, or the longest form.** `groups` is found by "group" and "groups"; `group` is only found by "group". The same goes for `pinned` over `pin`.
3. **Cover the generic words people add.** A search for "sidebar worksets" needs both words. Missing one costs far more than expected (see [Combining words](#combining-words)).
4. **A one-word search needs a one-word match.** "codegroup" does not find `code groups`.
5. **The description counts, the README does not.** A term that reads naturally in the description needs no tag.
6. **Stay under 30 keywords**, with a slot or two spare.

Decided: the display name is not padded with search terms, even though it's the strongest signal.


## Words considered

| Word | Verdict | Why |
| --- | --- | --- |
| `worksets` | Optional | The name already matches "workset" and "worksets". |
| `working sets`, `file groups`, `favorites`, `file bookmarks`, `pinned files`, `virtual folders`, `project scopes` | Use | The terms the similar extensions are named and tagged with. |
| `explorer`, `sidebar`, `workspace` | Use | Generic words added to searches such as "sidebar file groups" or "workspace favorites". "Explorer" is also in the description. |
| `git`, `branch files`, `changed files` | Use | The extension adds files from a branch, a commit and the Source Control view. |
| `file organizer`, `organize files` | Use | Shared with CodeGroup. |
| `codegroup` | Open | Puts the extension second of two for that search. The Marketplace terms were not checked. |
| `file grouping` | Optional | "grouping" is not covered by `groups`. Only 58 extensions match it, but the results are on topic. |
| `multi-root ready` | Optional | A convention tag carried by 836 extensions. The extension supports multi-root workspaces (see [FEATURES.md](FEATURES.md)). |
| `bookmarks` | Covered | Already matched through `file bookmarks`. In VS Code it usually means line bookmarks. |
| `collections` | Skip | Apart from CodeGroup, the results are REST client "collections". |
| `tab groups`, `save tabs` | Skip | Not what the extension does. |
| Singular forms, `file sets`, `group files`, `favorite files`, `pin files`, `files` | Skip | Every word is already covered by another tag. |


## Similar extensions

Install counts on *2026-12-08*. These are the names and tags people already search for.

| Family | Extensions (installs) |
| --- | --- |
| Favorites and bookmarks | favorites (99k), Favorites (64k), Explorer Bookmark (16k), Favorites Manager (14k), Workbench (8.7k) |
| Focus and scope | Workspace (33k), Project Scopes (15k), Virtual Folders (4.3k), File Focus (4.2k) |
| Working sets and file groups | Working Sets (4k), File Group (1.5k), File Groups (0.9k), CodeGroup (0.6k) |
| Pins | Pin Up (13k), Quick Pin (1.3k), Pinboard (1k) |
| Git | Git Branch Files (2.3k) |
| Tab savers (different feature) | Tab Groups (37k), Restore Editors (25k), Tab Group (18k), Tabstronaut (13k) |

CodeGroup is the closest in features. It uses all 30 tags, among them `file groups`, `working sets`, `favorites`, `file bookmarks`, `organize files`, `file organizer`, `collections` and `workspace`.


## How the search behaves

The evidence behind the guidelines above. Microsoft doesn't document how Marketplace search matches or ranks, so this was worked out by running searches against the public gallery API and checking where each result contained the search word: in its name, tags or description.

Measured on *2026-12-08*. The behavior can change, so re-check a detail before relying on it.


### What is searched

| Field | Searched | Evidence |
| --- | --- | --- |
| Display name and name | Yes, weighted most | For "file groups", the top six results all had those words in their names and under 1,000 installs each, ahead of Favorites (64k installs), which has a `groups` tag. |
| Tags | Yes | For "smart groups", the top result (66 installs) matched on tags only. |
| Description | Yes | For "frequently", 44 of 45 results had the word only in the description. "effortlessly" (50 of the top 50) and "clutter" (29 of 34) showed the same. |
| Publisher | Yes | A search including "gruntfuggly" returned that publisher's extensions. |
| README | Apparently not | Every one of about 130 hits checked had the word in its name, tags or description. Two terms that only occur in this extension's README and settings (`worksetFileForeground`, `fileWorksets.autoAdd`) returned nothing, though it wasn't confirmed that the published README contained them. |


### How a word matches

Matching is by **word prefix**: the search word must be the start of a word in a searched field.

| Search | Total results | Hits that only contain the other form (top 100) |
| --- | --- | --- |
| `scratchpad` | 95 | – |
| `scratchpads` | 5 | 0 |
| `favorite` | 296 | 29 plural-only |
| `favorites` | 113 | 0 singular-only |
| `group` | 755 | 12 plural-only |
| `groups` | 264 | 0 singular-only |
| `checkpoint` | 129 | 30 plural-only |
| `checkpoints` | 74 | 0 singular-only |

- **Plural tags match singular searches.** In the top 200 for "favorite", 35 results had nothing but a plural `favorites` tag.
- **Multi-word tags match word by word.** "groups" returns extensions whose only match is the tag `tab groups`.
- **No match inside or at the end of a word.** "roups" and "orkset" return nothing.
- **Other words with the same prefix match too.** 61 of the top 100 for "pin" contained neither "pin" nor "pins" as a word.
- **A one-word search does not match two words.** "codegroup" returns one extension; "code groups" returns about 47,000.
- **Exact matches may rank higher.** On singular searches, results with only the plural sat lower on average (for "bookmark", position 69 against 19). Name matches are mixed into that comparison, so treat it as a hint.


### Combining words

A multi-word search returns everything that matches **any** word ("explorer" 2,183 results, "favorites" 113, "explorer favorites" 2,274) and ranks results that match more words first. For "explorer favorites", all of the top 15 contained both words.

The published listing at the time had the name "File Worksets", the tags `explorer`, `files`, `keybindings`, `task`, `working set` and `workset`, and the current description. It had neither "sidebar" nor "git" anywhere:

| Search | Rank of File Worksets | Total results |
| --- | --- | --- |
| `worksets` | 1 | 2 |
| `explorer worksets` | 1 | 2,184 |
| `sidebar worksets` | 155 | 1,658 |
| `explorer sidebar worksets` | not in top 300 | 3,650 |
| `git worksets` | not in top 300 | 8,268 |
| `explorer working set` | 2 | 5,414 |
| `sidebar working set` | not in top 300 | 4,888 |


### Not tested

- Whether a standalone tag ranks higher than the same word inside a longer tag, or whether two words next to each other in one tag rank higher than the same words in separate tags.
- Whether a tag ranks higher than the same word in the description.
- How hyphenated words such as "Explorer-like" or "multi-root" are split.
- How installs, ratings and recency affect ranking.
- What the Marketplace terms say about using another extension's name as a tag.

