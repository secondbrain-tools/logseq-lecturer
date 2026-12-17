## ADDED Requirements

### Requirement: Publish direct output

Publishing SHALL select direct mode for desktop, CLI and automatic exports when Keep generation history is absent or false. An export in direct mode SHALL stage and validate all requested enabled output closures before installing them under the assigned Current build path. On success it SHALL make the completed build current without creating a retained Generation. When the setting is true, Publishing SHALL use Publish generation. A configuration change alone SHALL preserve the current files, the live publication and previously retained Generations.

Publish direct output starts when Publisher accepts an export request in direct mode. Publisher SHALL preserve the preceding completed build when rendering or compilation fails and SHALL prevent cancelled or superseded jobs from publishing. Installation SHALL preserve unrelated files, keep verified matching files in place and clean up obsolete owned files only after replacement installation succeeds. A direct PDF replacement SHALL be installed as one complete file. Enabled unrequested targets with verified available files SHALL be retained with honest freshness. Disabled targets SHALL be withdrawn from the completed build. If publication is interrupted after installation begins, Publisher SHALL keep the pending journal, recover the last completed state before further installation or Preview delivery, and report a recoverable failure if it cannot complete recovery.

An unchanged direct export SHALL keep the same published revision when the destination is complete. If an owned requested output is missing or damaged, Publisher SHALL verify reusable files or render the affected requested target again and restore the build. If a required retained unrequested output cannot be verified or recovered from a known complete source, Publisher SHALL report the affected target and keep that failed attempt from becoming current. The direct CLI report SHALL expose the completed build paths and identify the direct output mode without presenting a Generation ID. Versioned exports SHALL retain the existing Generation report and paths.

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

#### Scenario: Follow a direct export with a changed image

- **WHEN** an author replaces an image and a direct export completes while live Preview is open on slide 7
- **THEN** Preview follows the new build at slide 7 or the last available slide, and an old image request cannot receive the new bytes under the earlier revision's address

## MODIFIED Requirements

### Requirement: Publish generation

When Keep generation history is enabled, Publishing SHALL commit complete requested outputs atomically and retain the previous generation if the job fails before commit. Publish generation starts when Publisher accepts an export request. Before reporting successful completion, Publisher SHALL expose the available file closures of the committed generation as a current build at a stable path scoped to the configured destination and graph/publication identity. Publisher SHALL leave matching files in place and install only missing or changed files. It SHALL remove obsolete owned files, including withdrawn target files, after generation commits and required replacements have been installed. The completed build SHALL include complete retained closures for enabled unrequested targets when available.

Publishing SHALL preserve unrelated files and other publications. A failure before generation commit SHALL preserve the previous current build. A destination failure after generation commit SHALL be reported as incomplete. A successful retry, including a request with no changes to render, SHALL reconcile the build with the committed generation before reporting success. Superseded work SHALL NOT replace a newer build.

Publisher SHALL allocate the Current build and Generation locations under the configured output layout. When an earlier Current build exists at a different location, successful installation SHALL report the new path and preserve the earlier files. An unchanged Generate SHALL keep the committed Generation identity and reconcile the Current build under its assigned location.

When a PDF is available, Publisher SHALL name it from the publication title in the current build and report the installed filename. Publisher SHALL apply filesystem and configured title limits and preserve the other generated files. A title change SHALL update the PDF filename within the assigned build directory. Removing the former owned filename follows the normal post-installation cleanup.

#### Scenario: Generate a PDF after renaming a page
- **WHEN** the page Intro to Graphs is renamed Advanced Graph Theory and a successful export has a PDF available
- **THEN** the same build directory contains `document/Advanced Graph Theory.pdf` and the export reports that path
- **AND** the previous generated `document/Intro to Graphs.pdf` is absent after successful completion

#### Scenario: Generate two publications with the same title
- **WHEN** two publications named Intro to Graphs in the Course Notes graph successfully generate for the first time
- **THEN** the first build appears under `builds/course-notes/intro-to-graphs/` and the second appears under `builds/course-notes/intro-to-graphs_2/`
- **AND** renaming the first publication and generating again updates its original build path

#### Scenario: Generate a readable build for a publication with earlier ID-based output
- **WHEN** Generate finds an existing ID-based build and successfully publishes its outputs, including when the requested generation has no changes to render
- **THEN** Publisher reports the readable location, where the current generated HTML and PDF can be opened
- **AND** the old HTML and PDF remain at their original ID-based paths with their previous contents

#### Scenario: One requested target fails
- **WHEN** a combined HTML/PDF export fails during either target
- **THEN** the existing current pointer and committed files remain unchanged
- **AND** the previous HTML and PDF still open at their current build paths

#### Scenario: Rebuild the same publication
- **WHEN** a successful Generate changes a PDF and removes an image from its last available target closure
- **THEN** the PDF at the same current build path contains the updated content and that image is absent from the current build
- **AND** a neighboring publication's PDF and a user file outside the owned build retain their bytes

#### Scenario: Reuse matching template files and assets
- **WHEN** a content-only edit changes a presentation's HTML and its shared template stylesheet and image have the same bytes as in the previous build
- **THEN** the HTML at the existing path shows the edit and the stylesheet and image keep their existing file identities and modification times

#### Scenario: Publish a retained target and withdraw another
- **WHEN** a presentation-only rebuild succeeds for a publication with an enabled, previously generated document, and the user subsequently disables the document and successfully generates again
- **THEN** the first build still contains the previous PDF with all its declared dependencies
- **AND** the later build contains the presentation without the withdrawn PDF

#### Scenario: A pre-existing file occupies the destination
- **WHEN** the reserved publication build path contains a user-owned directory
- **THEN** Publish generation reports a destination conflict and preserves the user directory and its contents

#### Scenario: Retry after interruption during the build update
- **WHEN** Publisher stops after replacing one of two changed files and before installing the second
- **THEN** obsolete files eligible for post-installation cleanup are still present
- **AND** a changed-only retry installs the missing replacement and removes the obsolete files before reporting success, without replacing the file already installed
