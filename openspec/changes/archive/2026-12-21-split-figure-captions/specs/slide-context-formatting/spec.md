## ADDED Requirements

### Requirement: Resolve Caption per output
Publishing SHALL resolve presentation_figure_caption or document_figure_caption before figure_caption for the respective output. Only a resolved Caption SHALL cause Figure registration, numbering, reference text and caption rendering in that output. The same rule SHALL apply to images, diagrams and tables. Block visibility and media placement remain independent.

#### Scenario: Number only the printed chart
- **WHEN** a diagram with only the Document Caption "Pairs" precedes a table with the shared Caption "Totals"
- **THEN** both outputs contain both blocks, HTML shows only "Figure 1: Totals" and PDF shows "Figure 1: Pairs" and "Figure 2: Totals".

## MODIFIED Requirements

### Requirement: Treat a link to a native asset block as its media

For a dropped or pasted file, a link SHALL show the media with its label as alternative text if neither output has a Caption. Authoring SHALL then offer the same contextual media controls inside Slides without writing on open. Otherwise Publishing SHALL render the media once and use a block link, preserving explicit labels. Only outputs with a Caption SHALL show its text and use the Figure reference by default.

#### Scenario: Link a picture with only a Document Caption
- **WHEN** a picture with only a Document Caption is followed by an unlabelled link to its asset block
- **THEN** HTML contains one picture and a block link and the PDF contains one picture and a Figure reference.

#### Scenario: A captioned picture dropped into a Slide

- **GIVEN** a Slide that holds a native asset block of a PNG picture with the Caption "The plugin edits the graph."
- **WHEN** the Publication is generated
- **THEN** the Presentation and the Document each show the picture once, and its caption reads "Figure 1: The plugin edits the graph." with no picture inside the caption

#### Scenario: A reference to the captioned picture

- **GIVEN** the same Slide and a text block "See [[asset block]] for the panel." in the next Slide
- **WHEN** the Publication is generated
- **THEN** the text reads "See Figure 1 for the panel." with a link to the figure, and the picture appears only once in the output

#### Scenario: One file on two Slides

- **GIVEN** an uncaptioned native asset block of a picture on the page "Media library", and two Slides that each hold a block `[A grid of squares]([[asset block]])`
- **WHEN** the Publication is generated
- **THEN** each Slide shows the picture with the alternative text "A grid of squares"

#### Scenario: Image controls on a linking block

- **GIVEN** a block `[A grid of squares]([[asset block]])` inside a Slide, where the asset block is an uncaptioned PNG picture
- **WHEN** the author selects the block in Logseq
- **THEN** the block shows its Lecturer controls with the image fields (size, cropping, border and caption), and nothing is written to the graph
