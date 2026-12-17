# Delta: suite-foundation

The field is the existing authoring field *Slide background* (`slide_background`) of a Slide. A Slide background block is a block of the existing type `Slide.Background`. The decision behind this requirement is ADR-suite-019 of this change.

## ADDED Requirements

### Requirement: Read the Slide background field as a colour only

Plan output SHALL read the value of the Slide background field as a colour. A stored value that is not a colour SHALL remain in the graph, SHALL be ignored, and SHALL be reported with one warning at the Slide. The warning SHALL say that an image or video background is set with a Slide background block. Publishing SHALL NOT look up, read or download a file that such a value names, and SHALL NOT fail because that file is missing.

A colour in the field, the background opacity and a Slide background block SHALL keep their present effect.

#### Scenario: Export a Slide with a stored image address
- **WHEN** a Slide stores the Slide background `../assets/hall.jpg` and the author exports the Presentation
- **THEN** the Slide is shown with the Theme's background, generation reports one warning at the Slide that names the Slide background block as the replacement, and the value remains in the graph

#### Scenario: Keep a coloured Slide
- **WHEN** a Slide stores the Slide background `#e9c46a` with the background opacity 0.9
- **THEN** the Slide is shown with that colour at that opacity and no warning is reported

#### Scenario: Move the image into a block
- **WHEN** the author of the first Slide adds a child block that holds `hall.jpg`, gives it the type Slide background, and exports again without removing the stored address
- **THEN** the Slide shows the photograph as its background, and the warning about the stored address is still reported until the author removes that value

#### Scenario: Name a file that does not exist
- **WHEN** a Slide stores the Slide background `../assets/deleted.png` and no such file exists
- **THEN** the Presentation is generated with the warning at the Slide, and generation does not fail

#### Scenario: Check without generating
- **WHEN** an operator runs `check` for a Publication with three Slides that store an image address in the field
- **THEN** the result lists three warnings, each with the location of its Slide
