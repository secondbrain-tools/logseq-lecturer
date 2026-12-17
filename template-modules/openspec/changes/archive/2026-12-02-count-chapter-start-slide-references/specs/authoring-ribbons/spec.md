# Delta for authoring-ribbons

## MODIFIED Requirements

### Requirement: Show Slide references in the outline

Authoring SHALL display each authored Slide's Slide reference, as defined by the suite foundation, as a compact badge such as `S7` in the Slide's inline outline controls. The badge SHALL have the accessible name "Slide reference 7". An established automatic Chapter-start position SHALL appear at its Chapter as a compact Chapter-start slide annotation including its `S<number>`. An unresolved requested or potentially inherited Chapter-start slide SHALL have an unnumbered annotation explaining that the reference could not be established. A confirmed excluded or absent Chapter-start slide SHALL have no annotation. Other content SHALL have no reference badge. When the Publication or any claimed reference position cannot be determined, Authoring SHALL show no guessed number.

Authoring SHALL refresh references after changes to outline order or graph-owned inputs that affect Chapter-start eligibility. The plugin-local setting "Show slide references" SHALL control both the Slide badges and Chapter annotations and SHALL be enabled by default. Display and refresh SHALL preserve native values.

#### Scenario: Find a reported Slide

- **WHEN** Publisher reports an error at Slide S6 "Components" and the author opens that Publication in Logseq
- **THEN** the Slide titled Components shows the badge S6 and its accessible name is "Slide reference 6"

#### Scenario: Reorder Slides

- **WHEN** the author moves Slide S6 before Slide S2 in a Publication whose first six positions are authored Slides
- **THEN** the moved Slide shows S2 and the Slides formerly S2 to S5 show S3 to S6, and the graph contains no new or changed property values

#### Scenario: Hide the badges

- **WHEN** the author turns off "Show slide references" in the extension settings
- **THEN** the authored Slide badges and Chapter-start slide annotations are absent and the native graph field values remain unchanged

#### Scenario: Show and remove a Chapter-start annotation

- **WHEN** a Chapter's Presentation roadmap gains an established position at S6, and the author then sets the Chapter-start mode to Off
- **THEN** a Chapter-start slide annotation with reference S6 appears on the Chapter and disappears after the edit. The following authored Slide updates from S7 to S6 without an additional graph write.

#### Scenario: Explain an unresolved opening

- **WHEN** a Chapter requests an automatic opening but an applicable graph input leaves its presence unresolved
- **THEN** a Chapter-start slide annotation appears without an S-number and its accessible description identifies the unresolved input
