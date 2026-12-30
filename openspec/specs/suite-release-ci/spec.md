# Release CI

## Purpose

Produce exact-byte qualified artifacts while leaving GitHub publication with the maintainer.

## Requirements

### Requirement: Deliver verified artifacts without publication

Release CI SHALL build once, qualify downloaded artifacts and provide a verified bundle without publishing a GitHub Release. Only a successful push of a matching version tag followed by successful verification SHALL create an unpublished draft with the verified files and the changelog section for that version. A manual workflow run SHALL leave releases untouched.

#### Scenario: Guard an invalid transition
- **WHEN** A required qualification job fails
- **THEN** the verified bundle job does not run

#### Scenario: Review an unpublished draft
- **WHEN** a push of v0.10.0 completes verification for version 0.10.0
- **THEN** the draft uses the 0.10.0 notes and the ten verified files without publishing them or including older notes

#### Scenario: Run qualification manually
- **WHEN** a maintainer dispatches a workflow for a tag
- **THEN** the verified artifact remains downloadable and no draft is created

### Requirement: Review every dependency change

Local and pull request checks SHALL reconcile additions, upgrades, downgrades, replacements, removals and changes in bytes, terms, linkage, patches or scope against the reviewed inventory. Compare inputs and outputs including direct, transitive and optional packages, vendored code, bundles, native and static code, fonts, templates, WebAssembly and exported resources. Classify build, test and host inputs separately and reassess them when shipped. Apply the review units defined in Require evidence for each distributed component.

For previously classified project-owned HTML, CSS, JavaScript and Typst in the built-in catalog and renderer, editing source alone SHALL preserve the dependency review. Product inspection SHALL compare these files with the current build source. New or removed paths, changes to dependency declarations, third-party inputs, manifests, license texts, notice references, terms or distribution scope SHALL still require reconciliation. A source edit that introduces external code or changes its use is a dependency change.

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

### Requirement: Require evidence for each distributed component

Review records SHALL identify upstream, version or immutable revision, digest, affected artifacts or outputs, license evidence and chosen terms, modifications, grant compatibility, obligations, fulfillment evidence and reviewer. Unknown or incompatible terms, incomplete coverage and stale or missing evidence SHALL fail with the component or path, affected scope and required correction. Regenerating an inventory SHALL NOT constitute approval.

For Typst, Jogs, Pillow and CPython, the pinned upstream package SHALL be the review unit for internal native dependencies. Verify package identity, shipped bytes, upstream license and notices, local changes and known obligations. Preserve available transitive SBOM information without requiring individual approval of internal libraries or a reconstructed static link graph. Separately installed or vendored components and the launcher retain their own review.

#### Scenario: Retain the upstream Typst inventory
- **WHEN** the reviewed Typst package includes a wheel SBOM with a crate absent from the local notice index
- **THEN** the release SBOM identifies the embedded report and its digest, and the extra crate requires no separate approval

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
- **WHEN** a schema-valid inventory exists but the approval record has no explicit approval or native evidence
- **THEN** candidate creation reports the pending review and refuses promotion

### Requirement: Establish native provenance before approval

The release review SHALL verify upstream package evidence. For the official AppImage launcher, it SHALL verify the pinned binary against the packaged launcher and retain the upstream revision, known library notices, SBOM entries, libfuse sources, patches and replacement procedure. Reconstructing the original Alpine build environment and its package revisions is outside this review. Release CI SHALL accept the approval record without a maintainer name only when approved is the boolean true, reviewSha256 matches the current inventory, nativeEvidence contains a nonblank evidence reference and pending is an empty list. A name SHALL NOT substitute for approval.

#### Scenario: Reject a replacement of the pinned launcher
- **WHEN** a byte of the launcher code changes while the SquashFS payload stays intact
- **THEN** AppImage inspection identifies a launcher mismatch before extracting the payload

#### Scenario: Approve the reviewed inventory
- **WHEN** licenses/approval.json records explicit approval, the current digest, a native evidence reference and an empty pending list without a maintainer name
- **THEN** the approval check returns the decision digest for candidate creation

#### Scenario: Complete the checklist before making a decision
- **WHEN** the evidence reference and digest are current and pending is empty but approved is false
- **THEN** candidate creation reports the missing approval and stops before inspecting the products

#### Scenario: An upstream notice changes
- **WHEN** the installed Pillow license changes while the wheel version stays the same
- **THEN** inspection rejects the AppImage and identifies the Pillow license path

### Requirement: Prove the production qualification path

Release CI SHALL require a successful mounted replacement launcher test on Ubuntu 22.04 and 24.04 and native qualification of the same candidate before assembly. Verify the assembled bundle read-only and preserve manual publication.

#### Scenario: Extraction succeeds and mounting fails
- **WHEN** a modified libfuse prints the expected marker during extraction but a runner cannot mount the payload
- **THEN** the affected installed job supplies no passing receipt and the verified bundle is withheld

#### Scenario: Promote matching materials
- **WHEN** both mounted jobs and native qualification pass for the approved candidate
- **THEN** assembly supplies the four products and three companions with matching checksums and the final check leaves every file unchanged without creating a GitHub Release

### Requirement: Prepare one version for all products

Release tooling SHALL apply Changesets to one stable product version, synchronize the version files, lockfiles, plugin entry and tracked bundle and retain a root changelog. It SHALL preserve a prepared current version when explicitly requested with no pending fragments. The release command SHALL reject a dirty checkout, a branch other than main and an existing release tag. Push only main and its matching version tag together.

#### Scenario: Combine a bug fix and a feature
- **WHEN** a maintainer prepares a release from 0.10.0 with patch and minor fragments
- **THEN** the resulting version is 0.11.0 across the suite, both descriptions appear under that heading and the two fragments are consumed

#### Scenario: Tag a prepared version
- **WHEN** a maintainer explicitly releases 0.10.0 with matching notes and no pending fragments
- **THEN** the remote receives v0.10.0 at the prepared commit without another version increment
