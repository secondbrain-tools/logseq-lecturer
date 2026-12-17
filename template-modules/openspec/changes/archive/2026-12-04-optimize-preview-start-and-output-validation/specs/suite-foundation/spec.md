## MODIFIED Requirements

### Requirement: Publish direct output

Publishing SHALL select direct mode for desktop, CLI and automatic exports when Keep generation history is absent or false. An export in direct mode SHALL stage and validate all requested enabled output closures before installing them under the assigned Current build path. On success it SHALL make the completed build current without creating a retained Generation. When the setting is true, Publishing SHALL use Publish generation. A configuration change alone SHALL preserve the current files, the live publication and previously retained Generations.

Publish direct output starts when Publisher accepts an export request in direct mode. Publisher SHALL preserve the preceding completed build when rendering or compilation fails and SHALL prevent cancelled or superseded jobs from publishing. Installation SHALL preserve unrelated files, keep verified matching files in place and clean up obsolete owned files only after replacement installation succeeds. A direct PDF replacement SHALL be installed as one complete file. Enabled unrequested targets with verified available files SHALL be retained with honest freshness. Disabled targets SHALL be withdrawn from the completed build. If publication is interrupted after installation begins, Publisher SHALL keep the pending journal, recover the last completed state before further installation or Preview delivery, and report a recoverable failure if it cannot complete recovery.

An unchanged direct export SHALL keep the same published revision when the destination is complete. If an owned requested output is missing or damaged, Publisher SHALL verify reusable files or render the affected requested target again and restore the build. If a required retained unrequested output cannot be verified or recovered from a known complete source, Publisher SHALL report the affected target and keep that failed attempt from becoming current. The direct CLI report SHALL expose the completed build paths and identify the direct output mode without presenting a Generation ID. Versioned exports SHALL retain the existing Generation report and paths.

When an output file's previously validated version still establishes the exact required bytes, Publish direct output SHALL reuse that validation during the export. If the file version no longer provides that evidence, Publishing SHALL verify the required bytes before counting the file as valid, or use the existing repair or failure path.

#### Scenario: Publish a text edit with an unchanged model

- **GIVEN** a warmed direct export session has verified the 624 MiB installed model of a completed Presentation, and the model has remained unchanged
- **WHEN** a text-only edit changes only the required HTML bytes
- **THEN** the new completed revision contains the edited HTML and the same model file at its published path, and the exporter neither rereads that installed model for hashing nor rewrites it

#### Scenario: Repair a same-size owned file edit

- **GIVEN** an owned model in a completed direct build is overwritten with different bytes and its modification time is restored
- **WHEN** the author requests the same Presentation
- **THEN** Publisher detects the mismatch and restores the expected bytes before reporting a successful export

#### Scenario: Write the default export to its stable location

- **GIVEN** a Publication with HTML and PDF enabled and no history option configured
- **WHEN** Generate completes successfully
- **THEN** the assigned `builds/` folder contains the HTML and PDF, and the artifact store contains no new Generation for that export

#### Scenario: Fail Typst in a combined direct export

- **GIVEN** the Current build already contains a complete Presentation and Document
- **WHEN** an export stages new HTML but Typst fails before installation
- **THEN** the previous HTML and PDF remain byte-for-byte identical and live Preview continues to show the preceding build

#### Scenario: Reconcile a direct build with a missing stylesheet

- **WHEN** a publisher deletes an owned stylesheet from the Current build and requests the same Presentation
- **THEN** Publisher restores a valid stylesheet and reports the existing readable path without creating a Generation

#### Scenario: Enable and then disable Generation history

- **WHEN** the author enables Keep generation history, produces a Generation, pins it and later completes a direct export after disabling the setting
- **THEN** the pinned Preview still opens the retained Generation, the live link shows the completed direct build, and the direct export adds no Generation

### Requirement: Follow direct output in Preview

For direct mode, Follow preview SHALL resolve and serve the Presentation of the completed Current build through the stable live address, including numbered slide links. The first desktop Preview for an eligible Publication without available Presentation output SHALL use the selected publication mode to request only the Presentation. Publisher SHALL advertise an edited direct result only after publication succeeds. The latest completed live result remains authoritative across a mode change until a succeeding result is published.

Preview SHALL validate served files against the direct revision it advertises. When a client requests a resource from a superseded direct revision, Publisher SHALL serve it only when the current build still has the exact authorized bytes. Otherwise the response SHALL mark the old request unavailable until the client follows the current result. The direct build SHALL support live Preview without exposing a new pinned view. Previously retained pinned Generations remain governed by their retention policy.

When opening an existing direct Presentation, Follow preview SHALL establish the completed publication state and the validity of the HTML entrypoint without reading the full Presentation closure. It SHALL make the requested Slide usable without reading model bytes that the Slide does not use. It SHALL verify other declared files when serving them. An invalid completion record or a missing or invalid entrypoint of a declared completed Presentation SHALL report that result as unavailable. Automatic first-Preview generation remains available for an eligible Presentation that has yet to be published.

#### Scenario: Open a later Slide with an unused model in the closure

- **GIVEN** a completed direct Presentation includes a 624 MiB model for another Slide
- **WHEN** the author reopens the stable live address at slide 7, fragment 1, which uses text and an image
- **THEN** slide 7 opens at fragment 1 with its image available, and no bytes of the unused model are read or transferred before the Slide is usable

#### Scenario: Reject changed bytes when a later resource is requested

- **GIVEN** a completed direct build has valid HTML and the resource for a later Slide has been overwritten
- **WHEN** the reader opens a Slide that does not use the affected resource and later requests that resource
- **THEN** the initial Slide is usable and Preview rejects the changed bytes under the published resource address

#### Scenario: Report a missing HTML entrypoint of a completed Presentation

- **GIVEN** a completed direct build still declares an HTML entrypoint whose file was removed
- **WHEN** the author clicks desktop Preview
- **THEN** the action reports that the existing Presentation is unavailable and leaves the published revision and other output files unchanged

#### Scenario: Follow a direct export with a changed image

- **WHEN** an author replaces an image and a direct export completes while live Preview is open on slide 7
- **THEN** Preview follows the new build at slide 7 or the last available slide, and an old image request cannot receive the new bytes under the earlier revision's address
