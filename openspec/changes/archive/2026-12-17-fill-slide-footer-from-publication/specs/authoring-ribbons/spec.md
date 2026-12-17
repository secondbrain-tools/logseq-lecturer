# Delta: authoring-ribbons

The meaning of a footer text and of its placeholders is owned by the requirement "Fill the footer of a Slide from the Publication" in `neutral-default-theme`.

## ADDED Requirements

### Requirement: Edit the footer texts of the Slides

The ribbons of a Publication and of a Design profile SHALL offer three one-line text fields, Left, Center and Right, in a group Footer of the Design tab, and SHALL mark them as applying to the Presentation. The help of each field SHALL list the placeholders and the value `{none}` with their meaning.

Authoring SHALL store a footer text as the author typed it, including its braces, and SHALL NOT replace a placeholder. A field without a value SHALL show that a default applies, and displaying it SHALL store nothing. Clearing a field SHALL remove only that field's value.

#### Scenario: Put the author on the left
- **WHEN** an author types `{author}` into Left in the Design tab of a Publication and leaves the field
- **THEN** the left footer text of the Publication is stored as `{author}`, Center and Right have no stored value, and the ribbon shows `{author}` after the Publication is opened again

#### Scenario: Look up the placeholders
- **WHEN** an author opens the help of the Center field
- **THEN** the help lists `{title}`, `{subtitle}`, `{author}`, `{date}`, `{chapter}`, `{slide}`, `{slides}` and `{none}`, each with what it shows

#### Scenario: Return to the default
- **WHEN** an author clears the Left field of a Publication whose Design profile sets a left text
- **THEN** the Publication has no stored left text, the field shows that a default applies, and the Design profile's value is unchanged

#### Scenario: Set a footer for several Publications
- **WHEN** an author types "Institute of Signal Processing" into Left in the Design tab of a Design profile
- **THEN** the text is stored on the Design profile, and no Publication that uses the profile gets a stored value
