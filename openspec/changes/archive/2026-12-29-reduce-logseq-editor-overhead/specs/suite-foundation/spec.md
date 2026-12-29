## ADDED Requirements

### Requirement: Bound redundant observation during Auto Generate

Publishing SHALL combine equivalent pending membership checks for the same selection and host session during Auto Generate. Work beyond the coverage of an active read SHALL remain pending. A hint alone SHALL NOT establish irrelevance or authorize output. Preserve independent polling at the configured interval, change detection, session checks, continuity recovery and safe publication of the latest accepted result. Observation SHALL NOT write to the native editor.

#### Scenario: Type elsewhere during a membership scan

- **GIVEN** one selected Lecture and a blocked background scan after initial observation
- **WHEN** ten continuous unrelated notifications arrive before that scan completes
- **THEN** no export starts for the note and at most one equivalent follow-up membership pass is pending when the scan is released.
- **AND** the next independent poll can still observe a changed referenced paragraph.

#### Scenario: Discover a newly relevant move

- **GIVEN** a paragraph was outside the observed outline
- **WHEN** it moves into the selected Lecture during a burst of ordinary edits and its individual notification is lost
- **THEN** independent observation discovers the changed membership and the next completed Presentation contains the paragraph once under its new Slide.

#### Scenario: Do not combine work across a change of authority

- **WHEN** the selected Lecture changes while a check of the previous selection is pending
- **THEN** the old result cannot satisfy the new selection's initial observation or replace its output.

### Requirement: Limit repeated automatic starts during editing

When confirmed edits repeatedly supersede automatic runs for the same selection in the same session before a fresh Presentation is available, Publishing SHALL space subsequent attempts and use the latest eligible observation. The additional wait SHALL be bounded from the preceding start and SHALL preserve the configured debounce. It SHALL NOT carry over to another selection or session, unrelated reasons for generation or a run that already delivered a fresh Presentation.

#### Scenario: Another edit arrives during the wait

- **GIVEN** automatic runs started at 0.1 and 0.4 seconds, each interrupted 0.2 seconds later by an edit of the same Lecture before publication
- **AND** the retry interval is 1.5 seconds and the debounce is 100 milliseconds
- **WHEN** another edit arrives at 1.1 seconds and the worker is otherwise idle
- **THEN** the next run is due at 1.9 seconds with the latest edit.

#### Scenario: A new change follows visible slides

- **GIVEN** the second run already published fresh slides and its Document is still compiling
- **WHEN** an edit interrupts it at 0.6 seconds with a debounce of 100 milliseconds
- **THEN** the next run is due at 0.7 seconds and the earlier Document cannot replace newer output.
