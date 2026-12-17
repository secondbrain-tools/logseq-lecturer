# content-typesetting Specification

## Purpose

Defines how Publishing sets formulas and other text content in Presentation and Document output.

## Requirements

### Requirement: Set a formula at the size of its text
Publishing SHALL size every formula relative to the text size where it stands, in the Presentation and in the Document. One em of the formula's own extent SHALL be one em of the surrounding text. An inline formula SHALL sit on the baseline of its line with its descent below it. No part of a formula SHALL be cut off, and a formula SHALL have no background of its own. A change of the text size, including **Font size** and **Font scale**, SHALL change the size of the formula in the same proportion.

#### Scenario: An inline formula on a Slide
- **GIVEN** a Slide whose text is set at 42 px and holds the inline formula `\mu = 3.5\,n`
- **WHEN** the Presentation is shown
- **THEN** the formula is between 0.7 and 1.1 times as high as the text size, its top is above the baseline of the line and its bottom below it, and its picture has no background.

#### Scenario: The text of a block is made larger
- **GIVEN** two blocks with the same inline formula, one with **Font scale** 2
- **WHEN** the Presentation is shown
- **THEN** the formula of the scaled block is twice as high as the other.

#### Scenario: A formula with a descent
- **WHEN** the formula `x_{i}^{2}` is generated
- **THEN** its picture includes the subscript below the baseline, and the extent recorded for the formula is the extent of that picture.

#### Scenario: A formula in the PDF
- **GIVEN** a Document whose text is set at 10 pt
- **WHEN** the inline formula `\mu = 3.5\,n` is printed
- **THEN** it is between 7 and 11 pt high and stands in the line of its text.

### Requirement: Keep the line distance of numbered code in the PDF
Publishing SHALL print the lines of a code block with **Line numbers** at the same distance as the lines of the same block without line numbers, also when **Break lines** splits the block into groups.

#### Scenario: Numbered code with break lines
- **GIVEN** a code block of seven lines with line numbers and the break lines 3 and 6
- **WHEN** the Document is printed
- **THEN** two consecutive lines of a group are as far apart as two consecutive lines of the same code without line numbers.

### Requirement: Keep the text of a block with its first child in the PDF
Publishing SHALL print the own text of a block that has child blocks, such as the title of a Group, on the page of the first line of its first child. A block whose children carry a page setting is not affected.

#### Scenario: A Group title at the foot of a page
- **GIVEN** a Group whose title would be the last line of a page and whose first child is a picture
- **WHEN** the Document is printed
- **THEN** the title stands on the next page, above the picture.

### Requirement: Apply the text size of a generated list
Publishing SHALL apply **Font size** and **Font scale** of a placed **Contents** or **Bibliography** block to the generated list in the Presentation.

#### Scenario: A smaller list of Chapters
- **GIVEN** a Slide with a placed Contents block with **Font scale** 0.5
- **WHEN** the Presentation is shown
- **THEN** the entries of the list are set at half the size of the entries of the same list without the value.

### Requirement: Colour code on a Slide by its language
Publishing SHALL show a code block with a language in the Presentation with the colours of the syntax highlighting style, without delaying the first Slide. A code block with **Highlights** SHALL show its highlight steps one after another, each step a fragment of the Slide.

#### Scenario: Python code on a Slide
- **GIVEN** a Slide with a Python code block `CODE-01 = 1` … `CODE-06 = 6`
- **WHEN** the Presentation is shown and its highlighter has loaded
- **THEN** the code block carries the highlighter's style, and its numbers are marked as number tokens.

#### Scenario: Code with highlight steps
- **GIVEN** the same block with the Highlights `1-2|3-4|5-6`
- **WHEN** the Presentation is shown
- **THEN** the block is shown once per step with the lines of that step highlighted, the second and third as fragments, and each copy has an identifier of its own.
