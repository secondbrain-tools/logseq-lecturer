## MODIFIED Requirements

### Requirement: Publish generation

Publishing SHALL commit complete requested outputs atomically and retain the previous generation if the job fails before commit. Publish generation starts when Publisher accepts an export request. Before reporting successful completion, Publisher SHALL expose the available file closures of the committed generation as a current build at a stable path scoped to the configured destination and graph/publication identity. Publisher SHALL leave matching files in place and install only missing or changed files. It SHALL remove obsolete owned files, including withdrawn target files, after generation commits and required replacements have been installed. The completed build SHALL include complete retained closures for enabled unrequested targets when available.

Publishing SHALL preserve unrelated files and other publications. A failure before generation commit SHALL preserve the previous current build. A destination failure after generation commit SHALL be reported as incomplete. A successful retry, including a request with no changes to render, SHALL reconcile the build with the committed generation before reporting success. Superseded work SHALL NOT replace a newer build.

When allocating a readable build path, Publisher SHALL derive safe folder names from the graph name and publication title, and disambiguate competing names without adopting an unrelated directory. Publisher SHALL preserve the allocated readable path across label changes. If an earlier export used an ID-based path, Publisher SHALL publish and report subsequent builds at the readable path and SHALL leave the old directory and files intact.

When a PDF is available, Publisher SHALL name it from the publication title in the current build and report the installed filename. Publisher SHALL apply filesystem and configured title limits and preserve the other generated files. A title change SHALL update the PDF filename within the assigned build directory. Removing the former owned filename follows the normal post-installation cleanup.

#### Scenario: Generate a PDF after renaming a page
- **WHEN** the page Intro to Graphs is renamed Advanced Graph Theory and a successful export has a PDF available
- **THEN** the same build directory contains `document/Advanced Graph Theory.pdf` and the export reports that path
- **AND** the previous generated `document/Intro to Graphs.pdf` is absent after successful completion

#### Scenario: Generate two publications with the same title
- **WHEN** two publications named Intro to Graphs in the Course Notes graph successfully generate for the first time
- **THEN** the first build appears under `builds/course-notes/intro-to-graphs/` and the second uses an identity suffix on its publication folder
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
