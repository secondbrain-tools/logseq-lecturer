# Release CI

## Purpose

Produce exact-byte qualified artifacts while leaving GitHub publication with the maintainer.

## Requirements

### Requirement: Deliver verified artifacts without publication
Release CI SHALL build once, qualify downloaded artifacts and provide a verified bundle without creating or publishing a GitHub Release.

#### Scenario: Guard an invalid transition
- **WHEN** A required qualification job fails
- **THEN** the verified bundle job does not run

### Requirement: Review every dependency change

Local and pull request checks SHALL reconcile additions, upgrades, downgrades, replacements, removals and changes in bytes, terms, linkage, patches or scope against the reviewed inventory. Compare inputs and outputs including direct, transitive and optional packages, vendored code, bundles, native and static code, fonts, templates, WebAssembly and exported resources. Classify build, test and host inputs separately and reassess them when shipped.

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

### Requirement: Require evidence for each distributed component

Review records SHALL identify upstream, version or immutable revision, digest, affected artifacts or outputs, license evidence and chosen terms, modifications, grant compatibility, obligations, fulfillment evidence and reviewer. Unknown or incompatible terms, incomplete coverage and stale or missing evidence SHALL fail with the component or path, affected scope and required correction. Regenerating an inventory SHALL NOT constitute approval.

#### Scenario: A new font has no redistribution evidence
- **WHEN** a maintainer adds a font to Suite Default and regenerates the inventory without a license
- **THEN** the check names the font path and affected template and requests evidence of redistribution rights

### Requirement: Qualify license materials against the candidate

Release CI SHALL verify the suite-distribution materials against all four product files, bind companion hashes before qualification and recheck them read-only before promotion. Reject missing or extra components, failed inspection, unmet obligations, inconsistent notices or sources, invalid SBOM data and changed bytes. Report the discrepancy and withhold the verified bundle. Changed materials SHALL require a fresh candidate and qualification.

#### Scenario: Discover an embedded component outside the lockfile
- **WHEN** an AppImage launcher build includes libfuse but its reviewed build inputs omit the library
- **THEN** candidate verification names the launcher and missing provenance and emits no passing candidate

#### Scenario: Detect a changed notice after qualification
- **WHEN** a downloaded notice file differs by one byte from the qualified candidate
- **THEN** assembly and the read-only release check reject the old receipts without regenerating the file

#### Scenario: Refuse promotion of an inventory preview
- **WHEN** a schema-valid inventory exists but the approval record has no maintainer or native evidence
- **THEN** candidate creation reports the pending review and refuses promotion
