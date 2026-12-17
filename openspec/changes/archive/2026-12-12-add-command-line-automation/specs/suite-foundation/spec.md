# Delta: suite-foundation

## ADDED Requirements

### Requirement: Place a Current build in an Explicit build location

Publishing SHALL accept, in direct mode, an Explicit build location for one Publication instead of an allocated readable location. The Explicit build location SHALL use a flat layout: the Presentation closure with its HTML entrypoint `index.html` at the top of the directory and, when the Document is requested, the PDF beside it, named from the Publication title as in *Allocate readable output locations*. Publishing SHALL install into the directory only when it does not exist, is empty, or its ownership metadata names the same graph and Publication identity; otherwise it SHALL report a destination error and leave the directory unchanged. It SHALL NOT allocate a suffixed alternative and SHALL NOT register the directory in an output directory's location registry. Staging, validation, incremental installation, recovery, cleanup of owned files and preservation of unrelated files SHALL follow *Publish direct output*. A request combining an Explicit build location with Keep generation history SHALL be rejected before any write.

#### Scenario: Install a Presentation at the top of a directory

- **WHEN** an operator exports Intro with only the Presentation into the empty directory `site/`
- **THEN** `site/index.html` and its resources form a complete closure, `site/` contains ownership metadata for Intro, and no `builds/` directory is created

#### Scenario: Update in place and keep unrelated files

- **GIVEN** `site/` holds Intro's Explicit build location and an unrelated file `site/CNAME`
- **WHEN** a text edit is exported into `site/` again
- **THEN** only changed owned files are replaced, `site/CNAME` is unchanged, and the report shows the new revision

#### Scenario: Refuse a foreign directory

- **WHEN** an operator exports Lab into `site/` owned by Intro, or into a non-empty directory without ownership metadata
- **THEN** Publishing reports a destination error and every file in the directory is byte-for-byte unchanged

#### Scenario: Keep the previous build when Typst fails

- **GIVEN** `site/` holds a complete Presentation and PDF for Intro
- **WHEN** a combined export into `site/` fails during Typst compilation
- **THEN** the previous `index.html`, resources and PDF remain byte-for-byte identical
