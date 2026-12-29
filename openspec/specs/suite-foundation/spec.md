# Monorepo foundation

## Purpose

Define the suite boundaries and verify the deployed contracts and source dependencies.

## Requirements

### Requirement: Install schema

The Authoring installation process SHALL preserve existing owned identities and values when applying additive native definitions. Owned definitions SHALL be those in the plugin namespace `logseq-lecturer`. Install schema SHALL NOT create, change or remove definitions of the Publisher namespace `logseq-publisher`; transfer from that namespace is owned by Migrate from Publisher in `authoring-setup`. Reload alone SHALL NOT migrate graph content.

Install / update, Preview changes and Verify stored schema SHALL allow up to 30 seconds per DataScript query and report a pending query after eight seconds. The immediate read-back after a new property write SHALL name the property in the wait message. The operations SHALL continue on the same query and require normal stored schema verification before reporting installation success. If a query expires during Install / update, the installer SHALL stop, report the last installer step and underlying query failure, and direct the operator to preview changes before retrying. It SHALL NOT automatically reissue the read, repeat the write or roll back completed writes. Other operations and non-DataScript reads retain their existing deadlines.

#### Scenario: Reload the plugin

- **WHEN** an existing installation is reloaded without applying Setup
- **THEN** authored graph content is not migrated

#### Scenario: Install next to existing Publisher definitions

- **WHEN** Install / update runs in a graph that contains Publisher tags and fields with values
- **THEN** the Lecturer tags and fields are created with titles under the prefix "ll.", and every Publisher definition, tag assignment and value is unchanged afterwards

#### Scenario: Update continues after a slow property read-back

- **WHEN** an update adds a property and the host returns its definition 12 seconds after the read-back query begins
- **THEN** the report shows the pending property while the query runs, the update issues one property write and one immediate read-back for it, and the installer continues to stored schema verification

#### Scenario: The property read-back never responds

- **WHEN** the host acknowledges the property write but the immediate DataScript query remains pending at 30 seconds
- **THEN** the installation report identifies the unverified property and directs the operator to Preview changes, with no further schema steps or automatic retry

#### Scenario: Update continues after a slow tag identity check

- **WHEN** Install / update reaches a new field attachment and its native tag identity query returns a matching tag after 12 seconds
- **THEN** the operation report records that the query is pending before any attachment write and the installer attaches and verifies the field when that same query returns

### Requirement: Edit lecture
The Authoring editing process SHALL preserve native typed values and distinguish plugin-local settings from graph fields.

#### Scenario: Change a plugin-local display policy
- **WHEN** the native-control display policy is saved
- **THEN** native graph field values remain unchanged

### Requirement: Capture snapshot and plan output
Publishing SHALL read native snapshot inputs and plan target-specific output using the packaged contracts, without loading plugin source at runtime.

Publishing SHALL admit a native host reporting a numeric three-component Logseq version from 2.0.0 inclusive to 3.0.0 exclusive when the authenticated API identifies a DB-capable host, the open DB graph has the required identity and path, and the connection capability checks pass. Hosts outside the version range and hosts that fail a connection check SHALL establish no snapshot session.

#### Scenario: Run installed Logseq Lecturer without Node
- **WHEN** an installed Logseq Lecturer is given a captured Lecture and Node is absent
- **THEN** normalization and compilation use packaged Python/resources

#### Scenario: Connect across the Logseq DB 2.x range

- **WHEN** Logseq Lecturer connects to a DB host reporting 2.0.0, 2.0.1, 2.0.2, 2.0.3, or 2.1.0 with valid credentials and successful graph and capability checks
- **THEN** Logseq Lecturer establishes a session carrying the reported version and the open graph UUID, and can read a page from that session

#### Scenario: Reject unsupported major versions

- **WHEN** the authenticated host reports version 1.99.0 or 3.0.0
- **THEN** Logseq Lecturer reports NATIVE_HOST_INCOMPATIBLE and leaves no active session

#### Scenario: Reject a DB host whose capabilities are unavailable

- **WHEN** a 2.0.3 DB host answers the connection probe for native property definitions without a list
- **THEN** Logseq Lecturer reports NATIVE_CAPABILITY_UNAVAILABLE and leaves no active session

#### Scenario: Reject a file graph

- **WHEN** the host reports 2.0.3 with DB support but the open graph is a file graph
- **THEN** Logseq Lecturer reports NATIVE_DB_GRAPH_REQUIRED and leaves no active session

### Requirement: Allocate readable output locations

Publishing SHALL derive the leaf directory from the Lecture title for the Current build and, when Keep generation history is enabled, for the artifact store. The output layout settings SHALL control whether a graph-name directory is included and how many nearest titled native page or block ancestors are included. Ancestors SHALL be arranged in native outline order, outermost first. The default SHALL include the graph name and have an ancestor depth of zero. Depth zero SHALL skip ancestor directories. The same settings SHALL apply for desktop, CLI and automatic exports. Invalid options SHALL be reported without creating output directories.

Logseq Lecturer SHALL sanitize each label to a safe directory segment and match candidates by filesystem name equivalence. Logseq Lecturer SHALL use ownership metadata to distinguish graph, native ancestor and Lecture directories. For a new allocation it SHALL check the plain name, then `_2`, `_3` and so on until it finds the same owner or an unoccupied candidate. It SHALL preserve occupied entries belonging to other owners or without a verified owner. Subsequent exports SHALL reuse the assigned directory for the same identity and root. An assigned directory with a conflicting or unverifiable owner SHALL cause a destination or integrity error and SHALL preserve the existing contents. Concurrent exports SHALL produce distinct assignments for different owners and one assignment per owner.

In history mode, new Generation directories SHALL use sequential names scoped to their Lecture. The metadata SHALL keep the existing Generation UUID and map it to the assigned location. Current and retained Generations SHALL be looked up by validated identity across supported layouts. Live and pinned Preview URLs SHALL continue resolving without a scan of unrelated Lectures. A Lecture with an earlier UUID-based artifact layout SHALL adopt the readable layout on its next committed revision. An unchanged Generate SHALL continue to use its committed Generation. Failed, interrupted or superseded adoption SHALL leave the previous authoritative Generation available. Retained Generations from the earlier layout SHALL remain available under the existing retention rules.


When an earlier Current build exists at a different location, successful installation SHALL report the new path and preserve the earlier files. When a PDF is available, Logseq Lecturer SHALL name its stable build file from the Lecture title and report the installed name. Logseq Lecturer SHALL apply filesystem and configured title limits. A title change SHALL update the PDF filename within the assigned directory, with post-installation cleanup of the former owned filename.

#### Scenario: Publish beside the named parent page and block

- **GIVEN** Command Line Agents is a Lecture under page Engineering and block Tools and the settings enable Keep generation history, omit the graph name and use two ancestor levels
- **WHEN** the author generates its first Presentation
- **THEN** the HTML is available at `builds/engineering/tools/command-line-agents/presentation/index.html`
- **AND** the committed artifact appears under `artifacts/engineering/tools/command-line-agents/generations/generation-1/` and Preview opens the same Lecture by identity

#### Scenario: Skip two occupied candidates and reuse the assignment

- **GIVEN** `command-line-agents` belongs to a different Lecture and `command-line-agents_2` contains an unrelated user file
- **WHEN** a third Lecture with the same title generates there twice
- **THEN** the first export claims `command-line-agents_3`, the second uses that assignment, and the two earlier directories keep their contents

#### Scenario: Keep allocation across a Logseq move

- **WHEN** an author moves an already assigned Lecture under another page and changes its title
- **THEN** the next export uses the assigned paths in both trees and keeps those paths associated with the same UUIDs

#### Scenario: Follow a readable Generation while retaining pinned history

- **GIVEN** a Lecture has a UUID-based committed Generation and an open pinned Preview
- **WHEN** a revised export commits in the readable layout
- **THEN** the live link advances to the new Generation and the pinned link continues to open the earlier retained Generation
- **AND** a failure before publication of the new layout would leave the previous Generation authoritative

### Requirement: Publish direct output

Publishing SHALL select direct mode for desktop, CLI and automatic exports when Keep generation history is absent or false. An export in direct mode SHALL stage and validate all requested enabled output closures before installing them under the assigned Current build path. On success it SHALL make the completed build current without creating a retained Generation. When the setting is true, Publishing SHALL use Publish generation. A configuration change alone SHALL preserve the current files, the live publication and previously retained Generations.

Publish direct output starts when Logseq Lecturer accepts an export request in direct mode. Logseq Lecturer SHALL preserve the preceding completed build when rendering or compilation fails and SHALL prevent cancelled or superseded jobs from publishing. Installation SHALL preserve unrelated files, keep verified matching files in place and clean up obsolete owned files only after replacement installation succeeds. A direct PDF replacement SHALL be installed as one complete file. Enabled unrequested targets with verified available files SHALL be retained with honest freshness. Disabled targets SHALL be withdrawn from the completed build. If publication is interrupted after installation begins, Logseq Lecturer SHALL keep the pending journal, recover the last completed state before further installation or Preview delivery, and report a recoverable failure if it cannot complete recovery.

An unchanged direct export SHALL keep the same published revision when the destination is complete. If an owned requested output is missing or damaged, Logseq Lecturer SHALL verify reusable files or render the affected requested target again and restore the build. If a required retained unrequested output cannot be verified or recovered from a known complete source, Logseq Lecturer SHALL report the affected target and keep that failed attempt from becoming current. The direct CLI report SHALL expose the completed build paths and identify the direct output mode without presenting a Generation ID. Versioned exports SHALL retain the existing Generation report and paths.

When an output file's previously validated version still establishes the exact required bytes, Publish direct output SHALL reuse that validation during the export. If the file version no longer provides that evidence, Publishing SHALL verify the required bytes before counting the file as valid, or use the existing repair or failure path.

#### Scenario: Publish a text edit with an unchanged model

- **GIVEN** a warmed direct export session has verified the 624 MiB installed model of a completed Presentation, and the model has remained unchanged
- **WHEN** a text-only edit changes only the required HTML bytes
- **THEN** the new completed revision contains the edited HTML and the same model file at its published path, and the exporter neither rereads that installed model for hashing nor rewrites it

#### Scenario: Repair a same-size owned file edit

- **GIVEN** an owned model in a completed direct build is overwritten with different bytes and its modification time is restored
- **WHEN** the author requests the same Presentation
- **THEN** Logseq Lecturer detects the mismatch and restores the expected bytes before reporting a successful export

#### Scenario: Write the default export to its stable location

- **GIVEN** a Lecture with HTML and PDF enabled and no history option configured
- **WHEN** Generate completes successfully
- **THEN** the assigned `builds/` folder contains the HTML and PDF, and the artifact store contains no new Generation for that export

#### Scenario: Fail Typst in a combined direct export

- **GIVEN** the Current build already contains a complete Presentation and Document
- **WHEN** an export stages new HTML but Typst fails before installation
- **THEN** the previous HTML and PDF remain byte-for-byte identical and live Preview continues to show the preceding build

#### Scenario: Reconcile a direct build with a missing stylesheet

- **WHEN** a publisher deletes an owned stylesheet from the Current build and requests the same Presentation
- **THEN** Logseq Lecturer restores a valid stylesheet and reports the existing readable path without creating a Generation

#### Scenario: Enable and then disable Generation history

- **WHEN** the author enables Keep generation history, produces a Generation, pins it and later completes a direct export after disabling the setting
- **THEN** the pinned Preview still opens the retained Generation, the live link shows the completed direct build, and the direct export adds no Generation

### Requirement: Follow direct output in Preview

For direct mode, Follow preview SHALL resolve and serve the Presentation of the completed Current build through the stable live address, including numbered slide links. The first desktop Preview of an eligible Lecture in a session of the desktop application SHALL generate its Presentation before opening it, also when Presentation output is already available, and SHALL use the selected publication mode to request only the Presentation. A later Preview of the same Lecture in the same session SHALL open the available output and SHALL generate only when no Presentation output is available. Logseq Lecturer SHALL advertise an edited direct result only after publication succeeds. The latest completed live result remains authoritative across a mode change until a succeeding result is published.

Preview SHALL validate served files against the direct revision it advertises. When a client requests a resource from a superseded direct revision, Logseq Lecturer SHALL serve it only when the current build still has the exact authorized bytes. Otherwise the response SHALL mark the old request unavailable until the client follows the current result. The direct build SHALL support live Preview without exposing a new pinned view. Previously retained pinned Generations remain governed by their retention policy.

When opening an existing direct Presentation, Follow preview SHALL establish the completed publication state and the validity of the HTML entrypoint without reading the full Presentation closure. It SHALL make the requested Slide usable without reading model bytes that the Slide does not use. It SHALL verify other declared files when serving them. An invalid completion record or a missing or invalid entrypoint of a declared completed Presentation SHALL report that result as unavailable. Automatic first-Preview generation remains available for an eligible Presentation that has yet to be published, also after its first Preview in the session.

#### Scenario: Open a later Slide with an unused model in the closure

- **GIVEN** a completed direct Presentation includes a 624 MiB model for another Slide
- **WHEN** the author reopens the stable live address at slide 7, fragment 1, which uses text and an image
- **THEN** slide 7 opens at fragment 1 with its image available, and no bytes of the unused model are read or transferred before the Slide is usable

#### Scenario: Reject changed bytes when a later resource is requested

- **GIVEN** a completed direct build has valid HTML and the resource for a later Slide has been overwritten
- **WHEN** the reader opens a Slide that does not use the affected resource and later requests that resource
- **THEN** the initial Slide is usable and Preview rejects the changed bytes under the published resource address

#### Scenario: Report a missing HTML entrypoint of a completed Presentation

- **GIVEN** a completed direct build still declares an HTML entrypoint whose file was removed, and the author already previewed this Lecture in the current session
- **WHEN** the author clicks desktop Preview again
- **THEN** the action reports that the existing Presentation is unavailable and leaves the published revision and other output files unchanged

#### Scenario: Follow a direct export with a changed image

- **WHEN** an author replaces an image and a direct export completes while live Preview is open on slide 7
- **THEN** Preview follows the new build at slide 7 or the last available slide, and an old image request cannot receive the new bytes under the earlier revision's address

#### Scenario: Generate on the first Preview of a session

- **GIVEN** a Lecture has a completed direct Presentation from an earlier session, and the author has not previewed it since starting the desktop application
- **WHEN** the author clicks desktop Preview
- **THEN** Lecturer generates the Presentation only, publishes it, and opens the live address on the new build; a second Preview in the same session opens the address without generating

### Requirement: Publish generation

When Keep generation history is enabled, Publishing SHALL commit complete requested outputs atomically and retain the previous generation if the job fails before commit. Publish generation starts when Logseq Lecturer accepts an export request. Before reporting successful completion, Logseq Lecturer SHALL expose the available file closures of the committed generation as a current build at a stable path scoped to the configured destination and graph/Lecture identity. Logseq Lecturer SHALL leave matching files in place and install only missing or changed files. It SHALL remove obsolete owned files, including withdrawn target files, after generation commits and required replacements have been installed. The completed build SHALL include complete retained closures for enabled unrequested targets when available.

Publishing SHALL preserve unrelated files and other Lectures. A failure before generation commit SHALL preserve the previous current build. A destination failure after generation commit SHALL be reported as incomplete. A successful retry, including a request with no changes to render, SHALL reconcile the build with the committed generation before reporting success. Superseded work SHALL NOT replace a newer build.

Logseq Lecturer SHALL use Allocate readable output locations for both locations. An unchanged Generate SHALL keep the committed Generation identity and reconcile the Current build under its assigned location.

#### Scenario: Generate a PDF after renaming a page
- **WHEN** the page Intro to Graphs is renamed Advanced Graph Theory and a successful export has a PDF available
- **THEN** the same build directory contains `document/Advanced Graph Theory.pdf` and the export reports that path
- **AND** the previous generated `document/Intro to Graphs.pdf` is absent after successful completion

#### Scenario: Generate two Lectures with the same title
- **WHEN** two Lectures named Intro to Graphs in the Course Notes graph successfully generate for the first time
- **THEN** the first build appears under `builds/course-notes/intro-to-graphs/` and the second appears under `builds/course-notes/intro-to-graphs_2/`
- **AND** renaming the first Lecture and generating again updates its original build path

#### Scenario: Generate a readable build for a Lecture with earlier ID-based output
- **WHEN** Generate finds an existing ID-based build and successfully publishes its outputs, including when the requested generation has no changes to render
- **THEN** Logseq Lecturer reports the readable location, where the current generated HTML and PDF can be opened
- **AND** the old HTML and PDF remain at their original ID-based paths with their previous contents

#### Scenario: One requested target fails
- **WHEN** a combined HTML/PDF export fails during either target
- **THEN** the existing current pointer and committed files remain unchanged
- **AND** the previous HTML and PDF still open at their current build paths

#### Scenario: Rebuild the same Lecture
- **WHEN** a successful Generate changes a PDF and removes an image from its last available target closure
- **THEN** the PDF at the same current build path contains the updated content and that image is absent from the current build
- **AND** a neighboring Lecture's PDF and a user file outside the owned build retain their bytes

#### Scenario: Reuse matching template files and assets
- **WHEN** a content-only edit changes a presentation's HTML and its shared template stylesheet and image have the same bytes as in the previous build
- **THEN** the HTML at the existing path shows the edit and the stylesheet and image keep their existing file identities and modification times

#### Scenario: Publish a retained target and withdraw another
- **WHEN** a presentation-only rebuild succeeds for a Lecture with an enabled, previously generated document, and the user subsequently disables the document and successfully generates again
- **THEN** the first build still contains the previous PDF with all its declared dependencies
- **AND** the later build contains the presentation without the withdrawn PDF

#### Scenario: A pre-existing file occupies the destination
- **WHEN** the reserved Lecture build path contains a user-owned directory
- **THEN** Publish generation reports a destination conflict and preserves the user directory and its contents

#### Scenario: Retry after interruption during the build update
- **WHEN** Logseq Lecturer stops after replacing one of two changed files and before installing the second
- **THEN** obsolete files eligible for post-installation cleanup are still present
- **AND** a changed-only retry installs the missing replacement and removes the obsolete files before reporting success, without replacing the file already installed

### Requirement: Follow preview

Publishing SHALL open the selected Lecture's latest completed Presentation through a stable live link and follow subsequent completed revisions. Live Preview SHALL use the completed Current build in Direct Output and the current Generation in Generation History. A new live link SHALL use a compact identity independent of editable titles. Existing live and pinned links SHALL continue to identify the same Lecture or Generation within a running preview service. A pinned preview SHALL continue to show its selected Generation subject to retention and availability. Live preview SHALL show freshness or withdrawal as applicable and recover from a missed notification by resolving the latest completed output. A carried Presentation with unchanged HTML identity SHALL remain displayed without navigation.

Preview HTML SHALL load resources from its own committed Presentation closure. Reusable resource responses SHALL be scoped to the Lecture and the exact resource bytes selected for that Presentation. Availability, runtime session data and HTML revision selection SHALL be resolved independently of the browser's resource cache. Logseq Lecturer SHALL reject missing, undeclared or altered files when serving them from storage. Opening and following a preview SHALL avoid scanning unrelated Lectures, hashing unrequested output files before displaying the first slide, or repeatedly validating the same committed manifest for simultaneous requests. Existing loopback, runtime session, range and retention guarantees SHALL apply to the new delivery route.

Live and pinned preview addresses SHALL identify the displayed slide by its one-based position in the rendered deck, including generated slides, with the Reveal fragment index when visible. Opening a numeric link, reloading it or following a new revision SHALL select that position. If the requested position exceeds the new deck length, Logseq Lecturer SHALL display the last slide and update the address to that position. A legacy named slide link SHALL open its matching slide when present and then display its position in the address.

[Follow direct output in Preview](#requirement-follow-direct-output-in-preview) governs the first Preview of a Lecture in a desktop session, subsequent reopening and Presentation-only generation in the selected mode. Desktop Preview SHALL require exactly one selected Lecture, an output directory and an enabled Presentation. Logseq Lecturer SHALL use the selected Presentation composition and output policy, and SHALL open the live link only after any required export succeeds. If the export or opening fails, Logseq Lecturer SHALL report the failure and make the Preview action available again. A disabled Presentation or invalid completed output SHALL produce an availability or integrity error.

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

### Requirement: Publish the Presentation before the Document in Auto Generate

When Auto Generate accepts a relevant change for a selected Lecture with both targets enabled and requested, Publishing SHALL resolve the Presentation before starting Document compilation unless the existing repair rules require a combined rebuild. A changed Presentation SHALL become available to Follow preview after its own successful publication. A reusable Presentation SHALL allow the Document phase to proceed without publishing a duplicate Presentation. Each phase SHALL use the selected publication mode and preserve the success and recovery guarantees of that mode.

Until a succeeding Document is published, an available previous Document SHALL retain its verified files and recorded freshness. A failed Document phase SHALL report the affected target and keep the latest successfully published Presentation available. A Document-only publication that carries the same Presentation SHALL preserve the displayed Slide and fragment without reloading the Presentation. If the previous Document cannot be verified or recovered for retention, Publishing SHALL retry both targets together under the existing verification and repair rules.

A superseded or cancelled automatic phase SHALL be prevented from publishing. Publishing SHALL start a Document continuation only if the Document still needs an update and the Presentation job remains current in the same host session, including when that job reused the Presentation. Single-target Auto Generate, manual Generate and CLI export SHALL retain their existing requested-target behavior.

#### Scenario: Follow an edit while PDF compilation is still running

- **GIVEN** Auto Generate is active for a Lecture with both targets and the live Preview is open on slide 2
- **WHEN** an edit changes both targets and Document compilation pauses
- **THEN** the browser shows the edited Presentation on slide 2 while the existing PDF still has its previous bytes
- **AND** releasing the compiler publishes the new PDF without reloading the displayed Presentation

#### Scenario: Keep the updated Preview after a Document failure

- **GIVEN** Auto Generate has published the edited Presentation and carried forward an available previous PDF
- **WHEN** the subsequent Document compilation fails
- **THEN** Logseq Lecturer reports a Document failure, the browser still shows the edit, and the previous PDF remains readable with its recorded freshness

#### Scenario: Supersede an automatic Document

- **GIVEN** Auto Generate has shown an edit in Preview and started compiling the Document for that edit
- **WHEN** a newer accepted edit supersedes that work before the PDF can publish
- **THEN** the obsolete PDF never becomes current and the final Presentation and Document reflect the newer edit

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

### Requirement: Show Install schema progress

Setup SHALL show a labeled progress bar when Install / update begins and report the current installation phase. The filled portion SHALL represent completed phases. During a prolonged wait Setup SHALL keep the current phase visible and indicate that the operation is still running. The bar SHALL reach its maximum only after stored schema verification and the installed checkpoint succeed.

A stopped attempt SHALL retain its last progress in the current graph and direct the operator to Preview changes before retrying. Starting another attempt SHALL reset progress. Switching graphs SHALL clear visible progress from the previous graph.

#### Scenario: Field attachment takes longer than expected

- **WHEN** the installer begins attaching a field and the Logseq request remains pending for eight seconds
- **THEN** Setup identifies the active phase and step, shows that it is still working, and keeps the completed phase count while the request is pending

#### Scenario: Stored verification succeeds

- **WHEN** an update has finished applying changes but is still checking stored relationships
- **THEN** the bar remains below its maximum until verification and the installed checkpoint succeed, after which Setup shows completion and fills the bar

#### Scenario: An attempt stops and is retried

- **WHEN** a read fails during an installation and the operator previews and starts a new attempt in the same graph
- **THEN** the failed attempt never shows completion and the new attempt starts at the first phase with zero completed phases

### Requirement: Number Slides by outline position

The suite SHALL assign Slide references as consecutive 1-based positions within a Lecture in depth-first native outline order, displayed as `S<number>`. The sequence SHALL include all authored Slides regardless of their Visibility, target eligibility, Slide type or presence in generated lists. It SHALL also include one position immediately before the descendants of each Chapter for which a mode-selected automatic Chapter-start slide is established. The Chapter UUID SHALL identify that position. Numbering SHALL continue across Chapters. Standalone Contents, Bibliography, and other generated or expanded deck steps SHALL consume no reference positions.

Authoring and Publishing SHALL derive identical results from the same complete graph outline and graph-owned settings, using the shipped defaults of the selected authoring contract when applicable. Publishing SHALL compute references before target filtering. References SHALL be computed for the same presentation eligibility projection regardless of the diagnostic's export target. External overrides that exist only in Logseq Lecturer SHALL remain outside this reference calculation.

For each Chapter, the calculation SHALL establish presence from the effective Chapter-start mode, Lecture presentation output, Chapter and ancestor Visibility, and eligible authored Slides. It SHALL apply the mode, empty-list and per-list placed Contents suppression rules of Presentation contents. Retired chapter overview values SHALL NOT affect presence. A Chapter-start slide SHALL consume one position when at least one requested list is established to remain. A confirmed exclusion or absence SHALL consume none. When a relevant unreadable or unresolved input can change the outcome, the Chapter SHALL remain unnumbered and consume no position. A missing, conflicting or ambiguous native order SHALL produce no guessed sequence for the affected Lecture. Reference calculation and display SHALL make no graph writes and SHALL require no prior export or Logseq Lecturer feedback channel.

#### Scenario: Number Slides across Chapters with a hidden Slide

- **WHEN** a Lecture contains Chapter 1 with Slides Intro and Goals, then Chapter 2 with Slides Components (Visibility Document only) and Interfaces, and a Contents block before Chapter 1, with no automatic Chapter-start mode enabled
- **THEN** Intro, Goals, Components and Interfaces have the Slide references S1, S2, S3 and S4, and the Contents block has none

#### Scenario: Insert a Slide

- **WHEN** an author inserts a new Slide Scope between Intro and Goals in that Lecture
- **THEN** Scope is S2, Goals becomes S3, and Components and Interfaces become S4 and S5, without any graph write caused by numbering

#### Scenario: Number an automatic opening ahead of its Chapter's authored Slides

- **WHEN** Methods follows S5, resolves Presentation roadmap and has an eligible authored Slide
- **THEN** Methods' automatic position is S6 and its first authored Slide is S7 in the outline and in Logseq Lecturer's diagnostic reference data for the same graph revision

#### Scenario: Keep authored references when an ancestor excludes a Chapter

- **WHEN** Methods follows S5, requests a roadmap, and is inside a Document only branch
- **THEN** Methods consumes no automatic position, its first authored Slide is S6, and the next authored Slide continues from that number

#### Scenario: Reserve one position for the remaining list

- **WHEN** Methods selects Both, a presentation-visible inline Roadmap supplies that list, and a visible Slide is included in Chapter contents
- **THEN** Methods consumes one automatic position for the remaining Chapter contents list. A second eligible placed list supplying Chapter contents removes that position.

#### Scenario: Defer a number for an unresolved inherited mode

- **WHEN** Methods can inherit its opening only from an unreadable graph profile and either a roadmap or Off remains possible
- **THEN** Methods is unresolved and consumes no position. The following authored Slide uses the next reference based on established positions in both deployments.

#### Scenario: Number a Chapter whose retired overview value excluded it

- **WHEN** Methods follows S5, inherits Presentation roadmap, has an eligible authored Slide and still stores the retired Show contents value No
- **THEN** Methods' automatic position is S6 and its first authored Slide is S7, in the outline and in Logseq Lecturer's diagnostic reference data.

### Requirement: Report actionable diagnostics

Logseq Lecturer SHALL present every error and warning reported by Plan output or Publish generation to the author with:

- an English summary;
- the affected output;
- a Source location when the Diagnostic concerns a node;
- an explanation;
- a corrective action.

Technical details SHALL be shown separately from this text: the code, node UUID, field key and target. The Source location SHALL name the Lecture, the enclosing Chapter, the enclosing Slide by Slide reference and title, and a content excerpt of at most 60 characters. When a field is involved, it SHALL also name the field by its native display title. For a node outside every Slide in a presentation context, the location SHALL name the nearest preceding Slide. A code without a described message SHALL still be presented with a generic English summary, its Source location and its technical details. Errors SHALL be distinguishable from warnings, and the report SHALL state which requested outputs were not generated.

#### Scenario: Report content outside a Slide

- **WHEN** a Lecture's Chapter 2 "Architecture" contains Slide S6 "Components" followed by a sibling Quote block "The interface between client and server is versioned." and the author generates the presentation
- **THEN** Logseq Lecturer reports the error "Content is outside a slide" for the presentation with the location `Chapter 2 "Architecture" › after Slide S6 "Components" › "The interface between client and server is versioned."`
- **AND** the corrective action tells the author to indent the block under a Slide, make it a Slide, or remove its Lecturer tag, and the technical details show `PRESENTATION_SLIDE_REQUIRED` and the Quote block's UUID

#### Scenario: Report an undescribed code

- **WHEN** a renderer reports a warning with a code that has no described message for a block in Slide S3 "Results"
- **THEN** Logseq Lecturer shows a generic warning summary that names the code, the location `Slide S3 "Results" › "<excerpt>"`, and states that the output was generated

### Requirement: Collect node-level errors during Plan output

While building a target's outline, Plan output SHALL continue after a node-level error. It SHALL omit the branch of the affected node and SHALL collect further errors for the same target up to 50 errors per target. It SHALL report how many additional errors were omitted beyond that limit. Errors that invalidate the whole Snapshot or Lecture structure SHALL stop planning immediately. When the outline has errors, later planning stages such as reference and citation resolution SHALL NOT run for that target, so their errors are reported once the outline errors are resolved. No Generation SHALL be committed for a requested target with errors, and the previous current build SHALL remain unchanged. A child of an excluded branch SHALL NOT produce additional errors that are caused only by that exclusion.

#### Scenario: Report two independent errors in one export

- **WHEN** a Lecture contains Slide S1 "Components", a sibling Quote block after it, Slide S2 "Results" and another sibling Quote block after that, and the author generates the presentation
- **THEN** one report lists two "Content is outside a slide" errors located after S1 and after S2, no new Generation is committed, and the previous presentation still opens at its current build path

### Requirement: Navigate from a diagnostic to its source

The desktop application Logseq Lecturer SHALL list the reported problems grouped by Lecture and output in the order of their Source locations. For each problem with a node, it SHALL provide an action that opens the block in Logseq. If the installed Logseq cannot open the block directly, the action SHALL copy a block reference that can be pasted into Logseq and SHALL tell the author so. Logseq Lecturer SHALL provide a "Copy location" action that includes titles and the excerpt. It SHALL provide a separate "Copy for support" action that contains only codes, severities, targets, Slide reference numbers, UUIDs, field keys and the Logseq Lecturer version, and excludes titles, excerpts and field values. The headless exporter SHALL include the same summary, location, explanation, action and technical details for each problem in its machine-readable report, next to the existing raw diagnostics.

#### Scenario: Open a problem's block

- **WHEN** the author selects "Open in Logseq" for the error at Slide S6 while Logseq is running with the exported graph
- **THEN** Logseq shows the paragraph from that error, or Logseq Lecturer reports that it copied the paragraph's block reference for pasting into Logseq

#### Scenario: Copy a problem for support

- **WHEN** the author selects "Copy for support" for that same error
- **THEN** the clipboard contains `PRESENTATION_SLIDE_REQUIRED`, `error`, `presentation`, `S6`, the paragraph UUID and the Logseq Lecturer version, and does not contain "Architecture", "Components" or any text of the paragraph

### Requirement: Review Slide references when presentation visibility changes

A change affecting Lecture outputs, Visibility or its precedence, ancestor eligibility, Slide type fallbacks, placement eligibility, Chapter-start mode, list membership or automatic suppression SHALL assess its impact on Chapter-start reference positions. Its OpenSpec impact artifact SHALL identify the affected rule and either link the updated shared vectors, implementation and user guidance as applicable, or give a reasoned determination that reference results are unaffected. The suite's pull-request verification SHALL enforce a recorded assessment for changes to the owned rules and reviewed implementation surfaces. It SHALL execute the shared reference vectors against both deployments. The gate SHALL also cover changes to the impact registry itself.

#### Scenario: Reject an unreviewed Visibility fallback change

- **WHEN** a proposed change alters the Title Slide Visibility fallback at an owned rule or implementation path and supplies no Slide reference impact assessment
- **THEN** pull-request verification fails and names the affected source and missing assessment

#### Scenario: Verify a change that changes reference positions

- **WHEN** a change to ancestor Visibility can newly exclude a Chapter-start slide, declares that impact and adds a vector with the expected new reference sequence
- **THEN** verification runs the vector in both deployments and fails if either still assigns a position to the excluded Chapter

#### Scenario: Accept an assessed change outside the presentation projection

- **WHEN** a Visibility change affects only document rendering and records why the presentation eligibility and reference sequence stay the same
- **THEN** the impact check accepts that disposition and the shared reference test run remains required

### Requirement: Report an unmigrated Publisher graph

Capture snapshot SHALL read only definitions of the namespace `logseq-lecturer`. When a requested Lecture carries no Lecture type in the current namespace but carries the Publisher publication type, Publishing SHALL report the diagnostic `PUBLISHER_GRAPH_NOT_MIGRATED` for that node, naming Migrate from Publisher in the Lecturer plugin as the remedy, and SHALL produce no output for it.

#### Scenario: Export from a graph that was not migrated

- **WHEN** the author selects a page that is tagged only with the Publisher publication tag and starts an export
- **THEN** Logseq Lecturer reports `PUBLISHER_GRAPH_NOT_MIGRATED` with the page as source location and the hint to run Migrate from Publisher, and writes no output files

#### Scenario: Export after migration

- **WHEN** the same page carries both the legacy Publisher tag and the current Lecture tag after Migrate from Publisher
- **THEN** the export reads the Lecturer values only and writes the output to the location used before the migration

### Requirement: Place a Current build in an Explicit build location

Publishing SHALL accept, in direct mode, an Explicit build location for one Lecture instead of an allocated readable location. The Explicit build location SHALL use a flat layout: the Presentation closure with its HTML entrypoint `index.html` at the top of the directory and, when the Document is requested, the PDF beside it, named from the Lecture title as in *Allocate readable output locations*. Publishing SHALL install into the directory only when it does not exist, is empty, or its ownership metadata names the same graph and Lecture identity; otherwise it SHALL report a destination error and leave the directory unchanged. It SHALL NOT allocate a suffixed alternative and SHALL NOT register the directory in an output directory's location registry. Staging, validation, incremental installation, recovery, cleanup of owned files and preservation of unrelated files SHALL follow *Publish direct output*. A request combining an Explicit build location with Keep generation history SHALL be rejected before any write.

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

### Requirement: Keep proof logs out of the repository
A proof log is the report that a proof, qualification or live-test run writes, such as case results, capability tables, host versions, screenshots and command output. Proof logs SHALL be development output: tools SHALL write them below the ignored folder `output/proof-logs/`, and the repository SHALL NOT track them. Release CI SHALL keep the proof logs of its runs as workflow artifacts.

The repository SHALL keep the frozen contract baseline and pinned proof inputs. The tracked check-input inventory SHALL identify each input and its reader.

#### Scenario: Requalify a template
- **WHEN** the maintainer runs `proof_templates.py --template suite-default`
- **THEN** `templates.json` and `suite-default-capabilities.json` are written below `output/proof-logs/` and the report creates no tracked files

#### Scenario: Run the checks without proof logs
- **WHEN** a fresh checkout contains no proof log
- **THEN** `npm run check` and `npm test` pass and no report appears in the tracked verification inputs.

#### Scenario: Keep release qualification logs
- **WHEN** release CI runs `python3 scripts/release.py native`
- **THEN** the proof logs of that run are uploaded in the workflow artifact `qualification-native` under `native-evidence/`, and the run commits nothing to the repository

### Requirement: Retire the presentation compatibility inputs

The schema update SHALL retire the presentation fields *Custom block position* (`position`), *Floating position* (`float_position`), *Additional table classes* (`table_custom_classes`) and *Background size* (`background_size`), using the existing retired-input handling and a contract revision under ADR-suite-011. Stored values SHALL remain in the graph and SHALL NOT be converted. Publish generation SHALL ignore them with one warning at their element. The output SHALL equal the output of the same element without those values. The fields that were already retired keep their status.

#### Scenario: Export a block with a floating position
- **WHEN** a Block stores Floating position Top right and Custom block position `left: 2em`, and the author exports the presentation
- **THEN** the Block renders at its ordinary place in the layout, generation reports two retired-input warnings at that Block, and the graph still stores both values.

#### Scenario: Export a table with additional classes
- **WHEN** a Table stores Additional table classes `striped compact` and the author exports both outputs
- **THEN** the table carries none of those classes, generation reports one retired-input warning at the Table, and the table is otherwise rendered as before.

### Requirement: Read the Slide background field as a colour only

Plan output SHALL read the value of the Slide background field as a colour. A stored value that is not a colour SHALL remain in the graph, SHALL be ignored, and SHALL be reported with one warning at the Slide. The warning SHALL say that an image or video background is set with a Slide background block. Publishing SHALL NOT look up, read or download a file that such a value names, and SHALL NOT fail because that file is missing.

A colour in the field, the background opacity and a Slide background block SHALL keep their present effect.

#### Scenario: Export a Slide with a stored image address
- **WHEN** a Slide stores the Slide background `../assets/hall.jpg` and the author exports the Presentation
- **THEN** the Slide is shown with the Theme's background, generation reports one warning at the Slide that names the Slide background block as the replacement, and the value remains in the graph

#### Scenario: Keep a coloured Slide
- **WHEN** a Slide stores the Slide background `#e9c46a` with the background opacity 0.9
- **THEN** the Slide is shown with that colour at that opacity and no warning is reported

#### Scenario: Move the image into a block
- **WHEN** the author of the first Slide adds a child block that holds `hall.jpg`, gives it the type Slide background, and exports again without removing the stored address
- **THEN** the Slide shows the photograph as its background, and the warning about the stored address is still reported until the author removes that value

#### Scenario: Name a file that does not exist
- **WHEN** a Slide stores the Slide background `../assets/deleted.png` and no such file exists
- **THEN** the Presentation is generated with the warning at the Slide, and generation does not fail

#### Scenario: Check without generating
- **WHEN** an operator runs `check` for a Lecture with three Slides that store an image address in the field
- **THEN** the result lists three warnings, each with the location of its Slide

### Requirement: Show the date of a Lecture in its date format

Publishing SHALL resolve the date format of a Lecture in this order: the Lecture's value, its Design profile's value, the selected Template's default, and `iso`. Publishing SHALL write a generated or fixed date in the resolved format:

| Format | 14 December 2026 is written as | 3 May 2027 is written as |
| --- | --- | --- |
| `numeric` | `14.12.2026` | `03.05.2027` |
| `iso` | `2026-12-14` | `2027-05-03` |
| `long-de` | `14. Dezember 2026` | `3. Mai 2027` |
| `long-en` | `14 December 2026` | `3 May 2027` |
| `month-year-de` | `Dezember 2026` | `Mai 2027` |
| `month-year-en` | `December 2026` | `May 2027` |

Every place of both outputs that shows the date of the Lecture SHALL show this text, and a Template SHALL receive this text as the date. Publishing SHALL also give a Template the date in ISO form under a name of its own. The date mode Custom text SHALL show its text as typed, and the date mode None SHALL show no date, whatever the format.

#### Scenario: Print the same date on Slides and in the PDF
- **WHEN** a Lecture with the fixed date `2026-12-14` sets the Date format `long-de` and is generated in both outputs
- **THEN** its Title Slide and its PDF title block both show "14. Dezember 2026"

#### Scenario: Set the format for all lectures
- **WHEN** a Design profile sets the Date format `month-year-en`, one Lecture with that profile sets none and a second one sets `numeric`, and both are generated in December 2026 with the date mode Generation
- **THEN** the first shows "December 2026" and the second shows the day of generation, such as "14.12.2026"

#### Scenario: Keep a custom date text
- **WHEN** a Lecture with the date mode Custom text and the text "Summer term 2026" sets the Date format `long-en`
- **THEN** both outputs show "Summer term 2026"

#### Scenario: Use a Template without a date default
- **WHEN** a Lecture with the fixed date `2026-12-14` sets no Date format, has no Design profile value, and uses a Template that sets no default
- **THEN** both outputs show "2026-12-14", as before this change

### Requirement: Start automatic updates only for relevant changes

When Auto Generate is turned on, Publishing SHALL run one generation for the selected Lectures. After that it SHALL start an automatic generation only when a selected Lecture, a row it depends on, an asset it uses or a template changes, or when the selection changes. Publishing SHALL compare the content of the rows a Lecture depends on, without the times at which Logseq recorded that a row was created or updated; a change of those times alone SHALL NOT start a generation. Each automatic generation SHALL report why it started: that Auto Generate was turned on, the number of changed blocks per changed Lecture and whether its files changed, that templates changed, or that the selection changed. The desktop application SHALL show that reason in the run's Log section.

#### Scenario: Turn on Auto Generate without edits

- **GIVEN** a selected Presentation that is not edited
- **WHEN** the operator turns on Auto Generate and waits five seconds
- **THEN** exactly one generation runs, it is not cancelled, and its Log section says "Auto-generate was turned on"

#### Scenario: Only a timestamp changes

- **GIVEN** Auto Generate is on for a Presentation and its first generation has finished
- **WHEN** Logseq records a new update time on the page that contains the Presentation, without changing any other field
- **THEN** no generation starts

#### Scenario: Edit one block

- **GIVEN** Auto Generate is on for the Presentation "Intro" and its first generation has finished
- **WHEN** the operator changes the text of one block of "Intro"
- **THEN** one generation runs and its Log section says "1 block changed in “Intro”"

### Requirement: Verify current suite boundaries

The suite SHALL verify all three published producer projection hashes against the latest applicable approved revisions, reproduce the frozen runtime contracts and reject new or obsolete dependency exceptions independently of historical import files.

#### Scenario: An export is reformatted

- **WHEN** a newline is appended to the published schema manifest without a revised approval
- **THEN** the contract check fails and names schema-manifest.json even though the parsed JSON is unchanged

#### Scenario: A reviewed dependency disappears

- **WHEN** an application module removes its last import of an adapter listed as an exception
- **THEN** the architecture check reports the obsolete allowance until it is removed

### Requirement: Default a Title Slide to the presentation output

During Plan output, Publishing SHALL use `presentation` as the final Visibility fallback for a Slide with the native Title choice when local and otherwise applicable configured Visibility values are absent. The generic Visibility fallback remains `show` for other content. An excluded Slide SHALL exclude its branch according to existing Visibility rules. Existing Lecture output restrictions, explicit Visibility values and the document title generated from Lecture metadata retain their behavior.

#### Scenario: Export a Lecture with a default Title Slide

- **WHEN** a Lecture titled Research Notes contains a Title Slide titled Talk Cover with a child subtitle Deck Introduction, a Standard Slide titled Methods, and no Visibility overrides or configured defaults on either Slide, and an author exports both outputs
- **THEN** the presentation contains Talk Cover and Deck Introduction, while the PDF contains Research Notes and Methods and omits both Talk Cover and Deck Introduction

#### Scenario: Explicitly include a Title Slide in both outputs

- **WHEN** an author sets that Title Slide's Visibility to Always and exports both outputs again
- **THEN** the presentation and PDF each contain Talk Cover and Deck Introduction, and the PDF still contains its own Research Notes title

#### Scenario: Retain a configured Visibility default

- **WHEN** a Lecture uses a supported Template that provides `show` as its Visibility default and contains a Title Slide with unset local Visibility
- **THEN** both enabled outputs contain the Title Slide and its eligible child content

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
