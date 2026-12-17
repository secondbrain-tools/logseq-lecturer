# Delta: neutral-default-theme

**Theme font** is the existing Design profile field of that name. Theme token is defined in the change `declare-theme-tokens`, whose requirement "Declare and resolve Theme tokens" owns the resolution of tokens. The bundled families are DejaVu Sans and DejaVu Sans Mono.

## ADDED Requirements

### Requirement: Use the font families that a Template or Theme ships

Publishing SHALL let a Template and a Theme declare font families, each with the font files that provide it. A declared file SHALL be part of the artifact's declared resources and SHALL hold exactly one static face in TrueType or OpenType format.

For a requested output a font family SHALL be available when it is a bundled family or when the selected Template or a Theme of the effective chain declares it. When several of them declare the same family, the declaration of the most derived Theme SHALL replace the others, and a Theme's declaration SHALL replace the Template's. A family that is installed on the generating machine and is not shipped SHALL NOT be available.

When the resolved **Theme font** names an available family, the Presentation and the Document SHALL both set their body text in that family, with the weights and styles that its files provide, and SHALL show a character that the family lacks in DejaVu Sans. The files of every family that an output uses SHALL be part of that output, so that it shows the same family on a machine that has none of them installed. Code SHALL keep its present font.

When the resolved **Theme font** names a family that is not available, both outputs SHALL be generated with DejaVu Sans as before, and Publishing SHALL report a notice that names the requested family and lists the available families.

Publishing SHALL fail with a diagnostic before any new generation is committed when a declared file is missing, is not a font file of a supported kind, holds a face of another family than the declared one, or is declared under the name of a bundled family. The diagnostic SHALL name the artifact, the family and the file.

#### Scenario: Use a Theme's family in both outputs
- **WHEN** the Theme `campus` ships a regular and a bold file of the family `Source Serif 4`, declares that family and sets **Theme font** to `Source Serif 4`, and an author generates the Presentation and the PDF of a Publication with a paragraph that contains bold text
- **THEN** the paragraph is set in Source Serif 4 in both outputs, its bold text uses the bold file, and no notice about the font is reported

#### Scenario: Present on a machine without the font
- **WHEN** the generated Presentation of that Publication is copied to a machine on which Source Serif 4 is not installed and is opened there
- **THEN** the paragraph is still set in Source Serif 4, loaded from a file inside the copied folder

#### Scenario: Show a character that the family lacks
- **WHEN** the family of the Theme has no glyph for `→` and a paragraph contains "Outline → Slides"
- **THEN** both outputs show the arrow, taken from DejaVu Sans, and the words in the Theme's family

#### Scenario: Name a family that is not shipped
- **WHEN** a Design profile sets **Theme font** to `Helvetica Neue`, which is installed on the author's machine, and the Publication uses Suite Default with the Theme `default`
- **THEN** both outputs are generated with DejaVu Sans, and a notice names `Helvetica Neue` and lists `DejaVu Sans`, `DejaVu Sans Mono` and `Source Sans Pro` as available

#### Scenario: Reject a file of another family
- **WHEN** the Theme `campus` declares the family `Campus Sans` with a file whose face belongs to the family `Source Serif 4`
- **THEN** generation fails with a diagnostic that names `campus`, `Campus Sans`, the file and `Source Serif 4`, and the previous committed output is still in place

#### Scenario: Replace a family in a derived Theme
- **WHEN** the Base theme `campus` declares `Campus Sans` with two files, and the derived Theme `campus-2027` declares `Campus Sans` with two newer files
- **THEN** a Publication with `campus-2027` uses only the newer files, and a Publication with `campus` uses the original ones

### Requirement: Offer Source Sans Pro and a heading font in Suite Default

Publishing SHALL support the Theme token type `font`. Its value is the name of a font family. A token of this type whose family is not available SHALL be treated as unset, with the notice that the requirement "Use the font families that a Template or Theme ships" defines for an unavailable family.

Suite Default SHALL declare the family `Source Sans Pro` with the four files it ships. Without a **Theme font** its Presentation SHALL keep Source Sans Pro and its Document SHALL keep DejaVu Sans.

Suite Default SHALL declare the Theme token `font-heading` of the type `font` for the Presentation. While it is set, Slide titles, chapter headings, content headings and the title of a Title Slide SHALL use that family, and body text SHALL keep its own. While it is unset, these texts SHALL use the family of body text. The bundled Theme `default` SHALL NOT set the token.

#### Scenario: Print a handout in the font of the Slides
- **WHEN** a Design profile sets **Theme font** to `Source Sans Pro` and the Publication uses Suite Default with the Theme `default`
- **THEN** the body text of the Slides and of the PDF is set in Source Sans Pro, and no notice about the font is reported

#### Scenario: Keep both defaults
- **WHEN** a Publication uses Suite Default with the Theme `default` and no **Theme font**
- **THEN** the Slides are set in Source Sans Pro and the PDF in DejaVu Sans

#### Scenario: Set a heading font for Slides
- **WHEN** the Theme `campus` ships and declares `Source Serif 4` and sets the token `font-heading` to `Source Serif 4`, and a standard Slide has a title and a paragraph
- **THEN** the title is set in Source Serif 4 and the paragraph in Source Sans Pro

#### Scenario: Name a heading font that is not shipped
- **WHEN** a Theme sets `font-heading` to `Georgia` and ships no such family
- **THEN** the Slide title is set in the family of body text, and a notice names `Georgia` and lists the available families
