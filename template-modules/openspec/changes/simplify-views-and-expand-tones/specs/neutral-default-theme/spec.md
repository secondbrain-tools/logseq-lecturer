## MODIFIED Requirements

### Requirement: Draw semantic surfaces and tone labels consistently

Suite Default SHALL give a Card and a Callout the same corner radius, taken from the resolved Theme radius, and SHALL mark a Callout with its tone colour. In Suite Default Slides and Documents each non-neutral Tone SHALL show its block-tones SVG in the resolved Tone colour to the left of the first content line, sized relative to the text, with no visible generated Tone name or separate heading row. Its accessible name SHALL identify the Tone once. Neutral SHALL reserve no marker space. Authored headings, text, children and page controls SHALL survive. Theme colour overrides SHALL preserve icon identity.

#### Scenario: Tell Warning from Danger
- **WHEN** a Slide shows a Callout with the tone Warning beside a Callout with the tone Danger
- **THEN** the two tone labels show different icons, each in its own tone colour, and their accessible names are "Warning" and "Danger"

#### Scenario: Nest a Callout in a Card
- **WHEN** a Card contains a Callout and no Theme radius is set
- **THEN** both have rounded corners of the same radius

#### Scenario: Set square corners
- **WHEN** a Design profile sets Theme radius to `0`
- **THEN** the Card and the Callout both have square corners

#### Scenario: Ask a question without a generated heading
- **WHEN** a Question Card contains “Would you change your bet?” in both outputs
- **THEN** a circled question mark appears beside the sentence in both outputs and the accessible marker reads Question without a visible Question or Information heading.

#### Scenario: Keep a real heading at a page break
- **WHEN** an Exercise contains the authored heading “Exercise 2” and a child forcing a page break in a Document
- **THEN** the pencil accompanies “Exercise 2” once, the child starts on the requested page and no extra Exercise caption appears.

#### Scenario: Keep Neutral free of decoration
- **WHEN** a Neutral Card follows a Solution Card
- **THEN** the key belongs only to Solution and the Neutral text begins at its normal inset.
