# document-text-columns Specification

## Purpose

Defines how Publishing flows content through and across text columns in PDF Documents.

## Requirements

### Requirement: Print an element across the text columns where it stands

In a part of a PDF that has two text columns, Publishing SHALL print each of the following elements across the full width of the page body, at its place in the reading order: an element with **Span columns**, a figure with **Across document columns**, and an element whose own **Columns** value is 1. The text columns SHALL end above the element and SHALL continue below it. The element SHALL NOT start a new page by itself: it and the text after it follow on the same page as long as they fit. The content of such an element is set in one text column.

In a part of a PDF that has one text column, Publishing SHALL print an element whose own **Columns** value is 2 in two text columns at its place; the text after it continues at full width.

An element with **Page break before** SHALL start a new page, and an element with **Column break before** SHALL start a new column, also in a PDF that contains an element across the text columns. Publishing SHALL NOT report a warning for an element that it prints as this requirement says.

An element inside a table cell stays inside its cell. A layout with tracks, a list with bullets or a framed element that contains such an element, a page break or a column break SHALL be printed as plain flow, with a notice that names it; the inner element then takes part in the flow of the page as this requirement says.

#### Scenario: A wide element between two texts

- **GIVEN** a PDF with two text columns that contains, in this order, the text "ABOVE", an element "WIDE" with Span columns and the text "BELOW"
- **WHEN** the PDF is generated
- **THEN** it has one page; "WIDE" stands below "ABOVE" and above "BELOW"; "WIDE" is as wide as the page body, so a text of several lines in it runs past the middle of the page; "BELOW" starts in the left column; and generation reports no warning

#### Scenario: A Slide with children across the columns

- **GIVEN** a PDF with two text columns whose second Slide has Span columns and places three children in column tracks
- **WHEN** the PDF is generated
- **THEN** the second Slide starts on the page on which the first Slide ends, and its three children stand side by side across the page body

#### Scenario: An element with one column in a two-column PDF

- **GIVEN** a PDF with two text columns that contains a text, a Group with the Columns value 1 and another text
- **WHEN** the PDF is generated
- **THEN** the Group runs across the page body between the two texts on the same page

#### Scenario: Two columns inside a one-column PDF

- **GIVEN** a PDF with one text column that contains the text "FIRST", a Group with the Columns value 2 that holds a long text, and the text "LAST"
- **WHEN** the PDF is generated
- **THEN** the Group's text stands in two columns below "FIRST", and "LAST" follows below the Group at full width on the same page

#### Scenario: A page break in a PDF with a wide element

- **GIVEN** a PDF with two text columns that contains a text, an element with Span columns, and a text "NEXT" with Page break before
- **WHEN** the PDF is generated
- **THEN** "NEXT" is the first text of the second page and stands in the left column

#### Scenario: The same PDF without a wide element

- **GIVEN** a PDF with two text columns in which no element has Span columns or a Columns value of its own
- **WHEN** the PDF is generated before and after this change
- **THEN** the generated Typst source is the same

### Requirement: Divide the text above an element across the columns

Publishing SHALL divide the two-column text that stands directly above an element across the text columns between both columns, so that the left and the right column end at about the same height, when that text fits on the rest of its page and contains no column break. A text that does not fit on the rest of its page SHALL fill the columns in order and continue on the following pages; the element follows below the end of that text on its last page.

Publishing MAY, in a PDF with several elements across the text columns, leave a text undivided that would fit, or start a divided text on the next page, because it decides from an earlier layout of the pages and corrects that decision a limited number of times. In every case the content SHALL keep its order, a text and an element SHALL NOT overlap, no text SHALL run over the foot of the page body, and the layout SHALL settle without a warning of the typesetting engine.

A picture with the media size Text width keeps its maximum height as a share of the page's body height in every text column.

#### Scenario: A short text above a wide element

- **GIVEN** a PDF with two text columns that contains a text of about thirty lines of one column and then an element with Span columns
- **WHEN** the PDF is generated
- **THEN** the text stands in both columns above the element, and the lower ends of the two columns differ by no more than three lines

#### Scenario: A long text above a wide element

- **GIVEN** a PDF with two text columns that contains a text that fills more than one page and then an element "WIDE" with Span columns
- **WHEN** the PDF is generated
- **THEN** the text starts on the first page in both columns, "WIDE" stands on the page on which the text ends, below the last line of the text, and no page is empty

#### Scenario: A picture above a wide element

- **GIVEN** a PDF with two text columns that contains a tall picture with the media size Text width and then an element with Span columns
- **WHEN** the PDF is generated
- **THEN** the picture is as high as half of the page's body height, as in a PDF without a wide element

#### Scenario: Many wide elements in a long PDF

- **GIVEN** a PDF with two text columns that contains forty texts of about sixty lines of one column, each followed by an element with Span columns
- **WHEN** the PDF is generated
- **THEN** the typesetting engine reports no warning; every text stands above its element and below the element before it; and no line of a text starts below the page body

#### Scenario: A list with bullets that contains a page break

- **GIVEN** a Slide with outline bullets whose third child has Page break before
- **WHEN** the PDF is generated
- **THEN** the PDF is generated; the third child is the first text of the second page; the children are printed without bullets; and generation reports one notice for the Slide

#### Scenario: A figure that contains a page break

- **GIVEN** a Slide with a caption whose second child has Page break before
- **WHEN** the PDF is generated
- **THEN** the PDF is generated; the second child and the caption are on the second page
