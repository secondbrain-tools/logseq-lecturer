# document-heading-numbering Specification

## Purpose

Provide independent heading numbering during PDF export.

## Requirements

### Requirement: Number headings in document outline order

Publishing SHALL support None, Chapters only and Chapters + sections for PDF headings. A Publication without its own value SHALL take the value of its Design profile; None is the default when neither sets a value. Chapter numbers follow the visible document outline in order. Sections under chapters restart at each chapter. In a publication without chapters, Chapters + sections numbers top-level sections consecutively. In a publication with chapters, numbering applies to chapters and their own sections. Document Contents depth and inclusion control which entries appear. Every PDF contents entry that refers to a numbered heading SHALL display its heading number and preserve its link.

#### Scenario: Preserve section numbering with a chapter-only TOC

- **WHEN** two chapters each have one section, Document heading numbering is Chapters + sections and the main Contents depth is 1
- **THEN** the headings show 1, 1.1, 2 and 2.1 in order while the main PDF contents links to Chapters 1 and 2.

#### Scenario: Export an older publication

- **WHEN** a publication has presentation chapter numbering set to decimal and has no effective document numbering setting
- **THEN** its PDF headings and contents entries retain their authored titles without generated numbers.

#### Scenario: Take the numbering of the Design profile

- **WHEN** a Design profile sets Document heading numbering to Chapters + sections, and its Publication with two chapters of one section each sets no value
- **THEN** the PDF headings show 1, 1.1, 2 and 2.1.

#### Scenario: Keep the Publication's own value

- **WHEN** the same Publication sets Document heading numbering to None
- **THEN** the PDF headings show no numbers.
