# block-type-defaults Specification

## Purpose

Defines which authored blocks inherit default views and tones across Presentation and Document output.

## Requirements

### Requirement: Apply the default block view and tone to text blocks

**Default block view** and **Default block tone** of a Publication, Chapter or Design profile SHALL apply to text blocks only. A block SHALL NOT take them when it lies inside a table, such as the text of a cell or of a row or column label, or when its whole content is one picture, video, diagram, code block or display formula. Such a block SHALL keep its own **View** and **Tone** when they are set, and otherwise the Lecturer defaults Plain and Neutral. **Default table view** SHALL still apply to tables.

#### Scenario: A paragraph takes the default, a cell does not

- **WHEN** a Design profile sets **Default block view** to Callout and **Default block tone** to Info, and its Publication has a paragraph block and a table whose cells hold text
- **THEN** the paragraph is a callout with the tone Info, and each cell text is Plain with the tone Neutral, in the Presentation and in the Document.

#### Scenario: A picture and a code block keep Plain

- **WHEN** the same Publication has a block whose content is one picture and a block whose content is one code block
- **THEN** both are Plain with the tone Neutral.

#### Scenario: A local view still applies

- **WHEN** the code block sets **View** to Card
- **THEN** the code block is a card.

#### Scenario: A text with inline code is a text block

- **WHEN** a block holds a sentence with inline code
- **THEN** it is a callout with the tone Info.
