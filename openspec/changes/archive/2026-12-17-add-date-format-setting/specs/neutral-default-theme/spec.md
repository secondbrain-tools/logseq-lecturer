# Delta: neutral-default-theme

The date format and its resolution are owned by the requirement "Show the date of a Publication in its date format" in `suite-foundation`.

## ADDED Requirements

### Requirement: Show the date in numeric form in Suite Default

Suite Default SHALL set the default date format `numeric`, and SHALL show on its Title Slide the date text that Publishing gives it, without changing its form.

#### Scenario: Open an existing Presentation and its PDF
- **WHEN** a Publication with the fixed date `2026-12-14` and no Date format uses Suite Default and is generated in both outputs
- **THEN** the Title Slide shows "14.12.2026", as before this change, and the PDF title block shows "14.12.2026" instead of "2026-12-14"

#### Scenario: Choose another format with Suite Default
- **WHEN** that Publication sets the Date format `long-en`
- **THEN** the Title Slide and the PDF title block show "14 December 2026"
