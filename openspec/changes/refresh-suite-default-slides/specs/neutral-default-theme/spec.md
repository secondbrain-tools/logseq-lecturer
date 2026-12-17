# Delta: neutral-default-theme

The requirements below apply to the Presentation output of Suite Default. The Document output is not changed by them.

## ADDED Requirements

### Requirement: Paint the presentation frame in the Slide's background

Suite Default SHALL paint the frame, the area of the presentation window outside the scaled slide canvas, in the resolved background colour of the Theme. A standard Slide without an authored background SHALL therefore show no border of another colour, whatever the proportions of the window are. An authored Slide colour and an authored Slide background SHALL keep covering the frame.

#### Scenario: Use a background that is not white
- **WHEN** a Design profile sets Theme background to `#fdfcf9` and a standard Slide is shown in a window of 1280 × 720 pixels
- **THEN** the frame around the Slide has the colour `#fdfcf9`, the same as the Slide

#### Scenario: Show a Slide in a window of other proportions
- **WHEN** the same Presentation is shown in a window of 1024 × 768 pixels
- **THEN** the bands above and below the Slide have the colour `#fdfcf9`

#### Scenario: Keep an authored Slide colour
- **WHEN** a Slide has the authored Slide colour `#cfe6e1`
- **THEN** the Slide and the frame around it show that colour

### Requirement: Scale the footer with the Slide

Suite Default SHALL size the footer and the slide number in proportion to the displayed Slide, and SHALL place the footer's first entry at the left edge and the slide number at the right edge of the Slide's content area. This requirement does not change on which Slides the footer is shown.

#### Scenario: Present in a small and a large window
- **WHEN** a standard Slide is shown in a window of 1280 × 720 pixels and then in a window of 1920 × 1080 pixels
- **THEN** the height of the footer's text is the same share of the height of the Slide title in both windows

#### Scenario: Align the footer with the content
- **WHEN** a standard Slide with a title, a date in the footer and a slide number is shown
- **THEN** the date begins at the horizontal position at which the title begins, and the slide number ends at the right edge of the content area

### Requirement: Space the content of a Slide relative to its text size

Suite Default SHALL derive the distances that it sets itself from the text size of the Slide or block that they belong to: the inset of the content from the Slide's edge, the padding of a Card and of a Callout, the distance between two paragraphs of one block, and the default gap between the parts of a layout. A **Theme spacing** that a Design profile or a Theme supplies as a length SHALL keep that length.

#### Scenario: Lay out two Cards without any spacing setting
- **WHEN** a Slide with the layout Columns holds two Cards, and neither the Publication nor its Design profile nor its Theme sets a spacing or a gap
- **THEN** the distance between the Cards is at least half the Slide's text size, and each Card's padding is at least half the Slide's text size

#### Scenario: Reduce the text of one Card
- **WHEN** one of two otherwise equal Cards has **Font scale** 0.8
- **THEN** its padding is 0.8 times the padding of the other Card

#### Scenario: Keep an authored spacing
- **WHEN** a Design profile sets Theme spacing to `8pt` and a layout uses the gap Medium
- **THEN** the gap between the parts of the layout is 8 pt on the slide canvas, as before this requirement

### Requirement: Show a clear order of text sizes on a standard Slide

Suite Default SHALL display a Slide title in the capitalization that the author wrote, and as the largest text of a standard Slide, at least one and a half times the size of body text. The chapter heading above the title and a figure caption SHALL be smaller than body text. The title of a Card, a Callout or a Group that has children SHALL be heavier than the text of those children; a block without children SHALL keep the weight of body text.

#### Scenario: Read a Slide title as written
- **WHEN** a Slide has the title "One outline, two outputs" and body text
- **THEN** the title is displayed as "One outline, two outputs", and its text size is at least 1.5 times the size of the body text

#### Scenario: Read a figure caption
- **WHEN** a Slide shows a picture with a caption beside a paragraph
- **THEN** the caption's text size is smaller than the paragraph's

#### Scenario: Tell a Card's title from its content
- **WHEN** a Card "The Lecturer plugin" has three child texts and another Card "First, this block fades in." has no children
- **THEN** "The Lecturer plugin" is displayed heavier than its three children, and "First, this block fades in." is displayed in the weight of body text

### Requirement: Draw semantic surfaces and tone labels consistently

Suite Default SHALL give a Card and a Callout the same corner radius, taken from the resolved Theme radius, and SHALL mark a Callout with its tone colour. Each tone label SHALL show an icon of its own tone before the name of the tone, so that no two of Information, Success, Warning, Danger and Important share an icon. The icon is decoration; the accessible name of the label SHALL remain the name of the tone.

#### Scenario: Tell Warning from Danger
- **WHEN** a Slide shows a Callout with the tone Warning beside a Callout with the tone Danger
- **THEN** the two tone labels show different icons, each in its own tone colour, and their accessible names are "Warning" and "Danger"

#### Scenario: Nest a Callout in a Card
- **WHEN** a Card contains a Callout and no Theme radius is set
- **THEN** both have rounded corners of the same radius

#### Scenario: Set square corners
- **WHEN** a Design profile sets Theme radius to `0`
- **THEN** the Card and the Callout both have square corners

### Requirement: Open a Chapter with its title as the headline

On a generated chapter-start slide Suite Default SHALL display the Chapter's title in the capitalization that the author wrote and as the largest text of the slide, larger than the title of a standard Slide. The entries of a Presentation roadmap and of Chapter contents SHALL be smaller than body text. When the current Chapter is highlighted, its entry SHALL differ from the other entries in colour and in weight, and the other entries SHALL use the muted text colour. Which lists, entries, headings and links the slide has remains defined by `presentation-contents`.

#### Scenario: Open the second of twelve Chapters with a roadmap
- **WHEN** the Chapter "Set up" of a Publication with twelve Chapters starts with a Presentation roadmap that highlights the current Chapter
- **THEN** "Set up" is displayed as written and larger than the title of the following standard Slide, the entry "Set up" is displayed in the accent colour and heavier than the eleven other entries, and those entries use the muted text colour

#### Scenario: Open a Chapter with both lists
- **WHEN** a Chapter starts with the mode Both
- **THEN** the Chapter's title is still the largest text of the slide, and both lists are complete and readable without overlapping it

### Requirement: Order the texts of a Title Slide by importance

In the Title Slide styles Plain and Banner Suite Default SHALL display the title as the largest text, the subtitle smaller and in regular weight, and the date and the author as the smallest texts, each in the capitalization that the author wrote. In the style Banner, with the colours of the bundled Theme `default`, the text on the banner SHALL have a contrast of at least 4.5 : 1 against the banner.

#### Scenario: Read a Banner Title Slide
- **WHEN** a Title Slide in the style Banner has the title "Logseq Lecturer tour", the subtitle "From a Logseq outline to slides and a handout", a date and an author
- **THEN** the subtitle is displayed as written, the title's text size is larger than the subtitle's, and the subtitle's is larger than the date's and the author's

#### Scenario: Read a Plain Title Slide
- **WHEN** a Title Slide in the style Plain has a title, a subtitle, a date and an author
- **THEN** the four texts have the same order of sizes, and the title is displayed in the capitalization that the author wrote
