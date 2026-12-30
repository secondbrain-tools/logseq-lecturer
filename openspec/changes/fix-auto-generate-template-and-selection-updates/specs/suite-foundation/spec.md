## MODIFIED Requirements

### Requirement: Schedule automatic updates promptly

When Auto Generate is enabled, Publishing SHALL detect a selected Lecture's relevant edits, coalesce edit bursts and publish the latest accepted snapshot through the existing export process. The defaults SHALL be a 200 ms poll interval and a 100 ms debounce. Explicit values for the existing watcher settings SHALL remain effective. Follow preview SHALL receive successful in-process commit notifications without waiting for its periodic recovery check. The detached service SHALL detect external commits and converge on the latest revision if notifications are missed. An attempt cancelled or failed before publication SHALL leave the previous completed Presentation visible. When the worker processes an empty selection after any earlier export has stopped, Publishing SHALL release the previous selection’s automatic claims without starting another export.

#### Scenario: Edit again while an automatic update is in flight

- **WHEN** a second text edit is detected while the first edit's export is still pre-commit
- **THEN** the superseded job emits no preview replacement and the browser advances to the completed Presentation containing the second edit

#### Scenario: Another desktop already watches the Lecture

- **GIVEN** one desktop monitors a Lecture at an artifact root
- **WHEN** another desktop enables Auto Generate for an overlapping selection at that root
- **THEN** the second desktop reports the conflict and leaves its switch off without reserving a Generation job or starting a second poller
- **AND** after the first desktop stops, the second can enable Auto Generate for that Lecture

#### Scenario: Clear the last selection while Auto Generate stays on

- **GIVEN** one desktop watches Intro in an output folder through a direct selection or a Lecture group
- **WHEN** the author clears the final selection and the worker finishes handling the change
- **THEN** a second desktop can enable Auto Generate for Intro in that folder
- **AND** the first desktop monitors no Lectures and starts no export until another selection is made

### Requirement: Reuse the monitored template across structural edits

Auto Generate SHALL allow unchanged monitored template resources to be reused independently of changes to the Lecture structure. A detected template change or a change to the selected design SHALL invalidate the affected reuse. When monitor coverage is incomplete, matching size and timestamps within a single filesystem clock tick SHALL NOT suffice to establish unchanged resource bytes. The export SHALL still resolve current slide membership, references and output-specific content.

#### Scenario: Add a Slide with the same design

- **WHEN** an author adds a Slide after both outputs have been generated and the monitored template and design selection remain unchanged
- **THEN** the new Presentation includes the Slide, the Document is updated and the cached template resources are reused without a second catalog scan

#### Scenario: Change a selected template resource

- **WHEN** the monitor observes a change to the selected HTML template
- **THEN** the next automatic capture uses the changed resource bytes and produces a different composition fingerprint

#### Scenario: Capture a second edit in the same clock tick

- **GIVEN** a selected stylesheet contains `red` and the monitor cannot cover the entire template root
- **WHEN** the monitor detects a rewrite to `tan` with the same file size, modification time and change time
- **THEN** the next automatic capture contains `tan` and its fingerprint matches a fresh capture of the edited file
