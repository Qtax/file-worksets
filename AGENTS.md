# Agent notes

Read the relevant document before changing the extension, and update it in the same change.

In every Markdown file, put two blank lines before a heading and one after it. The exceptions are a heading at the start of the file, and a subheading that directly follows another heading, which gets one blank line before it.

- [README.md](README.md): the user-facing overview shown on the Marketplace page. Its "Development" section has the build, test and lint commands and the folder layout.
- [FEATURES.md](FEATURES.md): every implemented feature with its exact behavior and the reasons behind it, plus the to-do list. Update it whenever behavior changes.
- [CHANGELOG.md](CHANGELOG.md): shown on the Marketplace page. Add changes users will notice under `## [Unreleased]`, one short line each. Development-only changes go under its "Development" sub-heading. Keep them brief, but give each major notable change its own line, such as a new workflow, build step or tool; small related changes can share a line. `npm version` turns the `[Unreleased]` heading into the release heading, so it's missing after a release: add it back above the newest version.
- [GIT-INTEGRATION.md](GIT-INTEGRATION.md): design of the Git features.
- [MARKETPLACE-SEARCH.md](MARKETPLACE-SEARCH.md): how Marketplace search treats the name, tags and description. Read it before changing `keywords`, `description` or `displayName` in [package.json](package.json).
