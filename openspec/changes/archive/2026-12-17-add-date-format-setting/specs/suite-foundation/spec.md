# Delta: suite-foundation

The date mode is the existing authoring field Date (`date_mode`) of a Publication with the modes Generation, Fixed, Custom text and None.

## ADDED Requirements

### Requirement: Show the date of a Publication in its date format

Publishing SHALL resolve the date format of a Publication in this order: the Publication's value, its Design profile's value, the selected Template's default, and `iso`. Publishing SHALL write a generated or fixed date in the resolved format:

| Format | 14 December 2026 is written as | 3 May 2027 is written as |
| --- | --- | --- |
| `numeric` | `14.12.2026` | `03.05.2027` |
| `iso` | `2026-12-14` | `2027-05-03` |
| `long-de` | `14. Dezember 2026` | `3. Mai 2027` |
| `long-en` | `14 December 2026` | `3 May 2027` |
| `month-year-de` | `Dezember 2026` | `Mai 2027` |
| `month-year-en` | `December 2026` | `May 2027` |

Every place of both outputs that shows the date of the Publication SHALL show this text, and a Template SHALL receive this text as the date. Publishing SHALL also give a Template the date in ISO form under a name of its own. The date mode Custom text SHALL show its text as typed, and the date mode None SHALL show no date, whatever the format.

#### Scenario: Print the same date on Slides and in the PDF
- **WHEN** a Publication with the fixed date `2026-12-14` sets the Date format `long-de` and is generated in both outputs
- **THEN** its Title Slide and its PDF title block both show "14. Dezember 2026"

#### Scenario: Set the format for all lectures
- **WHEN** a Design profile sets the Date format `month-year-en`, one Publication with that profile sets none and a second one sets `numeric`, and both are generated in December 2026 with the date mode Generation
- **THEN** the first shows "December 2026" and the second shows the day of generation, such as "14.12.2026"

#### Scenario: Keep a custom date text
- **WHEN** a Publication with the date mode Custom text and the text "Summer term 2026" sets the Date format `long-en`
- **THEN** both outputs show "Summer term 2026"

#### Scenario: Use a Template without a date default
- **WHEN** a Publication with the fixed date `2026-12-14` sets no Date format, has no Design profile value, and uses a Template that sets no default
- **THEN** both outputs show "2026-12-14", as before this change
