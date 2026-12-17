# Delta: neutral-default-theme

Theme tokens and their resolution are owned by the requirement "Declare and resolve Theme tokens" (change `declare-theme-tokens`); font families and the token type `font` by "Use the font families that a Template or Theme ships" (change `ship-fonts-with-themes`).

## ADDED Requirements

### Requirement: Set the Document of Suite Default for reading

Suite Default SHALL ship the family `Source Sans 3` with a regular, an italic, a bold and a bold italic face, and SHALL declare three Theme tokens for the Document:

- `document-font`, a font with the default `Source Sans 3`: the family of body text, lists, tables and headings;
- `document-text-size`, a length with the default `11pt`: the size of body text;
- `document-page-margin`, a length with the default `25mm`: the distance between the edges of the page and the text area on all four sides.

When the field **Theme font** of the effective Theme names an available family, the Document SHALL use that family instead of `document-font`. Code SHALL stay in DejaVu Sans Mono, and a character that the family lacks SHALL be set in DejaVu Sans. Bold text SHALL use the bold face. The distances between lines and paragraphs, and before and after headings, SHALL follow the size of their text. Two text columns SHALL stand 8 mm apart. The gap between blocks SHALL stay the one of the field **Theme spacing**.

Paragraphs, including the paragraphs of notes, SHALL be justified. Bullet lists, numbered lists, tables and headings SHALL be left-aligned.

A `document-font` whose family is not available SHALL be treated as unset, with the notice for an unavailable family; the Document then uses DejaVu Sans.

#### Scenario: Print an existing handout
- **WHEN** a Publication without **Theme font** and without tokens uses Suite Default with the bundled Theme `default` and is generated as a PDF
- **THEN** its body text is set in Source Sans 3 at 11 pt, the first line of the first page begins 25 mm from the left edge of the page, and a word in bold is set in the bold face of Source Sans 3

#### Scenario: Keep a Theme's own font
- **WHEN** the effective Theme sets **Theme font** to `DejaVu Sans`
- **THEN** the body text of the PDF is set in DejaVu Sans at 11 pt

#### Scenario: Adjust size and margin in a Theme
- **WHEN** a Theme sets `document-text-size` to `10pt` and `document-page-margin` to `20mm`
- **THEN** the body text is set at 10 pt and begins 20 mm from the left edge of the page

#### Scenario: Align paragraphs and lists
- **WHEN** a Slide holds a paragraph, a bullet list, a table and a note for the PDF, each with text of several lines
- **THEN** every full line of the paragraph and of the note ends at the same right edge, and the lines in the bullet list and in the table cells end where their last word ends

#### Scenario: Print in two columns
- **WHEN** a Publication with Suite Default sets the Document columns to 2
- **THEN** the PDF has two text columns within margins of 25 mm, its body text is set in Source Sans 3 at 11 pt, and a code block inside a column wraps within that column

#### Scenario: Show code
- **WHEN** a Slide of such a Publication holds a code block
- **THEN** the code in the PDF is set in DejaVu Sans Mono

## MODIFIED Requirements

### Requirement: Offer Source Sans Pro and a heading font in Suite Default

Publishing SHALL support the Theme token type `font`. Its value is the name of a font family. A token of this type whose family is not available SHALL be treated as unset, with the notice that the requirement "Use the font families that a Template or Theme ships" defines for an unavailable family.

Suite Default SHALL declare the family `Source Sans Pro` with the four files it ships. Without a **Theme font** its Presentation SHALL keep Source Sans Pro and its Document SHALL use the family that the requirement "Set the Document of Suite Default for reading" defines.

Suite Default SHALL declare the Theme token `font-heading` of the type `font` for the Presentation. While it is set, Slide titles, chapter headings, content headings and the title of a Title Slide SHALL use that family, and body text SHALL keep its own. While it is unset, these texts SHALL use the family of body text. The bundled Theme `default` SHALL NOT set the token.

#### Scenario: Print a handout in the font of the Slides
- **WHEN** a Design profile sets **Theme font** to `Source Sans Pro` and the Publication uses Suite Default with the Theme `default`
- **THEN** the body text of the Slides and of the PDF is set in Source Sans Pro, and no notice about the font is reported

#### Scenario: Keep both defaults
- **WHEN** a Publication uses Suite Default with the Theme `default` and no **Theme font**
- **THEN** the Slides are set in Source Sans Pro and the PDF in Source Sans 3

#### Scenario: Set a heading font for Slides
- **WHEN** the Theme `campus` ships and declares `Source Serif 4` and sets the token `font-heading` to `Source Serif 4`, and a standard Slide has a title and a paragraph
- **THEN** the title is set in Source Serif 4 and the paragraph in Source Sans Pro

#### Scenario: Name a heading font that is not shipped
- **WHEN** a Theme sets `font-heading` to `Georgia` and ships no such family
- **THEN** the Slide title is set in the family of body text, and a notice names `Georgia` and lists the available families
