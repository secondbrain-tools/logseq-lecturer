# Delta: authoring-ribbons

## ADDED Requirements

### Requirement: Show Slide references in the outline

Authoring SHALL display each Slide's Slide reference, as defined by the suite foundation, as a compact badge such as `S7` in the Slide's inline outline controls. The badge SHALL have the accessible name "Slide reference 7". Authoring SHALL update displayed references after outline changes without writing to the graph and without changing stored values. A plugin-local setting "Show slide references" SHALL control the badge display and SHALL be enabled by default. Content that is not a Slide SHALL show no badge. When the Publication or the Slide's position cannot be determined, Authoring SHALL show no number rather than a guessed one.

#### Scenario: Find a reported Slide

- **WHEN** Publisher reports an error at Slide S6 "Components" and the author opens that Publication in Logseq
- **THEN** the Slide titled Components shows the badge S6 and its accessible name is "Slide reference 6"

#### Scenario: Reorder Slides

- **WHEN** the author moves Slide S6 before Slide S2
- **THEN** the moved Slide shows S2 and the Slides formerly S2 to S5 show S3 to S6, and the graph contains no new or changed property values

#### Scenario: Hide the badges

- **WHEN** the author turns off "Show slide references" in the extension settings
- **THEN** no Slide shows a reference badge and the native graph field values remain unchanged
