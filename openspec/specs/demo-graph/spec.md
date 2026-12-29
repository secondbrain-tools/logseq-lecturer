# Demo graph

## Purpose

<!-- ANCHOR: demo-graph -->
The **Demo graph** is the Logseq DB graph *Lecturer Demo*. The repository's build command authors it from the **Demo graph source**: outline files and assets that are reviewed like code. The Demo graph contains the demonstration Lectures, their Design profile, Sources and assets. Its authoritative form is the source at one revision; a built graph is a reproducible product of that source.

<!-- ANCHOR_END: demo-graph -->

This capability owns how the Demo graph is built, that its Lectures generate without problems, that it covers the authoring contract, and that its screenshots are traceable to the product version they show. It owns no authoring field and no Publishing behaviour; those stay with their capabilities.

## Requirements

### Requirement: Build the Demo graph from reviewed sources

The repository SHALL hold the Demo graph source as text outline files and asset files.

<!-- ANCHOR: demo-build -->
**Build the Demo graph** starts when a maintainer runs the build command and is complete when a read-back of the built graph matches the source.
<!-- ANCHOR_END: demo-build -->

The build SHALL run Install schema through the Lecturer plugin's Setup and SHALL write every tag, field value and asset through Logseq's editing interface for plugins, so that the Demo graph contains only what an author can create with the installed plugin. Before the first write, the build SHALL validate the whole source against the exported authoring contract and SHALL stop with the file, the entry and the offending key or value if the source names an unknown type, field or choice, sets a field on a type that does not allow it, violates a constraint of the field, or refers to an asset file that does not exist. A build over an existing Demo graph SHALL leave it equal to a fresh build of the same source. The build SHALL run Logseq with a profile and a graph directory of its own and SHALL neither read nor write the maintainer's own Logseq profile or graphs.

#### Scenario: Build into an empty profile

- **GIVEN** the isolated Logseq profile contains no graph named *Lecturer Demo*
- **WHEN** the maintainer runs the build command
- **THEN** the graph *Lecturer Demo* contains the Lecture page "Logseq Lecturer tour" with its Chapters in source order, the Lectures "Cheat sheet", "Lightning talk" and "Logseq Lecturer in 18 slides", one Lecture group that refers to all four Lectures, the Design profiles "Demo" and "Demo handout" and eight Source pages
- **AND** the read-back reports no difference between the graph and the source

#### Scenario: Rebuild after an edit of the source

- **GIVEN** a built Demo graph and a source in which the title of one Slide was changed
- **WHEN** the maintainer runs the build command again
- **THEN** that Slide has the new title, the number of blocks in the Lecture is the same as before, and no block exists twice

#### Scenario: Reject an unknown field before writing

- **GIVEN** an outline file sets `slide_layuot: columns` on a Slide
- **WHEN** the maintainer runs the build command
- **THEN** the command stops with a message that names the outline file, the Slide and the key `slide_layuot`
- **AND** an existing Demo graph is unchanged

#### Scenario: Leave the maintainer's Logseq untouched

- **GIVEN** the maintainer's own Logseq profile contains graphs and plugins
- **WHEN** the build command runs
- **THEN** the Logseq process of the build reports home and user-data directories below the repository's cache directory, and no file below the maintainer's own Logseq directories has a newer modification time afterwards

### Requirement: Generate the demonstration Lectures without problems

The Lectures "Logseq Lecturer in 18 slides", "Logseq Lecturer tour", "Cheat sheet" and "Lightning talk" SHALL generate through *Generate Lectures from the command line* with the installed built-in catalog alone, in every output that the Lecture enables. Check with `--strict` SHALL report no problem for any of them. In the generated Presentation of the tour, slide content fitting SHALL leave every Slide at full scale except the Slides whose source marks them as demonstrations of content fitting. The command that generates the demo SHALL name a missing external prerequisite of its media, FFmpeg or the Draw.io executable, before generation starts.

#### Scenario: Generate with fresh settings

- **GIVEN** the Demo graph is open in Logseq with its HTTP API enabled, and the app's settings list no template root
- **WHEN** the maintainer runs the demo's generate command
- **THEN** `logseq-lecturer check --strict` exits with code 0 for all four Lectures
- **AND** each tour build contains `presentation/index.html` and one PDF, the build of the cheat sheet contains one PDF, and the build of the lightning talk contains `presentation/index.html`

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

### Requirement: Offer a separate introductory dice lesson

The Demo graph SHALL include “Logseq Lecturer in 18 slides” to the Lecturer demo Lecture group. Its Presentation SHALL contain 18 Slides at full scale, introduce the two-dice experiment by Slide three and show how the lesson is authored and published. Its PDF SHALL contain a worked, explicitly identified example independent of the live rolls.

#### Scenario: Try the short tour
- **WHEN** a viewer opens the short Presentation and presses Roll 100 once on Slide three
- **THEN** the next Slide shows a histogram of 100 samples and Slide six reports 100 samples with an expected mean of 7 for two dice

#### Scenario: Read the lesson offline
- **WHEN** a reader opens the short PDF without starting a Presentation
- **THEN** the reader can compare a prepared sample with the six ordered pairs that total seven and find instructions for generating both outputs

#### Scenario: Keep the reference material
- **WHEN** a maintainer builds the graph and generates the group members
- **THEN** the short Presentation and PDF have their own output directory alongside Logseq Lecturer tour, Cheat sheet and Lightning talk

#### Scenario: Follow the Python example
- **WHEN** a viewer advances the Python example from the roll function to the sample and then goes back
- **THEN** a single listing stays in place and the highlighted lines change from 3–4 to 6–7 and back to 3–4

#### Scenario: Compare a prediction with the sample
- **WHEN** a viewer predicts seven on Slide 3, rolls two dice and advances to Slide 4
- **THEN** the viewer can compare the tallest bar with seven, and the histogram keeps the sample from Slide 3

#### Scenario: Try speaker view
- **WHEN** the presenter presses S on Slide 15 with pop-ups allowed
- **THEN** a separate window shows Slide 15, the next Slide, a timer and a prompt to ask what the audience can see
- **AND** the audience view and printed handout omit that prompt
- **WHEN** the presenter advances in the speaker window
- **THEN** the audience sees Slide 16

#### Scenario: Compare screenshots and open the chart deliberately
- **WHEN** a viewer advances twice on Slide 8
- **THEN** the captions below the three images read “Figure 1: Plain Logseq”, “Figure 2: Compact controls” and “Figure 3: Slide ribbon” in sequence
- **WHEN** the viewer clicks just left of the chart on Slide 9
- **THEN** no enlarged image opens
- **WHEN** the viewer reveals the layout controls
- **THEN** the chart stays in place above the controls and both images occupy at least four fifths of the left column

#### Scenario: Mark a detail on the enlarged grid
- **WHEN** a presenter clicks the square grid on Slide 11 in a 1280 by 720 browser window
- **THEN** the grid measures 720 by 720 pixels on a dark backdrop without a close button
- **WHEN** the presenter presses R, drags over the grid and presses C
- **THEN** the rectangle appears and clears while the image stays open
- **WHEN** the presenter clicks the image or backdrop or presses Escape
- **THEN** Slide 11 returns with its previous step and no image annotations
