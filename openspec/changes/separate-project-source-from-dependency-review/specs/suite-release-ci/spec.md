# Release CI

## MODIFIED Requirements

### Requirement: Review every dependency change

Local and pull request checks SHALL reconcile additions, upgrades, downgrades, replacements, removals and changes in bytes, terms, linkage, patches or scope against the reviewed inventory. Compare inputs and outputs including direct, transitive and optional packages, vendored code, bundles, native and static code, fonts, templates, WebAssembly and exported resources. Classify build, test and host inputs separately and reassess them when shipped. Apply the review units defined in Require evidence for each distributed component.

Adding, renaming, editing or removing explicitly classified project source under unchanged terms SHALL preserve dependency approval. This includes original examples, host launch settings and the generated catalog index. The suite SHALL reconcile the source path list with the checkout independently of the dependency inventory and verify the corresponding product bytes against the current source. Unknown inputs, missing paths and conflicting classifications SHALL fail. Changes to external code, its use, dependency declarations, notices, terms or distribution scope SHALL still require dependency review.

#### Scenario: Add an original browser control

- **WHEN** an author adds a Browser control to the source list and regenerates the catalog without changing external inputs
- **THEN** the existing approval remains valid and a wheel missing that control fails inspection

#### Scenario: Classify a library as project source

- **WHEN** the project source list also includes the pinned Reveal script
- **THEN** the comparison reports the conflicting path and rejects the classification

#### Scenario: Edit an existing project template

- **WHEN** a maintainer edits the layout CSS of Suite Default without changing dependencies or license terms
- **THEN** the unchanged inventory passes the PR comparison and a wheel containing the previous CSS fails product inspection

#### Scenario: Change a notice alongside source

- **WHEN** a Preview script and the renderer license notice both change
- **THEN** the comparison identifies the changed notice and fails until its review is reconciled

#### Scenario: An upgrade brings a new transitive library
- **WHEN** a Requests upgrade adds a package absent from the review
- **THEN** the pull request check identifies the dependency path and missing review and fails even if the build succeeds

#### Scenario: Replace a vendored file without changing its version
- **WHEN** the Three.js bundle changes under the same version and only the generated catalog hashes are refreshed
- **THEN** the check identifies the unreviewed digest and blocks the change until the source, transformation and applicable notices are reviewed

#### Scenario: Reclassify a tool when its code starts shipping
- **WHEN** code from a package previously confined to tests appears in the plugin bundle
- **THEN** CI rejects the test-only classification and requests plugin redistribution evidence

#### Scenario: Remove an optional dependency
- **WHEN** the last use of a library disappears from the resolved inputs and packages
- **THEN** the check rejects a stale shipped entry and passes after reconciliation removes it from current materials while leaving past releases intact
