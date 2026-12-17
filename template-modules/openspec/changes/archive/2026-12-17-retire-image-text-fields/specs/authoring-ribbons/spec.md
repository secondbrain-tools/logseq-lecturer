# Delta: authoring-ribbons

The notice for stored retired values is defined by the requirement "Disclose retired inputs without offering them for editing" of the change `refine-content-ribbons`. That requirement also covers the two retired fields of a Contents block without further text here.

## MODIFIED Requirements

### Requirement: Explain constrained input and background setup
Authoring SHALL include numeric bounds and integer/decimal guidance from existing field constraints in both field-help tooltips and accessible descriptions. Constrained text inputs SHALL explain their supported input format. Slide background help SHALL state that the field takes a color, provide a color example, explain that an image or video background is a separate ll.Slide.Background block, and identify the existing prohibition on simultaneous providers. The help SHALL NOT describe a path, a file name or an address of an image as a value. This guidance SHALL NOT change native field identities, validators or export meaning.

#### Scenario: Set a fractional opacity
- **WHEN** an author reads Background opacity help
- **THEN** the help identifies the inclusive 0-to-1 range and explains that 0.35 represents 35% opacity.

#### Scenario: Choose slide background media
- **WHEN** an author reads Slide background help before adding an image or video
- **THEN** the help describes assigning ll.Slide.Background to a separate media block, editing media settings there and clearing the direct color before using that provider.

#### Scenario: Look for a way to type an image
- **WHEN** an author reads Slide background help
- **THEN** the help names a color such as `#e9c46a` as the value and mentions no path or address of an image.

## ADDED Requirements

### Requirement: Offer the Slide background as a colour

The ribbon of a Slide SHALL offer the Slide background field as a colour control with the label Background color. When a Slide stores a value in that field that is not a colour, the control SHALL show no value, and the ribbon SHALL list the stored value in the notice for stored retired values, with the field's name. Opening, refreshing or navigating SHALL NOT remove or rewrite that value. Choosing a colour in the control SHALL replace it, as an explicit edit of the field.

#### Scenario: Open a Slide with a stored image address
- **WHEN** an author opens a Slide that stores the Slide background `../assets/hall.jpg`
- **THEN** the control Background color shows no value, the notice states that one retired value is stored and lists Slide background with `../assets/hall.jpg`, and the graph still stores the value after the editor closes

#### Scenario: Choose a colour instead
- **WHEN** the author chooses `#20252b` in the control on that Slide
- **THEN** the field stores `#20252b`, and the notice no longer lists the Slide background

#### Scenario: Search for the Contents block image
- **WHEN** an author opens a Contents block that stores the image `../assets/map.png` and searches for Image
- **THEN** no tab or search result offers Contents block image or its position, and the notice lists the stored value
