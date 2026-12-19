# Prepare Lecturer releases with Changesets

## Why and outcome

Contributors need to describe changes once. Maintainers need one product version across npm, Python and the Logseq plugin and a reviewable GitHub draft after qualification. Adopt the Doc Agent fragment workflow with a separate publication decision.

## Scope and acceptance

A local preview shows the planned version. A deliberate release command commits version inputs and pushes main and its single version tag atomically. An already prepared version can be tagged without an extra bump. A pushed tag can produce a draft only after exact-byte verification. Manual workflow dispatch remains qualification only. No npm or Python registry upload is in scope.

## Capabilities

### Modified Capabilities

- `suite-release-ci` owns version preparation and the transition from a verified bundle to a draft.
