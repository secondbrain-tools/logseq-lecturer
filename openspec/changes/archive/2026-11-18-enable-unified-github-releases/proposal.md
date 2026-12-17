# Proposal: enable-unified-github-releases

## Why

A joint release must not attach the wrong ZIP or publish untested rebuilt bytes. The maintainer owns GitHub publication.

## What Changes

Adopt the Doc Agent PR-check/v-tag pattern, build once, qualify downloaded candidates on Ubuntu and native Logseq, and expose only a verified workflow artifact. Use read-only GitHub permissions and no release-publishing action.

## Capabilities

### New Capabilities

- `suite-release-ci`: Adopt the Doc Agent PR-check/v-tag pattern, build once, qualify downloaded candidates on Ubuntu and native Logseq, and expose only a verified workflow artifact. Use read-only GitHub permissions and no release-publishing action.

### Modified Capabilities

None. Existing product meanings are adopted without changing graph identities or export behavior.

## Impact

Python Publisher and JavaScript plugin deployment packages, owned contract projections, development/release tooling and maintained English documentation. No production graphs, source repositories or GitHub settings are changed. Concrete bindings and checks are in the implementation map; exact input provenance is in docs/migration/import-manifest.json.
