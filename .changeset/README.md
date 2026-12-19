# Release changes

Run `npm run setup` from the repository root. Add a fragment with
`npm run changeset` for each change that belongs in the release notes.
The CLI asks what kind of change this is for `logseq-plugin-lecturer`.
That workspace represents the whole suite, including desktop changes.
The test harnesses and demo keep separate versions.

Use `patch` for a fix, `minor` for a feature and `major` for a breaking change.
Write a short English summary for users. Commit the generated Markdown file
with the change. Here is a patch example.

```md
---
"logseq-plugin-lecturer": patch
---

Keep slide links working after moving a presentation.
```

## Prepare a release

- `npm run release:status` previews the planned version and fragments.
- `npm run release` runs on a clean `main` with a configured `origin`. It
  consumes the pending fragments, updates [CHANGELOG.md](../CHANGELOG.md),
  synchronizes the suite, builds the plugin and runs the project checks.
  It creates a release commit and a `vX.Y.Z` tag and pushes both together.
- To review the generated changes first, use `npm run release:version` on
  a clean checkout. This only changes local files. Review and commit the
  updated version files, both locks, plugin bundle, changelog and removed
  fragments. On clean `main`, use `npm run release -- --current` to tag
  and push this prepared version without another bump. This also covers
  the initial prepared version 0.10.0 if it has no tag yet.

The tag triggers qualification. Only a verified tag push creates a GitHub
draft. Review the files and notes before publishing manually. See the
[release procedure](../user-doc/releases.md) for checks and recovery.
