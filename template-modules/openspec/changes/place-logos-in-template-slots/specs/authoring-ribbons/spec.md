# Delta: authoring-ribbons

The meaning of a Logo block and of its two statements is owned by the requirement "Take a logo from the Design profile" in `neutral-default-theme`.

## ADDED Requirements

### Requirement: Mark an image of a Design profile as a logo

Authoring SHALL offer the block type Logo and SHALL suggest it for a block that is a direct child of a Design profile, and only there. Choosing the type SHALL store only the type and SHALL preserve the block's image. Authoring SHALL NOT offer a field that takes a path, a file name or a reference to an image for a logo.

The editor of a Logo block SHALL offer a tab Logo with two controls whose choices are shown directly: "Use for" with All, Title Slide and Corner, and "Slides" with All, Light and Dark. A control without a stored value SHALL show All as the state that applies, and displaying it SHALL store nothing. Resetting a control SHALL remove its stored value.

#### Scenario: Turn an image into a logo
- **WHEN** an author pastes an image into a new block directly under the Design profile "Lecture design" and opens the block type selector
- **THEN** Logo is among the suggested types, and choosing it stores the type Logo on the block and leaves the image unchanged

#### Scenario: Restrict a logo to the Title Slide
- **WHEN** an author chooses Title Slide in "Use for" on that block
- **THEN** the use is stored as Title Slide, and "Slides" shows All with no stored value

#### Scenario: Add a logo for dark Slides
- **WHEN** an author adds a second Logo block with a white mark and chooses Dark in "Slides"
- **THEN** the second block stores Dark, and the first block is unchanged

#### Scenario: Open the type selector inside a Slide
- **WHEN** an author opens the block type selector of a block inside a Slide
- **THEN** Logo is not among the suggested types
