# Delta: authoring-ribbons

The meaning of a Slide variant is owned by the requirement "Render a Slide in a variant that the Template supports" in `neutral-default-theme`.

## ADDED Requirements

### Requirement: Choose the variant of Slides

The ribbon of a Slide SHALL offer one control Variant with the choices Standard and Inverse in the Design tab, beside the background of the Slide. The control SHALL be offered for a Slide of every type, including a Title Slide. The ribbons of a Publication and of a Design profile SHALL offer the same control in their Design tab, as the default of their Slides. The ribbons of a Chapter, a Publication and a Design profile SHALL offer a control Variant with the same choices for the Chapter-start variant, among the settings of the Chapter-start slide, unless the Chapter-start slide is turned off in the same element. Every one of these controls SHALL be marked as applying to the Presentation. No control of either field SHALL be offered for a Group or a Block.

A control without a stored value SHALL show neither choice as stored and SHALL say that the defaults apply, and displaying it SHALL store nothing. Choosing a variant SHALL store only that field and SHALL preserve the element's type, tags, other settings and content. Choosing the stored variant again SHALL remove the stored value.

#### Scenario: Make a Slide inverse
- **WHEN** an author opens the Design tab of a Slide without a stored variant and chooses Inverse
- **THEN** the variant of the Slide is stored as `inverse`, the control shows Inverse with a local-value mark, and the Slide's type, background and content are unchanged

#### Scenario: Return to the default
- **WHEN** an author chooses Inverse again on that Slide
- **THEN** the Slide has no stored variant and the control has no local-value mark

#### Scenario: Open a Title Slide
- **WHEN** an author opens the Design tab of a Title Slide whose style is Banner
- **THEN** the control Variant is offered, and choosing Inverse leaves the style Banner stored

#### Scenario: Make all Slides of a profile inverse
- **WHEN** an author chooses Inverse as Slide variant in the Design tab of a Design profile
- **THEN** the value is stored on the Design profile, and no Publication or Slide that uses the profile gets a stored value

#### Scenario: Open every Chapter dark
- **WHEN** an author chooses Inverse as Chapter-start variant on a Publication
- **THEN** the value is stored on the Publication beside its other Chapter-start settings, and no Chapter gets a stored value

#### Scenario: Open a Block
- **WHEN** an author opens the ribbon of a Block inside a Slide
- **THEN** no control for a variant is offered
