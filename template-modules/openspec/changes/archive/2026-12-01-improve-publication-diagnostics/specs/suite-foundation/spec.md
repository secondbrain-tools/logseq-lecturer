# Delta: suite-foundation

## ADDED Requirements

### Requirement: Number Slides by outline position

The suite SHALL identify each Slide of a Publication by a Slide reference. The reference is the 1-based position of the Slide among all Slides of that Publication in depth-first outline order, displayed as `S<number>`. Numbering SHALL NOT restart in Chapters and SHALL NOT depend on output target, Visibility, configured defaults, Slide type or generated Contents and Bibliography slides. Authoring and Publishing SHALL derive identical references from the same outline. References SHALL NOT be written to the graph.

#### Scenario: Number Slides across Chapters with a hidden Slide

- **WHEN** a Publication contains Chapter 1 with Slides Intro and Goals, then Chapter 2 with Slides Components (Visibility Document only) and Interfaces, and a Contents block before Chapter 1
- **THEN** Intro, Goals, Components and Interfaces have the Slide references S1, S2, S3 and S4, and the Contents block has none

#### Scenario: Insert a Slide

- **WHEN** an author inserts a new Slide Scope between Intro and Goals in that Publication
- **THEN** Scope is S2, Goals becomes S3, and Components and Interfaces become S4 and S5, without any graph write caused by numbering

### Requirement: Report actionable diagnostics

Publisher SHALL present every error and warning reported by Plan output or Publish generation to the author with:

- an English summary;
- the affected output;
- a Source location when the Diagnostic concerns a node;
- an explanation;
- a corrective action.

Technical details SHALL be shown separately from this text: the code, node UUID, field key and target. The Source location SHALL name the Publication, the enclosing Chapter, the enclosing Slide by Slide reference and title, and a content excerpt of at most 60 characters. When a field is involved, it SHALL also name the field by its native display title. For a node outside every Slide in a presentation context, the location SHALL name the nearest preceding Slide. A code without a described message SHALL still be presented with a generic English summary, its Source location and its technical details. Errors SHALL be distinguishable from warnings, and the report SHALL state which requested outputs were not generated.

#### Scenario: Report content outside a Slide

- **WHEN** a Publication's Chapter 2 "Architecture" contains Slide S6 "Components" followed by a sibling Quote block "The interface between client and server is versioned." and the author generates the presentation
- **THEN** Publisher reports the error "Content is outside a slide" for the presentation with the location `Chapter 2 "Architecture" › after Slide S6 "Components" › "The interface between client and server is versioned."`
- **AND** the corrective action tells the author to indent the block under a Slide, make it a Slide, or remove its Publisher tag, and the technical details show `PRESENTATION_SLIDE_REQUIRED` and the Quote block's UUID

#### Scenario: Report an undescribed code

- **WHEN** a renderer reports a warning with a code that has no described message for a block in Slide S3 "Results"
- **THEN** Publisher shows a generic warning summary that names the code, the location `Slide S3 "Results" › "<excerpt>"`, and states that the output was generated

### Requirement: Collect node-level errors during Plan output

While building a target's outline, Plan output SHALL continue after a node-level error. It SHALL omit the branch of the affected node and SHALL collect further errors for the same target up to 50 errors per target. It SHALL report how many additional errors were omitted beyond that limit. Errors that invalidate the whole Snapshot or Publication structure SHALL stop planning immediately. When the outline has errors, later planning stages such as reference and citation resolution SHALL NOT run for that target, so their errors are reported once the outline errors are resolved. No Generation SHALL be committed for a requested target with errors, and the previous current build SHALL remain unchanged. A child of an excluded branch SHALL NOT produce additional errors that are caused only by that exclusion.

#### Scenario: Report two independent errors in one export

- **WHEN** a Publication contains Slide S1 "Components", a sibling Quote block after it, Slide S2 "Results" and another sibling Quote block after that, and the author generates the presentation
- **THEN** one report lists two "Content is outside a slide" errors located after S1 and after S2, no new Generation is committed, and the previous presentation still opens at its current build path

### Requirement: Navigate from a diagnostic to its source

The desktop Publisher SHALL list the reported problems grouped by Publication and output in the order of their Source locations. For each problem with a node, it SHALL provide an action that opens the block in Logseq. If the installed Logseq cannot open the block directly, the action SHALL copy a block reference that can be pasted into Logseq and SHALL tell the author so. Publisher SHALL provide a "Copy location" action that includes titles and the excerpt. It SHALL provide a separate "Copy for support" action that contains only codes, severities, targets, Slide reference numbers, UUIDs, field keys and the Publisher version, and excludes titles, excerpts and field values. The headless exporter SHALL include the same summary, location, explanation, action and technical details for each problem in its machine-readable report, next to the existing raw diagnostics.

#### Scenario: Open a problem's block

- **WHEN** the author selects "Open in Logseq" for the error at Slide S6 while Logseq is running with the exported graph
- **THEN** Logseq shows the paragraph from that error, or Publisher reports that it copied the paragraph's block reference for pasting into Logseq

#### Scenario: Copy a problem for support

- **WHEN** the author selects "Copy for support" for that same error
- **THEN** the clipboard contains `PRESENTATION_SLIDE_REQUIRED`, `error`, `presentation`, `S6`, the paragraph UUID and the Publisher version, and does not contain "Architecture", "Components" or any text of the paragraph
