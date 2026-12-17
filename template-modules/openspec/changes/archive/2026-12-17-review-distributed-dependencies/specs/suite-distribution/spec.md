# Delta: Suite distribution

## ADDED Requirements

### Requirement: Supply a release inventory

Distribution SHALL generate a schema-valid CycloneDX 1.6 JSON SBOM and searchable offline notices from the same reviewed data. The SBOM SHALL distinguish containment and dependency relationships for each product file, include artifact hashes, component identities, versions or revisions, license choices and provenance, and distinguish prerequisites from bundled bytes.

#### Scenario: Trace a bundled library
- **WHEN** a recipient looks up the AppImage by SHA-256 in the SBOM
- **THEN** the recipient can follow the packaged Requests dependency to the shipped certifi version and its MPL license

### Requirement: Preserve notices with distributed copies

The notices SHALL provide component names, versions, affected packages, project and source links, local license texts, copyright, required attributions, modification statements and source access instructions. Preserve applicable notices with components redistributed independently in packages and generated outputs.

#### Scenario: Obtain the plugin separately
- **WHEN** a recipient opens the plugin ZIP without downloading the app
- **THEN** the ZIP identifies GPL-3.0-only, includes the GPLv3 text and Tabler Icons MIT notice, and points to the matching plugin sources

#### Scenario: Inspect a presentation away from the authoring machine
- **WHEN** an exported presentation containing reveal.js and highlight.js is copied to another machine
- **THEN** the associated MIT and BSD notices remain readable alongside the redistributed scripts

### Requirement: Read license notices offline

Logseq Lecturer SHALL expose the applicable notices from Help without requiring Logseq, network access or a checkout. Only a deliberate user action may open an external link. A missing resource SHALL produce an actionable diagnostic without preventing other desktop work.

#### Scenario: Find the certificate bundle offline
- **WHEN** a user opens Help in a relocated AppImage offline and searches for certifi
- **THEN** the user can read the MPL terms and see how to retrieve the matching source without starting a download

#### Scenario: Distinguish an optional viewer
- **WHEN** PyQt6 is declared as an extra but absent from the AppImage
- **THEN** neither the AppImage inventory nor its notices claim that PyQt6 is bundled

### Requirement: Deliver matching source and redistribution materials

Distribution SHALL supply the corresponding source of the GPL-covered work, build and installation scripts, and required third-party materials with the candidate. First-party desktop and plugin code SHALL use GPL-3.0-only. Preserve upstream licenses and provide the matching source archive alongside both downloads.

#### Scenario: Retrieve the application sources
- **WHEN** a recipient unpacks the corresponding source archive beside the Python sdist
- **THEN** the recipient can locate the matching app revision, packaging scripts and pinned inputs needed to build the covered work

### Requirement: Supply covered MPL files

For MPL 2.0 files, distribution SHALL retain notices, identify covered files and make matching source including shipped modifications available under the MPL with clear retrieval instructions.

#### Scenario: Retrieve a modified MPL file
- **WHEN** the release includes a locally modified covered certifi file
- **THEN** the stated source location yields that revision with its changes and MPL notice

## MODIFIED Requirements

### Requirement: Name the Lecturer release assets

The four product assets SHALL be named `logseq-lecturer-plugin.zip`, `Logseq-Lecturer-<version>-x86_64.AppImage`, `logseq_lecturer-<version>-py3-none-any.whl` and `logseq_lecturer-<version>.tar.gz`. Distribution SHALL also supply `sbom.cdx.json`, `THIRD-PARTY-NOTICES.html`, `corresponding-source.tar.xz` and `appimage-runtime-source.tar.xz`. The release checker SHALL reject missing, extra or renamed assets. Existing candidate, manifest and checksum metadata remain separate.

#### Scenario: Reject a release with an old asset name

- **WHEN** a release candidate contains `logseq-publisher-plugin.zip`
- **THEN** the release checker rejects the candidate before qualification

#### Scenario: Keep one plugin ZIP
- **WHEN** the runtime sources are supplied as a second ZIP instead of the required tar archive
- **THEN** the checker rejects the unexpected ZIP and reports the missing runtime archive
