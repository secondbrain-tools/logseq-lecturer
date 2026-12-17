## ADDED Requirements

### Requirement: Decorate a long page without reading its text
The tag styles SHALL read, for each block with a Lecturer tag, only its UUID, its tags and its Lecturer fields, and not its title, content or other attributes. The values read this way SHALL equal the values of a read of every attribute. On a Publication page with 700 blocks with Lecturer tags, every block in the window SHALL show its Lecturer controls within 20 seconds after Logseq loads the page and within 10 seconds after the page is opened again.

#### Scenario: Refresh the styles
- **WHEN** the tag styles refresh in a graph with Lecturer tags
- **THEN** they ask Logseq for the attributes `block/uuid`, `block/tags` and the Lecturer fields of the tagged blocks, and for no other attribute.

#### Scenario: Compare the narrow read with a full read
- **GIVEN** a long Publication page in Logseq 2.0.2 with Slides that have a layout and Blocks that have a Visibility
- **WHEN** the tagged blocks are read once with only these attributes and once with every attribute
- **THEN** both reads return the same blocks with the same tags and the same value of every Lecturer field, and the narrow read is smaller.

#### Scenario: Open a long page
- **GIVEN** a Publication page with 50 Slides of 13 Blocks each in Logseq 2.0.2, outline mode Automatic
- **WHEN** Logseq loads the page, and when the author opens another page and then this page again
- **THEN** every block in the window shows its Lecturer controls within 20 seconds after the load and within 10 seconds after opening the page again.
