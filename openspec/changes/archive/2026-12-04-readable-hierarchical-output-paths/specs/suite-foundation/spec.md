## ADDED Requirements

### Requirement: Allocate readable output locations

Publishing SHALL derive the leaf directory from the Publication title in both the Current build and artifact store. The output layout settings SHALL control whether a graph-name directory is included and how many nearest titled native page or block ancestors are included. Ancestors SHALL be arranged in native outline order, outermost first. The default SHALL include the graph name and have an ancestor depth of zero. Depth zero SHALL skip ancestor directories. The same settings SHALL apply for desktop, CLI and automatic exports. Invalid options SHALL be reported without creating output directories.

Publisher SHALL sanitize each label to a safe directory segment and match candidates by filesystem name equivalence. Publisher SHALL use ownership metadata to distinguish graph, native ancestor and Publication directories. For a new allocation it SHALL check the plain name, then `_2`, `_3` and so on until it finds the same owner or an unoccupied candidate. It SHALL preserve occupied entries belonging to other owners or without a verified owner. Subsequent exports SHALL reuse the assigned directory for the same identity and root. An assigned directory with a conflicting or unverifiable owner SHALL cause a destination or integrity error and SHALL preserve the existing contents. Concurrent exports SHALL produce distinct assignments for different owners and one assignment per owner.

New Generation directories SHALL use sequential names scoped to their Publication. The metadata SHALL keep the existing Generation UUID and map it to the assigned location. Current and retained Generations SHALL be looked up by validated identity across supported layouts. Live and pinned Preview URLs SHALL continue resolving without a scan of unrelated Publications. A Publication with an earlier UUID-based artifact layout SHALL adopt the readable layout on its next committed revision. An unchanged Generate SHALL continue to use its committed Generation. Failed, interrupted or superseded adoption SHALL leave the previous authoritative Generation available. Retained Generations from the earlier layout SHALL remain available under the existing retention rules.

#### Scenario: Publish beside the named parent page and block

- **GIVEN** Command Line Agents is a Publication under page Engineering and block Tools and the settings omit the graph name and use two ancestor levels
- **WHEN** the author generates its first Presentation
- **THEN** the HTML is available at `builds/engineering/tools/command-line-agents/presentation/index.html`
- **AND** the committed artifact appears under `artifacts/engineering/tools/command-line-agents/generations/generation-1/` and Preview opens the same Publication by identity

#### Scenario: Skip two occupied candidates and reuse the assignment

- **GIVEN** `command-line-agents` belongs to a different Publication and `command-line-agents_2` contains an unrelated user file
- **WHEN** a third Publication with the same title generates there twice
- **THEN** the first export claims `command-line-agents_3`, the second uses that assignment, and the two earlier directories keep their contents

#### Scenario: Keep allocation across a Logseq move

- **WHEN** an author moves an already assigned Publication under another page and changes its title
- **THEN** the next export uses the assigned paths in both trees and keeps those paths associated with the same UUIDs

#### Scenario: Follow a readable Generation while retaining pinned history

- **GIVEN** a Publication has a UUID-based committed Generation and an open pinned Preview
- **WHEN** a revised export commits in the readable layout
- **THEN** the live link advances to the new Generation and the pinned link continues to open the earlier retained Generation
- **AND** a failure before publication of the new layout would leave the previous Generation authoritative

## MODIFIED Requirements

### Requirement: Publish generation

Publishing SHALL commit complete requested outputs atomically and retain the previous generation if the job fails before commit. Publish generation starts when Publisher accepts an export request. Before reporting successful completion, Publisher SHALL expose the available file closures of the committed generation as a current build at a stable path scoped to the configured destination and graph/publication identity. Publisher SHALL leave matching files in place and install only missing or changed files. It SHALL remove obsolete owned files, including withdrawn target files, after generation commits and required replacements have been installed. The completed build SHALL include complete retained closures for enabled unrequested targets when available.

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
