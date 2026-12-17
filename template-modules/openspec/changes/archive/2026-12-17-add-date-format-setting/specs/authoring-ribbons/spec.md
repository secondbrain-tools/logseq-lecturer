# Delta: authoring-ribbons

The meaning of the formats is owned by the requirement "Show the date of a Publication in its date format" in `suite-foundation`.

## ADDED Requirements

### Requirement: Choose the date format

The ribbon of a Publication SHALL offer a control Date format in the Date group of the Publication tab, after the date mode and its value. The ribbon of a Design profile SHALL offer the same field in its Design tab. The control SHALL list the six formats by an example of today's date in each format, and SHALL apply to both outputs. A control without a stored value SHALL show that a default applies, and displaying it SHALL store nothing. Choosing a format SHALL store only that field; resetting the control SHALL remove the stored value.

#### Scenario: Pick a format by its example
- **WHEN** an author opens the Date group of a Publication on 14 December 2026 and opens Date format
- **THEN** the choices read "14.12.2026", "2026-12-14", "14. Dezember 2026", "14 December 2026", "Dezember 2026" and "December 2026", and choosing "14 December 2026" stores `long-en`

#### Scenario: Use a custom date text
- **WHEN** the date mode of a Publication is Custom text
- **THEN** the control Date format is still offered, and its help says that a custom text is shown as typed

#### Scenario: Return to the profile's format
- **WHEN** an author resets Date format on a Publication whose Design profile sets `numeric`
- **THEN** the Publication has no stored value, and the control shows that a default applies
