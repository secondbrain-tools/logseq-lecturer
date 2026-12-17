# Delta: neutral-default-theme

"The number of the Slide" is the position of the Slide in the generated Presentation, which the domain model calls the presentation footer number; it is not the Slide reference. The change `refresh-suite-default-slides` adds the requirement "Scale the footer with the Slide", which owns the size of Suite Default's footer.

## ADDED Requirements

### Requirement: Fill the footer of a Slide from the Publication

Publishing SHALL take three footer texts for a Presentation: left, center and right. Each text SHALL be resolved on its own, in this order: the value of the Publication, the value of its Design profile, the default of the selected Template, and the default of the Lecturer app. The defaults of the Lecturer app SHALL be `{author}` for left, `{date}` for center and `{slide}` for right.

A footer text SHALL be plain text on one line. Before a Slide is rendered, Publishing SHALL replace these placeholders in it:

| Placeholder | Replaced by |
| --- | --- |
| `{title}` | the title of the Publication |
| `{subtitle}` | the subtitle of the Publication |
| `{author}` | the author of the Publication |
| `{date}` | the date of the Publication, as the requirement "Show the date of a Publication in its date format" of `suite-foundation` gives it |
| `{chapter}` | the title of the Chapter that contains the Slide, with its number when Chapters are numbered |
| `{slide}` | the number of the Slide |
| `{slides}` | the number of Slides in the generated Presentation |

A placeholder without a value SHALL be replaced by nothing. A text that consists only of `{none}` SHALL be empty. Any other name in braces SHALL be shown as typed, and Publishing SHALL report one notice for the field that names the field and the unknown placeholder and lists the placeholders above.

A Template SHALL receive the three texts of each Slide and decide where they appear. A Template that draws no footer of its own SHALL get a footer with the three texts in the order left, center, right.

This requirement does not change on which Slides a footer is shown, with one addition: a Slide whose three texts are all empty SHALL show no footer. The footer texts SHALL NOT affect the Document.

#### Scenario: Put the author and the Chapter in the footer
- **WHEN** the Publication "Signals and Systems" has the author "Dr. Ada Brandt" and sets the left text to `{author}` and the center text to `{chapter}`, and a Slide lies in the Chapter "2 Fourier series"
- **THEN** the footer of that Slide shows "Dr. Ada Brandt" on the left and "2 Fourier series" in the center, and the right text is the Template's default

#### Scenario: Share one footer through a Design profile
- **WHEN** a Design profile sets the left text to "Institute of Signal Processing", one Publication with that profile sets no footer text, and a second one sets the left text to `{author}`
- **THEN** the Slides of the first show "Institute of Signal Processing" on the left, the Slides of the second show its author, and both keep the Template's center and right texts

#### Scenario: Leave a slot empty
- **WHEN** a Publication sets the center text to `{none}`
- **THEN** its Slides show nothing in the center, and the left and right texts are shown

#### Scenario: Misspell a placeholder
- **WHEN** a Publication sets the left text to `{autor}`
- **THEN** the Presentation is generated, the footer shows `{autor}`, and one notice names the left footer text and `{autor}` and lists the seven placeholders

#### Scenario: Show a Slide outside a Chapter
- **WHEN** the center text is `{chapter}` and a Slide precedes the first Chapter
- **THEN** that Slide shows nothing in the center

#### Scenario: Count generated Slides
- **WHEN** a Presentation consists of a Title Slide, a generated contents Slide and 22 further Slides, and the right text is `{slide} / {slides}`
- **THEN** the third Slide shows "3 / 24"

#### Scenario: Keep the footer of a Template without its own
- **WHEN** a Publication with the author "Dr. Ada Brandt" and the date `2026-12-14` sets no footer text and uses a Template that draws no footer and sets no default
- **THEN** the fifth Slide shows "Dr. Ada Brandt", "2026-12-14" and "5" from left to right, as before this change

#### Scenario: Hide the footer of one Slide
- **WHEN** a Publication sets all three texts and one Slide has its footer hidden
- **THEN** that Slide shows no footer, and the next Slide shows all three texts

### Requirement: Show three footer texts in Suite Default

Suite Default SHALL set the defaults `{date}` for the left text, `{title}` for the center text and `{slide} / {slides}` for the right text. The footer SHALL show the date in the same form as the Title Slide.

Suite Default SHALL begin the left text at the left edge and end the right text at the right edge of the Slide's content area, and SHALL center the center text in that area. An empty text SHALL leave the positions of the others unchanged. Each text SHALL stay on one line. A text that does not fit SHALL be shortened with an ellipsis and SHALL NOT overlap another text. While a Presentation is shown, the footer SHALL show the texts of the current Slide.

#### Scenario: Open an existing Presentation
- **WHEN** the Publication "Signals and Systems" with the fixed date `2026-12-14` and 24 Slides sets no footer text, and its third Slide is shown
- **THEN** the footer shows "14.12.2026" on the left, "Signals and Systems" in the center and "3 / 24" on the right

#### Scenario: Move to a Slide of another Chapter
- **WHEN** the center text is `{chapter}`, the third Slide is the last of "1 Signals" and the presenter moves to the fourth Slide, the first of "2 Fourier series"
- **THEN** the center of the footer changes from "1 Signals" to "2 Fourier series" and the right text from "3 / 24" to "4 / 24"

#### Scenario: Enter a text that is too long
- **WHEN** the center text has 200 characters
- **THEN** it is shown on one line and ends with an ellipsis, and the left and right texts are shown in full without touching it

#### Scenario: Show only the number
- **WHEN** the left and center texts are `{none}`
- **THEN** the number of the Slide still ends at the right edge of the content area
