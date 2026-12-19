# Changesets and release drafts

## ADDED Requirements

### Requirement: Prepare one version for all products

Release tooling SHALL apply Changesets to one stable product version, synchronize the version files, lockfiles, plugin entry and tracked bundle and retain a root changelog. It SHALL preserve a prepared current version when explicitly requested with no pending fragments. The release command SHALL reject a dirty checkout, a branch other than main and an existing release tag. Push only main and its matching version tag together.

#### Scenario: Combine a bug fix and a feature
- **WHEN** a maintainer prepares a release from 0.10.0 with patch and minor fragments
- **THEN** the resulting version is 0.11.0 across the suite, both descriptions appear under that heading and the two fragments are consumed

#### Scenario: Tag a prepared version
- **WHEN** a maintainer explicitly releases 0.10.0 with matching notes and no pending fragments
- **THEN** the remote receives v0.10.0 at the prepared commit without another version increment

## MODIFIED Requirements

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
