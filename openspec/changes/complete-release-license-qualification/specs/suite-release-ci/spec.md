# Production license qualification

## ADDED Requirements

### Requirement: Establish native provenance before approval

The maintainer SHALL reconcile the distributed component inventory with exact build records for embedded and statically linked libraries, including applied changes, notices and matching source access. Release approval SHALL identify the reviewer, native evidence and current review digest.

#### Scenario: An extension lacks dependency evidence
- **WHEN** a Typst extension matches a package version but its linked libraries cannot be established
- **THEN** the review identifies the unresolved extension and candidate creation remains blocked

### Requirement: Prove the production qualification path

Release CI SHALL require a successful mounted replacement launcher test on Ubuntu 22.04 and 24.04 and native qualification of the same candidate before assembly. Verify the assembled bundle read-only and preserve manual publication.

#### Scenario: Extraction succeeds and mounting fails
- **WHEN** a modified libfuse prints the expected marker during extraction but a runner cannot mount the payload
- **THEN** the affected installed job supplies no passing receipt and the verified bundle is withheld

#### Scenario: Promote matching materials
- **WHEN** both mounted jobs and native qualification pass for the approved candidate
- **THEN** assembly supplies the four products and four companions with matching checksums and the final check leaves every file unchanged without creating a GitHub Release
