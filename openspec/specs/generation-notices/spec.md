# generation-notices Specification

## Purpose

Defines when Publishing reports a Diagnostic for output composition, authored content and rendered artifacts.

## Requirements

### Requirement: Leave out an artifact that does not apply to an output

When Publishing resolves the composition of one output, it SHALL leave out every selected App, Plugin and Runtime that does not apply to that output. An artifact applies to an output when its manifest lists the output and, for the Document, when it is not a presentation runtime. Publishing SHALL report the warning `ARTIFACT_TARGET_INAPPLICABLE`, which names the artifact, only for an artifact that the selection for that one output requested, by replacing the list or by adding the artifact. An artifact that comes from the built-in defaults, a Template, a Preset, an App's defaults, a Design profile or the Publication's shared selection SHALL be left out without a Diagnostic.

#### Scenario: A Document with the default composition

- **GIVEN** a Publication with the outputs Presentation and Document and no composition setting, whose built-in defaults select the Plugins `laserpointer`, `scalemenu` and `rectdraw` and the Runtime `code-server`, which apply to the Presentation only
- **WHEN** the author runs `check --strict` for the Publication
- **THEN** the Document's composition contains none of the four artifacts, the Presentation's composition contains all four, no Diagnostic names any of them, and the command exits 0

#### Scenario: The demonstration App in a Publication with both outputs

- **GIVEN** a Publication with both outputs whose Apps list names `lecturer-demo`, an App that declares the output Presentation only
- **WHEN** the Publication is checked
- **THEN** no Diagnostic names `lecturer-demo`

#### Scenario: A Plugin requested for the Document

- **GIVEN** a request that adds the Plugin `laserpointer` to the selection for the Document only
- **WHEN** the Document's composition is resolved
- **THEN** the Plugin is left out, and the run reports one warning with the code `ARTIFACT_TARGET_INAPPLICABLE` that names `laserpointer`, with a description that says the artifact does not apply to the Document and tells the author to remove it from the selection for the Document

### Requirement: Report the PDF form of a Presentation feature as information

When the Document shows a feature of the Presentation in the form that the PDF supports, Publishing SHALL report the notice with the severity info and a description of its own that says what the PDF shows instead. This applies to: a video (`DOCUMENT_VIDEO_STATIC`), a diagram (`DOCUMENT_DIAGRAM_STATIC`), a reveal effect (`DOCUMENT_ANIMATION_STATIC`), highlighted code lines (`DOCUMENT_CODE_HIGHLIGHTS_STATIC`), a maximum code height (`DOCUMENT_CODE_NATURAL_HEIGHT`), a table view with its own surface (`DOCUMENT_TABLE_PRINT_SURFACE`), a custom border, a shadow or a blend mode of a picture (`DOCUMENT_MEDIA_BORDER_STANDARD`, `DOCUMENT_MEDIA_SHADOW_OMITTED`, `DOCUMENT_MEDIA_BLEND_NORMAL`), a rows layout, its row tracks, a centered stack and a placement other than stretch (`DOCUMENT_ROWS_NATURAL_FLOW`, `DOCUMENT_ROW_TRACKS_NATURAL_FLOW`, `DOCUMENT_CENTERED_STACK_NATURAL_FLOW`, `DOCUMENT_PLACEMENT_NATURAL_FLOW`) and a browser pane (`DOCUMENT_BROWSER_STATIC`). Every other notice of the document renderer and of a capability fallback SHALL keep the severity warning. Publishing SHALL report `DOCUMENT_PAGINATION_SURFACE_LINEARIZED` only for a Document that contains a framed element whose child or note has Page break before, Column break before, Span columns or a Columns value of its own.

#### Scenario: A Publication with a video and a diagram

- **GIVEN** a Publication with both outputs whose only Slide holds a video and an SVG diagram, with no other setting
- **WHEN** the Publication is generated
- **THEN** the run reports no warning for the Document, and it reports the two notices `DOCUMENT_VIDEO_STATIC` and `DOCUMENT_DIAGRAM_STATIC` with the severity info, whose descriptions say that the PDF shows one frame of the video and the diagram as a picture

#### Scenario: A page break outside a frame

- **GIVEN** a Publication with the output Document whose second text in a Slide has Page break before, and no framed element
- **WHEN** the Document is generated
- **THEN** the run reports no warning

#### Scenario: A real fallback stays a warning

- **GIVEN** a Publication whose Group places two children in column tracks and one child has Page break before
- **WHEN** the Document is generated
- **THEN** the run reports `DOCUMENT_LAYOUT_LINEARIZED` with the severity warning

### Requirement: Warn when a Title Slide is missing from the only output

When Plan output leaves a Title Slide out of the Document only because of the Title Slide default of Visibility, and the Publication does not generate a Presentation, Publishing SHALL report the warning `DOCUMENT_TITLE_SLIDE_OMITTED` for that Slide when it has at least one child block. The description SHALL say that the Slide is printed nowhere and SHALL tell the author to set its Visibility or its Slide type. A Title Slide without children, a Title Slide with a Visibility value and a Publication that also generates a Presentation SHALL NOT produce this warning.

#### Scenario: A cheat sheet that starts with a Title Slide

- **GIVEN** a Publication with the output Document only, whose first Slide "Types" has the Slide type Title, no Visibility value and a child with a table
- **WHEN** the author runs `check` for the Publication
- **THEN** the PDF plan does not contain "Types", and the run reports the warning `DOCUMENT_TITLE_SLIDE_OMITTED` located at Slide "Types"

#### Scenario: The same Slide in a Publication with both outputs

- **GIVEN** the same Publication with the outputs Presentation and Document
- **WHEN** it is checked
- **THEN** no Diagnostic names the Slide "Types"
