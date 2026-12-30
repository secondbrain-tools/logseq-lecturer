## ADDED Requirements

### Requirement: Follow preview

Publishing SHALL open the selected Lecture's latest completed Presentation through a stable live link and follow subsequent completed revisions. Live Preview SHALL use the completed Current build in Direct Output and the current Generation in Generation History. A new live link SHALL use a compact identity independent of editable titles. Existing live and pinned links SHALL continue to identify the same Lecture or Generation within a running preview service. A pinned preview SHALL continue to show its selected Generation subject to retention and availability. Live preview SHALL show freshness or withdrawal as applicable and recover from a missed notification by resolving the latest completed output. A carried Presentation with unchanged HTML identity SHALL remain displayed without navigation.

Preview HTML SHALL load resources from its own committed Presentation closure. Reusable resource responses SHALL be scoped to the Lecture and the exact resource bytes selected for that Presentation. Availability, runtime session data and HTML revision selection SHALL be resolved independently of the browser's resource cache. Logseq Lecturer SHALL reject missing, undeclared or altered files when serving them from storage. Opening and following a preview SHALL avoid scanning unrelated Lectures, hashing unrequested output files before displaying the first slide, or repeatedly validating the same committed manifest for simultaneous requests. Existing loopback, runtime session, range and retention guarantees SHALL apply to the new delivery route.

Live and pinned preview addresses SHALL identify the displayed slide by its one-based position in the rendered deck, including generated slides, with the Reveal fragment index when visible. Opening a numeric link, reloading it or following a new revision SHALL select that position. If the requested position exceeds the new deck length, Logseq Lecturer SHALL display the last slide and update the address to that position. A legacy named slide link SHALL open its matching slide when present and then display its position in the address.

[Follow direct output in Preview](../../../../../specs/suite-foundation/spec.md#requirement-follow-direct-output-in-preview) governs the first Preview of a Lecture in a desktop session, subsequent reopening and Presentation-only generation in the selected mode. Desktop Preview SHALL require exactly one selected Lecture, an output directory and an enabled Presentation. Logseq Lecturer SHALL use the selected Presentation composition and output policy, and SHALL open the live link only after any required export succeeds. If the export or opening fails, Logseq Lecturer SHALL report the failure and make the Preview action available again. A disabled Presentation or invalid completed output SHALL produce an availability or integrity error.

#### Scenario: Open a Presentation for the first time in History mode

- **GIVEN** Keep generation history is enabled and a selected Lecture with both outputs enabled has no committed Presentation
- **WHEN** an author clicks desktop Preview
- **THEN** Logseq Lecturer commits a Generation containing Presentation HTML and opens its live link
- **AND** the Document remains `not-generated`, and clicking Preview again opens the same committed Presentation without another export

#### Scenario: Follow an insertion at a numbered position

- **WHEN** an author is at the second fragment of slide 2 and a committed revision inserts a slide before the first slide
- **THEN** the browser address remains `#/2/1` when the replacement slide has a second fragment, and reloading that address shows the formerly first slide with both fragments visible

#### Scenario: Follow a deletion at a numbered position

- **WHEN** the displayed slide at position 2 is deleted from a deck with three slides
- **THEN** the previous third slide is shown at position 2
- **AND** if the deck is then shortened to one slide, the remaining slide is shown and the slide number in the address becomes 1

#### Scenario: Open a committed deck beside a damaged unrelated Lecture

- **WHEN** an author opens a Presentation from a retained Generation whose selected app includes a 624 MiB model that the first slide does not request, and an unrelated committed publication has a damaged output
- **THEN** Reveal opens the selected first slide, and the preview server neither reads the selected model bytes before the first slide nor reconciles the unrelated Lecture

#### Scenario: Follow an edit with the same Presentation resources

- **WHEN** a text-only edit commits while the author is on a slide that also exists in the new Presentation
- **THEN** the stable live link and slide position are retained and Reveal shows the edited text
- **AND** an already cached, unchanged module and stylesheet use the same resource URLs across the two revisions

#### Scenario: Follow a changed stylesheet after a missed notification

- **WHEN** a new Presentation commits a different stylesheet at the same relative path while the live connection is interrupted
- **THEN** reconnect displays HTML with the new stylesheet bytes and a different resource URL
- **AND** the pinned previous Generation continues to display its own original stylesheet

#### Scenario: Carry a Presentation and later withdraw it

- **WHEN** a document rebuild first carries the previous Presentation forward as stale, and a subsequent successful job withdraws that Presentation
- **THEN** the live browser first shows stale status without reloading the deck and then shows Presentation unavailable
- **AND** a pinned prior Generation remains usable while its lease is retained

### Requirement: Reuse verified inputs during Publish generation

During Publish direct output and Publish generation, Publishing SHALL reuse unchanged selected resource bytes and matching Current build files across repeated exports when their versions can be verified. When reuse cannot establish the required identity, Publishing SHALL validate bytes before using them or report the failure through the existing export boundary. Changed-only Generate SHALL preserve the committed revision when validated inputs, output policy and metadata are unchanged. A no-op SHALL still reconcile missing or changed files in the Current build. Jobs SHALL retain the existing commit, cancellation, session and target-freshness obligations.

When either process finds a completely empty media derivative cache entry for a requested conversion, Publishing SHALL regenerate that derivative from the captured asset through the usual staged cache write. If a nonempty entry has no metadata, Publishing SHALL report a cache integrity failure and preserve the entry.

#### Scenario: Recover an empty cache entry for a diagram

- **WHEN** a Lecture uses an SVG and the cache directory for its derivative exists but contains no files
- **THEN** Logseq Lecturer recreates the converted SVG and its digest metadata from the captured source and continues the export

#### Scenario: Generate again with an unchanged model

- **GIVEN** Keep generation history is enabled
- **WHEN** an author repeats Generate for a Presentation with a previously verified immutable 624 MiB resource and no input or destination change
- **THEN** the current pointer and the Current build files keep their identities, and the exporter does not copy, reread for hashing or rewrite the unchanged model bytes on the qualified local filesystem

#### Scenario: A file is edited with its timestamp restored

- **GIVEN** a retained Generation includes the model
- **WHEN** the selected model bytes change without a size or modification-time change
- **THEN** a subsequent Generate commits the changed bytes under their new digest and the prior Generation retains the original model

#### Scenario: Repair a missing file on unchanged Generate

- **GIVEN** a committed Generation supplies the Current build
- **WHEN** an owned stylesheet is deleted from the Current build while all source inputs remain the same
- **THEN** changed-only Generate restores the stylesheet bytes from the committed Generation before reporting success and leaves the pointer revision unchanged

### Requirement: Schedule automatic updates promptly

When Auto Generate is enabled, Publishing SHALL detect a selected Lecture's relevant edits, coalesce edit bursts and publish the latest accepted snapshot through the existing export process. The defaults SHALL be a 200 ms poll interval and a 100 ms debounce. Explicit values for the existing watcher settings SHALL remain effective. Follow preview SHALL receive successful in-process commit notifications without waiting for its periodic recovery check. The detached service SHALL detect external commits and converge on the latest revision if notifications are missed. An attempt cancelled or failed before publication SHALL leave the previous completed Presentation visible.

#### Scenario: Edit again while an automatic update is in flight

- **WHEN** a second text edit is detected while the first edit's export is still pre-commit
- **THEN** the superseded job emits no preview replacement and the browser advances to the completed Presentation containing the second edit

#### Scenario: Another desktop already watches the Lecture

- **GIVEN** one desktop monitors a Lecture at an artifact root
- **WHEN** another desktop enables Auto Generate for an overlapping selection at that root
- **THEN** the second desktop reports the conflict and leaves its switch off without reserving a Generation job or starting a second poller
- **AND** after the first desktop stops, the second can enable Auto Generate for that Lecture

### Requirement: Apply eligible plugin changes to an observed outline

Auto Generate SHALL allow authenticated, graph-bound updates for a single monitored Lecture. Eligible plain text changes SHALL avoid a desktop confirmation read. A new child or changed block property MAY use a scoped native read and the observed outline. Publishing SHALL recompute affected projections and preserve independent polling. Legacy or unverified notifications SHALL have no authority to supply content. Discontinuous delivery SHALL require reconciliation.

#### Scenario: Insert a Slide after the first successful generation

- **WHEN** Logseq inserts a child and assigns the Slide tag before the paired native read completes
- **THEN** the Presentation includes the new Slide in outline order, the Document uses the updated sequence and the desktop avoids a second carrier page read

#### Scenario: Group an insertion with moved paragraphs

- **WHEN** a grouped notice confirms four changed existing paragraphs and the subsequent membership check discovers their newly inserted Slide
- **THEN** Auto Generate processes the five rows together and publishes the Presentation and Document with the paragraphs under that Slide without first publishing the four-row subset

#### Scenario: Change a block's visibility

- **WHEN** a previously visible block is set to Document only through an eligible property edit
- **THEN** the next Presentation omits the block, the Document retains it and both projections match a fresh capture

#### Scenario: Replay a previous delivery

- **WHEN** a caller resends a signed payload after its ticket was consumed
- **THEN** the listener rejects it without scheduling a second generation

### Requirement: Check the active graph at the selected generation boundary

Publishing SHALL check the live graph once per Lecture at the end of manual Generate before installing or accepting output. Auto Generate SHALL rely on change detection and background monitoring for graph identity without synchronous identity requests in the export worker. Both paths SHALL retain local session, cancellation and job currency checks. The desktop SHALL report a detected graph change as an error.

#### Scenario: Switch graphs while compiling a manual Document

- **WHEN** the user switches graphs during PDF compilation and the other graph is still active at installation
- **THEN** the desktop reports the graph change and the previous PDF remains installed

#### Scenario: Process a live text edit

- **WHEN** the watcher delivers one eligible text edit and both outputs are rebuilt
- **THEN** the export worker issues zero standalone graph identity requests and the watcher remains able to detect a switch independently

### Requirement: Reuse the monitored template across structural edits

Auto Generate SHALL allow unchanged monitored template resources to be reused independently of changes to the Lecture structure. A detected template change or a change to the selected design SHALL invalidate the affected reuse. The export SHALL still resolve current slide membership, references and output-specific content.

#### Scenario: Add a Slide with the same design

- **WHEN** an author adds a Slide after both outputs have been generated and the monitored template and design selection remain unchanged
- **THEN** the new Presentation includes the Slide, the Document is updated and the cached template resources are reused without a second catalog scan

#### Scenario: Change a selected template resource

- **WHEN** the monitor observes a change to the selected HTML template
- **THEN** the next automatic capture uses the changed resource bytes and produces a different composition fingerprint
