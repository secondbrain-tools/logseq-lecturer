# Delta: demo-graph

## Purpose

The **Demo graph** is the Logseq DB graph *Lecturer Demo*. The repository's build command authors it from the **Demo graph source**: outline files and assets that are reviewed like code. The Demo graph contains the demonstration Publications, their Design profile, Sources and assets. Its authoritative form is the source at one revision; a built graph is a reproducible product of that source.

This capability owns how the Demo graph is built, that its Publications generate without problems, that it covers the authoring contract, and that its screenshots are traceable to the product version they show. It owns no authoring field and no Publishing behaviour; those stay with their capabilities.

## ADDED Requirements

### Requirement: Build the Demo graph from reviewed sources

The repository SHALL hold the Demo graph source as text outline files and asset files. **Build the Demo graph** starts when a maintainer runs the build command and is complete when a read-back of the built graph matches the source. The build SHALL run Install schema through the Lecturer plugin's Setup and SHALL write every tag, field value and asset through Logseq's editing interface for plugins, so that the Demo graph contains only what an author can create with the installed plugin. Before the first write, the build SHALL validate the whole source against the exported authoring contract and SHALL stop with the file, the entry and the offending key or value if the source names an unknown type, field or choice, sets a field on a type that does not allow it, violates a constraint of the field, or refers to an asset file that does not exist. A build over an existing Demo graph SHALL leave it equal to a fresh build of the same source. The build SHALL run Logseq with a profile and a graph directory of its own and SHALL neither read nor write the maintainer's own Logseq profile or graphs.

#### Scenario: Build into an empty profile

- **GIVEN** the isolated Logseq profile contains no graph named *Lecturer Demo*
- **WHEN** the maintainer runs the build command
- **THEN** the graph *Lecturer Demo* contains the Publication page "Logseq Lecturer tour" with its Chapters in source order, the Publications "Cheat sheet" and "Lightning talk", one Publication Group that refers to the three Publications, the Design profiles "Demo" and "Demo handout" and seven Source pages
- **AND** the read-back reports no difference between the graph and the source

#### Scenario: Rebuild after an edit of the source

- **GIVEN** a built Demo graph and a source in which the title of one Slide was changed
- **WHEN** the maintainer runs the build command again
- **THEN** that Slide has the new title, the number of blocks in the Publication is the same as before, and no block exists twice

#### Scenario: Reject an unknown field before writing

- **GIVEN** an outline file sets `slide_layuot: columns` on a Slide
- **WHEN** the maintainer runs the build command
- **THEN** the command stops with a message that names the outline file, the Slide and the key `slide_layuot`
- **AND** an existing Demo graph is unchanged

#### Scenario: Leave the maintainer's Logseq untouched

- **GIVEN** the maintainer's own Logseq profile contains graphs and plugins
- **WHEN** the build command runs
- **THEN** the Logseq process of the build reports home and user-data directories below the repository's cache directory, and no file below the maintainer's own Logseq directories has a newer modification time afterwards

### Requirement: Generate the demonstration Publications without problems

The Publications "Logseq Lecturer tour", "Cheat sheet" and "Lightning talk" SHALL generate through *Generate Publications from the command line* with the installed built-in catalog alone, in every output that the Publication enables. Check with `--strict` SHALL report no problem for any of them. In the generated Presentation of the tour, slide content fitting SHALL leave every Slide at full scale except the Slides whose source marks them as demonstrations of content fitting. The command that generates the demo SHALL name a missing external prerequisite of its media, FFmpeg or the Draw.io executable, before generation starts.

#### Scenario: Generate with fresh settings

- **GIVEN** the Demo graph is open in Logseq with its HTTP API enabled, and the app's settings list no template root
- **WHEN** the maintainer runs the demo's generate command
- **THEN** `logseq-lecturer check --strict` exits with code 0 for the three Publications
- **AND** the build of the tour contains `presentation/index.html` and one PDF, the build of the cheat sheet contains one PDF, and the build of the lightning talk contains `presentation/index.html`

#### Scenario: Keep Slides at full scale

- **WHEN** the generated Presentation of the tour is opened at the Presentation's native size and every Slide is visited
- **THEN** only the Slides that the source marks with `demonstrates: content-fitting` report a content scale below 100 %

#### Scenario: Name a missing media tool

- **GIVEN** FFmpeg is not on the search path
- **WHEN** the maintainer runs the demo's generate command
- **THEN** the command stops before contacting Logseq and names FFmpeg and the Slide chapter that needs it

### Requirement: Cover the authoring contract

The Demo graph source SHALL use every type of the exported authoring contract that an author can apply, every field whose status in the contract is `implemented`, and every choice of such a field that is not marked legacy. A type, field or choice that the source does not use SHALL be listed in the source's exclusion list with a reason. The exclusion list SHALL contain no entry that the contract does not define and no entry that the source uses. The suite's test command SHALL check these rules without a running Logseq.

#### Scenario: Detect a new field without a demonstration

- **GIVEN** a new implemented field `block_rotation` is added to the authoring contract
- **WHEN** the suite's tests run and neither an outline file nor the exclusion list names `block_rotation`
- **THEN** the coverage test fails and names `block_rotation`

#### Scenario: Detect an outdated exclusion

- **GIVEN** the exclusion list contains `media_blend: luminosity` with a reason
- **WHEN** an outline file sets `media_blend` to `luminosity` on an image and the tests run
- **THEN** the coverage test fails and names the exclusion as outdated

#### Scenario: Accept a reasoned exclusion

- **GIVEN** the exclusion list contains the type `browser-pane` with the reason that it needs a running presentation session
- **WHEN** no outline file uses the type and the tests run
- **THEN** the coverage test passes and its report lists `browser-pane` with that reason

### Requirement: Keep demonstration screenshots traceable

Every screenshot that the Demo graph source uses SHALL be listed in the source's screenshot manifest with its scene, the surface it shows (plugin, app or Presentation), the product version of the capture, the Logseq version for a plugin scene, and the SHA-256 of the file. The capture command SHALL take each screenshot from the real Lecturer plugin running in Logseq, from the real window of the Logseq Lecturer app, or from a Presentation generated by the app, each showing the Demo graph. It SHALL replace a file and its manifest entry only when the captured pixels differ from the stored file. The suite's test command SHALL fail when an outline file refers to a screenshot that the manifest does not list or when a file's bytes differ from the recorded digest. The demo check SHALL report each screenshot whose recorded product version differs from the current version and SHALL NOT fail for that reason alone.

#### Scenario: Reject an unlisted screenshot

- **GIVEN** an outline file refers to `screenshots/plugin-setup-installed.png` and the manifest has no entry for it
- **WHEN** the suite's tests run
- **THEN** the screenshot test fails and names the file and the outline entry

#### Scenario: Report screenshots of an earlier version

- **GIVEN** the manifest records product version 0.10.0 for `app-publish.png` and the current version is 0.11.0
- **WHEN** the maintainer runs the demo check
- **THEN** the check lists `app-publish.png` as captured for 0.10.0 and exits with code 0

#### Scenario: Keep an unchanged screenshot

- **GIVEN** the ribbon of a Slide looks the same as in the stored `plugin-ribbon-slide.png`
- **WHEN** the maintainer runs the capture command
- **THEN** the file and its manifest entry are unchanged, and `git status` lists neither
