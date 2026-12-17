# Delta: neutral-default-theme

The term Theme token is defined in `domain-model-changes.md` of this change. **Theme extensions** is the existing Design profile field of that name.

## ADDED Requirements

### Requirement: Declare and resolve Theme tokens

Publishing SHALL let a Template declare Theme tokens. A declaration SHALL give the token's name, its type and the outputs it applies to, and MAY give a default. The token types `color` and `length` SHALL be supported. A compatible Theme SHALL be able to set a declared token by name.

For each requested output Publishing SHALL resolve every token that the selected Template declares for that output from the first of these sources that has a value: **Theme extensions** of the referenced Design profile, the Themes of the effective chain from the selected Theme to its Base theme, and the Template's default. A token for which no source has a value SHALL remain unset. Publishing SHALL make each resolved token available to the Template and to the Theme's resources of that output under the token's name, as data of the declared type.

Publishing SHALL fail with a diagnostic before any new generation is committed when a Theme's value for a declared token or a Template's default does not match the token's type, or when **Theme extensions** gives a value of the wrong type for a declared token. The diagnostic SHALL name the token and the Theme, Template or field that supplied the value. When a Theme of the effective chain sets a token that the selected Template does not declare for any output, Publishing SHALL ignore the value, SHALL complete the generation and SHALL report a warning that names the Theme, the token and the Template. A token that is declared for the other output only SHALL be ignored for the requested output without a diagnostic. A key of **Theme extensions** that is not the name of a declared token SHALL be passed on as data, as before. A Template without declarations and a Theme without tokens SHALL render as before.

#### Scenario: Inherit a token and replace it in a derived Theme
- **WHEN** a Template declares the length token `slide-text-size` with the default `36px`, the Base theme `campus` sets it to `34px`, the derived Theme `campus-seminar` sets nothing and the derived Theme `campus-lecture-hall` sets `40px`
- **THEN** a Presentation with `campus-seminar` resolves the token to `34px`, one with `campus-lecture-hall` to `40px`, and one with a Theme outside that chain to `36px`

#### Scenario: Replace a token for one Design profile
- **WHEN** the Theme `campus` sets `slide-text-size` to `34px`, and the Design profile of one Publication has the **Theme extensions** `{"slide-text-size": "30px"}`
- **THEN** that Publication's Presentation resolves the token to `30px`, and a Publication with the same Theme and no such value resolves it to `34px`

#### Scenario: Report a misspelled token
- **WHEN** the Theme `campus` sets `slide-text-sise: 34px` and is selected with Suite Default
- **THEN** the Presentation is generated with body text of 36 px on the slide canvas, and a warning names `campus`, `slide-text-sise` and `suite-default`

#### Scenario: Reject a value of the wrong type
- **WHEN** the Theme `campus` sets the colour token `accent-secondary` to `34px`
- **THEN** generation fails with a diagnostic that names `campus` and `accent-secondary`, and no new generation is committed

#### Scenario: Keep other extension data
- **WHEN** a Design profile has the **Theme extensions** `{"brand-code": "HE"}` and the selected Template declares no token `brand-code`
- **THEN** generation succeeds, and the theme data of the output contains `brand-code` with the value `HE`

#### Scenario: Export the other output of a shared Theme
- **WHEN** a Theme for both outputs sets a token that the Template declares for the Presentation only, and the author exports the Document
- **THEN** the PDF is produced without a diagnostic about that token

#### Scenario: Use a token in a Document Theme module
- **WHEN** a Template declares the colour token `rule-colour` for the Document, a Theme sets it to `#c8102e`, and the Theme's Document module draws a rule in the colour it receives under that name
- **THEN** the PDF is produced and its rule has the colour `#c8102e`

### Requirement: Offer Slide text size, Slide inset and a second accent as Theme tokens of Suite Default

Suite Default SHALL declare three Theme tokens for the Presentation:

- `slide-text-size`, a length with the default `36px`: the size of body text on the 1600 × 900 slide canvas. The text sizes and distances that Suite Default derives from the body text SHALL follow it.
- `slide-inset`, a length with the default `56px`: the distance between the left and right edge of the Slide and its content. The top and bottom insets SHALL keep their proportion to it, and the footer and the slide number SHALL keep starting at it.
- `accent-secondary`, a colour without a default: the colour of the short rule of a Plain Title Slide, of the highlighted current entry of a contents list, and of the optional heading marker. While the token is unset, these three SHALL use the resolved accent.

The bundled Theme `default` SHALL set `accent-secondary` to `#b5541c` and SHALL set neither of the other two tokens. A Theme that extends `default` SHALL inherit that value unless it sets its own.

#### Scenario: Present with larger text
- **WHEN** a Theme sets `slide-text-size` to `40px` and a standard Slide has a title, a paragraph and a Card
- **THEN** the paragraph's text size on the slide canvas is 40 px, the title's text size is 64 px, and the Card's padding has the same proportion to its text size as without the token

#### Scenario: Present with a wider inset
- **WHEN** a Theme sets `slide-inset` to `84px` and a standard Slide has a title and a date in the footer
- **THEN** the title begins 84 px from the left edge of the slide canvas, the date begins at the same horizontal position, and the top inset of the Slide is 60 px

#### Scenario: Mark with a second accent
- **WHEN** a Theme sets the accent `#245b78` and `accent-secondary` to `#c8102e`, and a Presentation has a Plain Title Slide, a chapter-start slide that highlights the current Chapter, and a standard Slide with a chapter heading and a link
- **THEN** the rule of the Title Slide and the highlighted entry have the colour `#c8102e`, and the chapter heading and the link have the colour `#245b78`

#### Scenario: Present with the bundled Theme
- **WHEN** a Publication uses Suite Default with the bundled Theme `default` and no **Theme extensions**, and has a Plain Title Slide and a standard Slide with a chapter heading and a link
- **THEN** body text is 36 px on the slide canvas, the title begins 56 px from the left edge, the rule of the Title Slide has the colour `#b5541c`, and the chapter heading and the link have the colour `#1b5f7a`

#### Scenario: Fall back to the accent
- **WHEN** a Base theme that does not extend `default` sets the accent `#245b78` and no `accent-secondary`
- **THEN** the rule of a Plain Title Slide and the highlighted entry of a contents list have the colour `#245b78`
