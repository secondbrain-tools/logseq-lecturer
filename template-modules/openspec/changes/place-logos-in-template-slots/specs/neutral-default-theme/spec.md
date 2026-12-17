# Delta: neutral-default-theme

Theme token is defined in the change `declare-theme-tokens`; its requirement "Declare and resolve Theme tokens" owns how a token is declared, set, inherited and checked. "Dark Slide" is defined in the change `add-inverse-slide-variant`. "The Theme's logo resource" is the existing Theme resource `presentation-logo` or `document-logo`.

## ADDED Requirements

### Requirement: Fill a Template's image tokens from files of the Theme

Publishing SHALL support the Theme token type `image`. A Theme SHALL set an image token to one of its declared files, which SHALL be an SVG, PNG or JPEG image. A Template SHALL NOT give an image token a default. A text in **Theme extensions** SHALL NOT be a valid value of an image token and SHALL be rejected as a value of the wrong type.

Publishing SHALL capture the file of each resolved image token with the generation and SHALL give the Template its location in the output. The file of a derived Theme SHALL replace the file that its Base theme sets for the same token.

Publishing SHALL fail with a diagnostic before any new generation is committed when the file of an image token is not among the Theme's declared files, is missing, or is not an image of a supported kind. The diagnostic SHALL name the Theme, the token and the file.

#### Scenario: Replace a logo in a derived Theme
- **WHEN** the Base theme `campus` sets the token `logo-corner` to `logos/mark.svg` and the derived Theme `campus-anniversary` sets it to `logos/mark-50.svg`
- **THEN** a Presentation with `campus-anniversary` shows `mark-50.svg` and shows `mark.svg` nowhere, and a Presentation with `campus` shows `mark.svg`

#### Scenario: Name a file that the Theme does not ship
- **WHEN** the Theme `campus` sets `logo-corner` to `logos/mark.svg` and does not list that file among its declared files
- **THEN** generation fails with a diagnostic that names `campus`, `logo-corner` and `logos/mark.svg`, and the previous committed output is still in place

#### Scenario: Try to set a logo by text
- **WHEN** a Design profile's **Theme extensions** contain `{"logo-corner": "assets/mark.svg"}`
- **THEN** generation fails with a diagnostic that names `logo-corner` and the field, and no logo is taken from that text

### Requirement: Show a title logo and a corner logo in Suite Default

Suite Default SHALL declare these Theme tokens for the Presentation:

- `logo-title`, an image: the logo of a Title Slide. While it is unset, the Theme's logo resource SHALL be used.
- `logo-title-dark`, an image: the logo of a dark Title Slide. While it is unset, the logo of a Title Slide SHALL be used.
- `logo-corner`, an image: the logo of every other Slide.
- `logo-corner-dark`, an image: the logo of every other dark Slide. While it is unset, `logo-corner` SHALL be used.
- `logo-corner-height`, a length with the default `40px`: the height of the corner logo on the Slide.

A Title Slide SHALL show its logo before the title, in the place and within the size limits that the Theme's logo has today. Every other Slide that shows its decoration SHALL show the corner logo at the top right corner of the Slide's content area, level with the Slide title, in the height of `logo-corner-height` and in the proportions of the image. The Slide title SHALL end before the logo and SHALL NOT overlap it. A Slide with hidden decoration SHALL show no logo. A slot without a logo SHALL take no space. A logo SHALL NOT reduce the height available to the Slide's content, and SHALL NOT be announced as content by assistive technology.

#### Scenario: Keep a Theme that ships a logo today
- **WHEN** a Theme sets the resource `presentation-logo` and no logo token
- **THEN** the Title Slide shows that logo before its title as before, and no other Slide shows a logo

#### Scenario: Show a logo on every Slide
- **WHEN** the Theme `campus` sets `logo-corner` to a mark that is twice as wide as it is high, and a Slide has the title "Sampling theorem"
- **THEN** the mark is 40 px high and 80 px wide on the Slide of 1600 × 900 px, its right edge is the right edge of the content area, and the Title Slide of the same Presentation shows no corner logo

#### Scenario: Write a long Slide title
- **WHEN** that Presentation has a Slide whose title has 120 characters
- **THEN** the title wraps before the mark and no part of it lies under the mark

#### Scenario: Use a light logo on a dark Slide
- **WHEN** the Theme `campus` sets `logo-corner` to `mark.svg` and `logo-corner-dark` to `mark-white.svg`, and a Presentation has a standard Slide followed by an inverse Slide
- **THEN** the standard Slide shows `mark.svg` and the inverse Slide shows `mark-white.svg`

#### Scenario: Hide the decoration of one Slide
- **WHEN** a Slide of that Presentation has its decoration hidden
- **THEN** the Slide shows no logo, and its title may use the full width

#### Scenario: Enlarge the corner logo
- **WHEN** a Theme sets `logo-corner-height` to `56px`
- **THEN** the corner logo is 56 px high on the Slide of 1600 × 900 px

### Requirement: Take a logo from the Design profile

Publishing SHALL read the blocks of the type Logo that are direct children of the Design profile to which a Publication refers. Each such block SHALL hold exactly one image and nothing else. Other children of the Design profile SHALL be ignored. A block of the type Logo anywhere else SHALL be left out of the output and reported with a notice that names the block.

A Logo block SHALL state what it is used for — all slots, the Title Slide or the corner — and for which Slides — all, light or dark. A block without a statement SHALL apply to all. For a slot and a Slide, the matching block SHALL be chosen in this order: a block that names light or dark before one for all Slides; then a block that names the slot before one for all slots; then the first in the order of the outline.

A matching Logo block SHALL replace the Theme's logo for that slot and Slide. Where no block matches, the Theme's logo SHALL be shown as the Template defines. In the Document, the block that matches the Title Slide and a light Slide SHALL replace the Theme's logo in the title block. With a Template that declares no logo token, a matching block SHALL be shown where that Template shows the Theme's logo resource.

The image of a Logo block SHALL be captured with the generation like the media of the Publication, and a change to a Logo block of the referenced Design profile SHALL count as a change of the Publication's sources.

Publishing SHALL fail with a diagnostic that names the block, before any new generation is committed, when a Logo block under the Design profile does not hold exactly one image.

#### Scenario: Give all Publications of a profile a logo
- **WHEN** the Design profile "Lecture design" has one Logo block with the image of the university's mark and no statement, and a Publication with that profile uses Suite Default and the Theme `default`
- **THEN** the Title Slide shows the mark before its title, every other Slide shows it at the top right, and the PDF shows it in its title block

#### Scenario: Show the logo on the Title Slide only
- **WHEN** that Logo block is used for the Title Slide
- **THEN** the Title Slide and the PDF's title block show the mark, and no other Slide shows a logo

#### Scenario: Keep a white logo for dark Slides
- **WHEN** the Design profile has a Logo block with the dark mark and no statement, followed by a Logo block with the white mark for dark Slides
- **THEN** a standard Slide shows the dark mark and an inverse Slide shows the white mark

#### Scenario: Replace the logo of a Theme
- **WHEN** the Theme `campus` sets `logo-corner`, and the Design profile has a Logo block with the department's mark and no statement
- **THEN** every Slide shows the department's mark and none shows the Theme's

#### Scenario: Put two images into one Logo block
- **WHEN** a Logo block under the Design profile holds two images
- **THEN** generation fails with a diagnostic that leads to that block, and the previous committed output is still in place

#### Scenario: Keep notes on the profile page
- **WHEN** the Design profile also has a child block with the text "Used in the winter term"
- **THEN** that block appears in no output and causes no diagnostic

#### Scenario: Replace the image while previewing
- **WHEN** a Presentation is followed in Preview and the author replaces the image in the Logo block
- **THEN** a new generation is produced without a change to the Publication, it shows the new image, and the earlier generation still holds the earlier image

#### Scenario: Leave a Logo block inside a Slide
- **WHEN** a block inside a Slide has the type Logo
- **THEN** the image appears nowhere in the output, and a notice names the block
