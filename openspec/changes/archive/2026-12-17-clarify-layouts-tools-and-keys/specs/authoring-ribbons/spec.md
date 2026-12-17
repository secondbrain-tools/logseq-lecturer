## ADDED Requirements

### Requirement: Name each layout once

Every layout of direct children SHALL have one name wherever Authoring offers it: in the Layout of a Slide, of a Block or Group, in the document layout and in the layout defaults of a Publication, Chapter or Design profile. The names SHALL be Flow, Stack, Columns, Rows, **Side by side**, **Top and bottom** and **Centered stack**. A pictogram's name, its tooltip and the word for the current value SHALL use the same name. The stored keys SHALL stay unchanged.

#### Scenario: A Block and a Slide name the split layouts alike

- **WHEN** the author opens the Layout of a Slide and the Layout of a Block
- **THEN** both offer **Side by side** and **Top and bottom**, and neither offers Split-x or Split-y.

#### Scenario: The centered stack has no hyphen

- **WHEN** the author rests the pointer on the centered-stack pictogram of a Slide or a Design profile's default layout
- **THEN** its name reads **Centered stack**.

#### Scenario: A stored value keeps its meaning

- **WHEN** a Block stores the layout `split-x`
- **THEN** its Layout shows **Side by side** as the current value, and the export arranges the children as before.

### Requirement: Start the groups of a media tab at the top

The Image, Video and Diagram tabs SHALL place their **Size** group and the groups beside it from the same top edge, as the other tabs do.

#### Scenario: The Image tab starts at the top

- **WHEN** the author opens the Image tab of a picture whose size is set for both outputs alike
- **THEN** the tops of **Size** and **Align** lie within 2 px of each other, and **Caption** stands below Align.
