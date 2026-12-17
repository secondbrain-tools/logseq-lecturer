# Delta: presentation-contents

The change `refine-content-ribbons` adds the requirement "Retire the chapter overview inputs", whose last sentence keeps "placed Contents blocks with their own image". The requirement below ends that exception; the two texts are reconciled at integration. "The existing retired-input handling" is the handling that requirement uses.

## ADDED Requirements

### Requirement: Retire the image inputs of a placed Contents block

The schema update SHALL retire the fields *Contents block image* (`contents_image`) and *Contents block image position* (`contents_image_position`) of a Contents block, using the existing retired-input handling. Stored values SHALL remain in the graph and SHALL NOT be converted. Plan output SHALL ignore them and SHALL report one warning for each stored value at the Contents block. The warning SHALL say that an image block next to the Contents block, or a Block background, takes the place of the field. A placed Contents block SHALL show no image from these values in either output. Publishing SHALL NOT read or download the file that a stored value names.

A placed Contents block SHALL take part in the layout of its Slide like any content block, so that an image block before, after, above or below it is arranged by the Slide's layout. A placed Contents block SHALL accept a Block background block as its child and SHALL show that image behind its lists.

#### Scenario: Export a Contents block with a stored image
- **WHEN** a placed Contents block stores the image `../assets/map.png` with the position Left, and the author exports the Presentation
- **THEN** the Slide shows the contents list without an image, generation reports two retired-input warnings at the Contents block that name an image block and a Block background as the replacement, and both values remain in the graph

#### Scenario: Put a picture beside the list
- **WHEN** a Slide with the layout Columns has an image block with a portrait as its first child and a Contents block as its second
- **THEN** the portrait is shown in the left column and the contents list in the right column

#### Scenario: Put a picture behind the list
- **WHEN** a Contents block has a child block of the type Block background that holds a photograph of paper, with the opacity 0.3
- **THEN** the photograph lies behind the contents list at that opacity, and the entries of the list are shown in full strength

#### Scenario: Keep a web address in a retired field
- **WHEN** a placed Contents block stores the image `https://example.org/map.png` and the computer has no network connection
- **THEN** the Presentation is generated with the retired-input warning and without an attempt to reach that address
