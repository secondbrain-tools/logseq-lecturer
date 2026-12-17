# Delta: neutral-default-theme

Theme token is defined in the change `declare-theme-tokens`, whose requirement "Declare and resolve Theme tokens" owns how a token is set, inherited and replaced. The bundled Theme `default` has the background `#ffffff`, the text colour `#20252b` and the accent `#1b5f7a`.

## ADDED Requirements

### Requirement: Render a Slide in a variant that the Template supports

The stable variant IDs SHALL be `standard` and `inverse`. Publishing SHALL resolve the default Slide variant of a Publication in this order: the Publication's Slide variant, its Design profile's Slide variant, the Template's default, and `standard`. Publishing SHALL take the variant of an authored Slide from the Slide's own value and otherwise from the default Slide variant. Publishing SHALL take the variant of a generated Chapter-start Slide from the Chapter-start variant of its Chapter, then of the Publication, then of the Design profile, and otherwise from the default Slide variant. Other generated Slides SHALL take the default Slide variant. A Template SHALL declare the variants it supports; a Template without a declaration SHALL support `standard` only.

Publishing SHALL tell the Template the variant of each Slide. When a Slide asks for a variant that the selected Template does not support, Publishing SHALL render the Slide as `standard` and SHALL report a notice that names the Slide, the variant and the Template; the Presentation SHALL still be generated. When the unsupported variant is a default, the notice SHALL name the Publication once instead of every Slide.

Publishing SHALL also tell the Template for each Slide whether it is dark. A Slide SHALL be dark when the text colour of its variant is lighter than the background colour of its variant, compared by relative luminance.

A variant SHALL NOT change the content, the type, the layout or the visibility of a Slide, and SHALL NOT affect the Document.

#### Scenario: Use a Template without variants
- **WHEN** a Slide titled "Why sampling matters" has the variant Inverse and the Publication uses a Template that declares no variants
- **THEN** the Presentation is generated, the Slide has the colours of the other Slides, and a notice names the Slide, `inverse` and the Template

#### Scenario: Print the handout
- **WHEN** a Publication with one inverse Slide is generated as a PDF
- **THEN** the content of that Slide is printed like the content of the other Slides, with dark text on the page's background

#### Scenario: Make a whole deck inverse with one light Slide
- **WHEN** a Design profile sets the Slide variant Inverse, a Publication with that profile sets none, and one Slide of the Publication sets Standard
- **THEN** every authored Slide, the generated contents Slide and the bibliography Slide are inverse, and the one Slide is standard

#### Scenario: Open every Chapter on a dark Slide
- **WHEN** a Publication sets the Chapter-start variant Inverse and no default Slide variant, and has three Chapters with Chapter-start Slides
- **THEN** the three Chapter-start Slides are inverse and the authored Slides are standard

#### Scenario: Keep one Chapter opener light
- **WHEN** that Publication's second Chapter sets the Chapter-start variant Standard
- **THEN** the Chapter-start Slide of the second Chapter is standard and the other two are inverse

#### Scenario: Follow the deck's default at a Chapter start
- **WHEN** a Publication sets the Slide variant Inverse and no Chapter-start variant
- **THEN** its Chapter-start Slides are inverse

### Requirement: Offer an inverse Slide variant in Suite Default

Suite Default SHALL support the variants `standard` and `inverse`, and SHALL declare three Theme tokens of the type `color` for the Presentation, none with a fixed default:

- `inverse-background`: the background of an inverse Slide. While it is unset, the Theme's text colour SHALL be used.
- `inverse-text`: the text colour of an inverse Slide. While it is unset, the Theme's background colour SHALL be used.
- `inverse-accent`: the accent and the second accent of an inverse Slide. While it is unset, Suite Default SHALL derive it from the Theme's accent so that it differs from the inverse background with a contrast ratio of at least 3 to 1 for the bundled Theme `default`.

The bundled Theme `default` SHALL NOT set these tokens. A Theme therefore has an inverse variant without declaring anything.

On an inverse Slide every colour that Suite Default derives from background, text and accent — muted text, surfaces, borders, the fills of tones, the title rule, list markers and table bands — SHALL be derived from the inverse colours. Body text, titles and links SHALL keep a contrast ratio of at least 4.5 to 1 against the inverse background for the bundled Theme `default`. While an inverse Slide is the current Slide, the area around the Slide and the footer SHALL use the inverse colours as well.

A Slide background that the author sets SHALL lie above the variant's background as it does on a standard Slide, and the text SHALL keep the variant's colours. A code block SHALL keep the surface and the colours it has on a standard Slide.

On a dark Slide, whatever its variant, Suite Default SHALL show a formula light, so that a formula with black glyphs is readable.

#### Scenario: Make one Slide stand out
- **WHEN** a Publication uses Suite Default with the Theme `default`, and the Slide "Why sampling matters" with a title, a paragraph and a list is inverse
- **THEN** the Slide's background is `#20252b`, its title, paragraph and list text are `#ffffff`, its list markers contrast with the background by at least 3 to 1, and the Slides before and after it have a white background and the text colour `#20252b`

#### Scenario: Present the inverse Slide
- **WHEN** the presenter moves from a standard Slide to that inverse Slide in a window wider than the Slide
- **THEN** the area beside the Slide is `#20252b` and the footer's texts are light, and both return to the standard colours on the next Slide

#### Scenario: Give a branded Theme its own inverse colours
- **WHEN** the Theme `campus` sets `inverse-background` to `#00305e` and `inverse-accent` to `#ffd200` and leaves `inverse-text` unset
- **THEN** an inverse Slide has the background `#00305e`, white text and links in `#ffd200`

#### Scenario: Use a Theme that sets nothing
- **WHEN** a Theme sets only the background `#fdf6e3` and the text colour `#002b36`
- **THEN** an inverse Slide has the background `#002b36` and the text colour `#fdf6e3`

#### Scenario: Put light text on a photo
- **WHEN** an inverse Slide has a Slide background block with a dark photograph and the title "Field measurements"
- **THEN** the photograph covers the Slide and the title is white

#### Scenario: Show a callout and a table
- **WHEN** an inverse Slide holds a callout with the tone Warning and a table with banded rows
- **THEN** the text in the callout and in every table row contrasts with its own background by at least 4.5 to 1

#### Scenario: Show a formula
- **WHEN** an inverse Slide with the Theme `default` holds the formula `E = mc^2`
- **THEN** the glyphs of the formula are light on the dark background

#### Scenario: Show a formula in a dark deck
- **WHEN** a Design profile sets the background `#101418` and the text colour `#f2f4f6`, one Slide is standard and one is inverse, and both hold the formula `E = mc^2`
- **THEN** the formula is light on the standard Slide and dark on the inverse Slide

#### Scenario: Show code
- **WHEN** an inverse Slide holds a Python code block
- **THEN** the code block has the same background and text colours as the same block on a standard Slide
