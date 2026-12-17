## ADDED Requirements

### Requirement: Follow preview

Publishing SHALL open the selected Publication's latest available committed Presentation by stable live link and follow subsequent committed revisions. A new live link SHALL use a compact identity independent of editable titles. Existing live and pinned links SHALL continue to identify the same Publication or Generation within a running preview service. A pinned preview SHALL continue to show its selected Generation subject to retention and availability. Live preview SHALL show freshness or withdrawal as applicable and recover from a missed notification by resolving the authoritative pointer. A carried Presentation with unchanged HTML identity SHALL remain displayed without navigation.

Preview HTML SHALL load resources from its own committed Presentation closure. Reusable resource responses SHALL be scoped to the Publication and the exact resource bytes selected for that Presentation. Availability, runtime session data and HTML revision selection SHALL be resolved independently of the browser's resource cache. Publisher SHALL reject missing, undeclared or altered files when serving them from storage. Opening and following a preview SHALL avoid scanning unrelated Publications, hashing unrequested output files before displaying the first slide, or repeatedly validating the same committed manifest for simultaneous requests. Existing loopback, runtime session, range and retention guarantees SHALL apply to the new delivery route.

Live and pinned preview addresses SHALL identify the displayed slide by its one-based position in the rendered deck, including generated slides, with the Reveal fragment index when visible. Opening a numeric link, reloading it or following a new revision SHALL select that position. If the requested position exceeds the new deck length, Publisher SHALL display the last slide and update the address to that position. A legacy named slide link SHALL open its matching slide when present and then display its position in the address.

Desktop Preview uses the mode selection and Presentation-only request defined by [Follow direct output in Preview](../../../../specs/suite-foundation/spec.md#requirement-follow-direct-output-in-preview). First-Preview eligibility SHALL require exactly one selected Publication, an output directory, an enabled Presentation, and either no completed result or a Presentation status of `not-generated` for the selected output scope. Publisher SHALL use the selected Presentation composition and the existing Publication output policy, and SHALL open the live link after a successful export. If the export or opening fails, Publisher SHALL report the failure and make the Preview action available again. A disabled Presentation or invalid completed output SHALL produce an availability or integrity error. An available completed Presentation SHALL open without invoking an export.

#### Scenario: Open a Presentation for the first time in History mode

- **GIVEN** Keep generation history is enabled and a selected Publication with both outputs enabled has no committed Presentation
- **WHEN** an author clicks desktop Preview
- **THEN** Publisher commits a Generation containing Presentation HTML and opens its live link
- **AND** the Document remains `not-generated`, and clicking Preview again opens the same committed Presentation without another export

#### Scenario: Follow an insertion at a numbered position

- **WHEN** an author is at the second fragment of slide 2 and a committed revision inserts a slide before the first slide
- **THEN** the browser address remains `#/2/1` when the replacement slide has a second fragment, and reloading that address shows the formerly first slide with both fragments visible

#### Scenario: Follow a deletion at a numbered position

- **WHEN** the displayed slide at position 2 is deleted from a deck with three slides
- **THEN** the previous third slide is shown at position 2
- **AND** if the deck is then shortened to one slide, the remaining slide is shown and the slide number in the address becomes 1

#### Scenario: Open a committed deck beside a damaged unrelated publication

- **WHEN** an author opens a Presentation from a retained Generation whose selected app includes a 624 MiB model that the first slide does not request, and an unrelated committed publication has a damaged output
- **THEN** Reveal opens the selected first slide, and the preview server neither reads the selected model bytes before the first slide nor reconciles the unrelated publication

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

Publishing SHALL reuse unchanged selected resource bytes and matching stable-build files across normal repeated exports when their versions can be verified. When reuse cannot establish the required identity, Publishing SHALL validate bytes before using them or report the failure through the existing export boundary. Changed-only Generate SHALL preserve the committed revision when validated inputs, output policy and metadata are unchanged. A no-op SHALL still reconcile missing or changed files in the configured stable build. Jobs SHALL retain the existing commit, cancellation, session and target-freshness obligations.

When Publish generation finds a completely empty media derivative cache entry for a requested conversion, Publishing SHALL regenerate that derivative from the captured asset through the usual staged cache write. If a nonempty entry has no metadata, Publishing SHALL report a cache integrity failure and preserve the entry.

#### Scenario: Recover an empty cache entry for a diagram

- **WHEN** a publication uses an SVG and the cache directory for its derivative exists but contains no files
- **THEN** Publisher recreates the converted SVG and its digest metadata from the captured source and continues the export

#### Scenario: Generate again with an unchanged model

- **WHEN** an author repeats Generate for a Presentation with a previously verified immutable 624 MiB resource and no input or destination change
- **THEN** the current pointer and the stable build files keep their identities, and the exporter does not copy, reread for hashing or rewrite the unchanged model bytes on the qualified local filesystem

#### Scenario: A file is edited with its timestamp restored

- **WHEN** the selected model bytes change without a size or modification-time change
- **THEN** a subsequent Generate commits the changed bytes under their new digest and the prior Generation retains the original model

#### Scenario: Repair a missing file on unchanged Generate

- **WHEN** an owned stylesheet is deleted from the stable build while all source inputs remain the same
- **THEN** changed-only Generate restores the stylesheet bytes from the committed Generation before reporting success and leaves the pointer revision unchanged

### Requirement: Schedule automatic updates promptly

When Auto Generate is enabled, Publishing SHALL detect a selected Publication's relevant edits, coalesce edit bursts and publish the latest accepted snapshot through the existing export process. The defaults SHALL be a 200 ms poll interval and a 100 ms debounce. Explicit values for the existing watcher settings SHALL remain effective. Follow preview SHALL receive successful in-process commit notifications without waiting for its periodic recovery check. The detached service SHALL detect external commits and converge on the latest revision if notifications are missed. A cancelled or failed attempt SHALL leave the previous committed Presentation visible.

#### Scenario: Edit again while an automatic update is in flight

- **WHEN** a second text edit is detected while the first edit's export is still pre-commit
- **THEN** the superseded job emits no preview replacement and the browser advances to a successful Generation with the second edit

### Requirement: Qualify interactive Publishing latency

On the documented local benchmark environment, Publishing SHALL meet the following warm median budgets with automatic updates using the default watcher settings and Chromium already running. Measure desktop Preview action to usable first slide from a warm browser cache, and source edit acknowledgement to updated Reveal readiness for a typical small text edit in a committed HTML-only Presentation. The first budget is 250 ms for both the small fixture and the same fixture with a selected but unused heavy app. The second budget is 1 second for the small fixture. The heavy fixture SHALL have warm median budgets of 1.5 seconds for unchanged Generate and 2.5 seconds for text-only Generate through stable-build completion. The unchanged and edited runs SHALL share a warmed local Publisher session. Report sample counts, medians, p90, errors, and phase breakdowns. Also report cold preview, first generation, and a combined HTML/PDF edit on the same before-and-after workloads.

#### Scenario: Reopen a warm preview for an app-heavy deck

- **WHEN** the already-running browser has cached a qualified heavy fixture's first-slide resources and the author reopens Preview
- **THEN** the median desktop-action-to-ready-and-painted-slide time is at most 250 ms and the browser transfers no app model bytes before displaying the slide

#### Scenario: Follow ordinary text edits in a small deck

- **WHEN** the benchmark applies successive text edits after the previous revision has settled in the browser
- **THEN** the median elapsed time from acknowledged edit to the edited Presentation being Reveal-ready is at most 1 second, with the intended text and slide identity visible in every measured revision
