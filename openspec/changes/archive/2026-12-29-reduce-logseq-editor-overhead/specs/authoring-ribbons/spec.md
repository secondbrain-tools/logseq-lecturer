## ADDED Requirements

### Requirement: Limit background work on ordinary notes

During Edit lecture, Authoring SHALL scope work to affected blocks, their actual containment and dependent views in the current graph. After discovery, a known unrelated edit or move SHALL cause no full property or tag hierarchy scan, graph-wide style read or compilation, unrelated refresh or graph write. With known definitions, opening an unrelated note SHALL NOT enumerate tagged content. Idle surfaces with no pending work SHALL NOT poll for decorations.

#### Scenario: Edit notes in a teaching graph

- **GIVEN** two Lectures elsewhere in the graph and an already classified note with 50 untagged paragraphs and no dependent surfaces
- **WHEN** an author changes the second paragraph, indents it under the first and moves it back
- **THEN** the plugin leaves the remaining 48 paragraphs alone, performs zero catalogue or hierarchy scans and zero style compilations, and mounts no controls on the note.

#### Scenario: Work without installed definitions

- **GIVEN** a successful discovery found no Lecturer definitions
- **WHEN** the author scrolls a 300-block note and edits ordinary text
- **THEN** no edit or scroll causes a new property catalogue read or a tagged-block query, and no content is written by the plugin.
- **AND** after Install schema and adding a Slide tag, the Slide controls appear without reloading the plugin.

### Requirement: Update affected controls without disrupting native editing

Authoring SHALL preserve native focus, selection, text input and movement during passive refresh. It SHALL NOT capture indentation commands, replay text, commit native drafts, change structure or write a stale model. It SHALL avoid graph-wide restyling for plain edits with unchanged style inputs, update only affected surfaces across views, discard results whose graph, scope or dependencies have changed and recheck incomplete evidence before granting eligibility or committing changes.

#### Scenario: Type within a long Lecture

- **GIVEN** 30 Slides with nine paragraphs each and stable definitions and styles
- **WHEN** an author corrects a spelling mistake in plain text without changing its formatting eligibility or references
- **THEN** the plugin performs no graph-wide style read or compilation and keeps the controls of the other Slides mounted while their hosts remain in view.

#### Scenario: Move content across a Slide boundary

- **GIVEN** a nested code block has no Lecturer tag and no formatting entry outside a Slide
- **WHEN** the author moves its parent under a Slide visible in a sidebar and later moves it back out
- **THEN** the code formatting entry appears and disappears in the affected views without adding a tag or disturbing the native editor on a different note.

#### Scenario: Change a tag while an older read is pending

- **WHEN** an ordinary block becomes a Slide and the earlier ordinary result completes last
- **THEN** the Slide retains its controls, and removing the tag removes controls that no longer apply.

#### Scenario: Continue typing after indenting a paragraph

- **WHEN** Logseq accepts an indent and a typed suffix while a passive refresh completes
- **THEN** Lecturer issues no native text or move command, makes no focus or selection change to the editor and does not restore an earlier string.

#### Scenario: Switch graphs during discovery

- **WHEN** a result for a tagged block in graph A arrives after graph B opens a note with the same numeric block ID
- **THEN** no control, cached eligibility or decoration from A is applied to B.
