# Delta: authoring-ribbons

## ADDED Requirements

### Requirement: Select the style of a Title Slide

Authoring SHALL expose a single Title Slide style control in the existing presentation appearance workflow for a typed Title Slide and a default style control in Design profile. Both controls SHALL expose Plain, Banner and an unset inheritance state. Changing the style SHALL preserve the Slide type, tags and content. Other Slide types and contextually formatted ordinary content SHALL omit the local control. Displaying an unset value, navigating, or changing the Slide type SHALL preserve existing stored settings until the author explicitly edits the style. Clearing a local style SHALL remove only that override.

#### Scenario: Choose a plain title inside a branded publication
- **WHEN** an author selects Plain on a Title Slide while its Design profile specifies Banner
- **THEN** the native slide style is saved as Plain and the Title Slide type and Design profile values are preserved

#### Scenario: Clear an override
- **WHEN** an author clears the local style on that same Title Slide
- **THEN** the local value is absent and the existing Design profile setting is available for inheritance
