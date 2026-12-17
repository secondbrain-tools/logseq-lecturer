## ADDED Requirements

### Requirement: Treat a link to a native asset block as its media

A native asset block is the block that Logseq creates for a dropped or pasted file. Publishing and Authoring SHALL treat a reference to a native asset block as that asset's media (image, video or diagram) when the asset block has no Caption, and as a reference to that block's figure when it has one. The text of a link with a label (`[label]([[asset block]])`) is the media's alternative text or the reference's label.

Publishing SHALL generate the Caption of a native asset block as its caption text, in the Presentation and in the Document; the media SHALL appear once, as the figure. A reference to a captioned asset block SHALL show the figure's reference text, as for any other figure.

Authoring SHALL offer the contextual media fields of the asset's kind on a block inside a Slide whose text links a native asset block without a Caption, as it does for the asset block itself. Opening these fields SHALL NOT write to the block or to the asset block.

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
