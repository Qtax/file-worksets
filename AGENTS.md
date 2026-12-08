# Agent notes

Read the relevant document before changing the extension, and update it in the same change.

- [README.md](README.md): the user-facing overview shown on the Marketplace page. Its "Development" section has the build, test and lint commands and the folder layout.
- [FEATURES.md](FEATURES.md): every implemented feature with its exact behavior and the reasons behind it, plus the to-do list. Update it whenever behavior changes.
- [CHANGELOG.md](CHANGELOG.md): shown on the Marketplace page. Add changes users will notice under `## [Unreleased]`, one short line each. Development-only changes go under its "Development" heading. Keep them brief, but give each notable change its own line, such as a new workflow, build step or tool; only small related changes share a line. `npm version` turns the `[Unreleased]` heading into the release heading, so it's missing after a release: add it back above the newest version, and never rename it by hand.
- [GIT-INTEGRATION.md](GIT-INTEGRATION.md): design of the Git features.
- [MARKETPLACE-SEARCH.md](MARKETPLACE-SEARCH.md): how Marketplace search treats the name, tags and description. Read it before changing `keywords`, `description` or `displayName` in [package.json](package.json).
