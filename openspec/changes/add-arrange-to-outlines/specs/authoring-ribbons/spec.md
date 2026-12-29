# Delta for Authoring ribbons

## ADDED Requirements

### Requirement: Offer Arrange with the existing layout controls

Authoring SHALL provide one keyboard-accessible Arrange operation beside the existing Layout gallery in the Slide tab or the Layout tab of a suitable Group or Block. Outline, inspector and search SHALL reach the same operation. The selection command SHALL use that operation with its proposed scope. It SHALL preserve the existing gallery names, linked Layout controls and the single editor for tagged Tables. Arrange SHALL NOT add general fields to contextual formatting, change Tone or introduce another View picker.

Arrange SHALL show a read-only structural preview for the selected target, identifying the proposed owner, group boundaries, inferred headings, cell contents and nested arrangements where applicable. It SHALL distinguish suggested, available and incompatible choices, explain incompatibility, and expose relevant structure options only. It SHALL show both output effects before confirmation, including whether a Group would change the shared outline. A changed draft SHALL remain local until confirmed.

#### Scenario: Inspect a matrix before writing

- **WHEN** an author opens Arrange by keyboard on a Slide with two language branches whose categories are in different orders
- **THEN** the preview shows the named correspondence, offers positional mapping for inspection and lets the author transpose the draft. Escape restores focus and writes nothing.

#### Scenario: Avoid changing a design choice

- **WHEN** an author searches for Arrange on a Group with Warning and chooses Tree for the presentation only
- **THEN** the operation opens in Layout, offers a level limit without matrix options and leaves Warning in Design. The document keeps its existing arrangement.

### Requirement: Identify structural Groups in the editor

Authoring SHALL allow an optional editor-only name on a Group. For a Group without published content of its own, it SHALL show the name if present, otherwise an unambiguous positional cell heading when available, otherwise a concise arrangement or Group label. The hint SHALL be distinguishable from authored text and available to assistive technology. It SHALL follow current structure without storing generated text. Neither names nor hints SHALL become published content, matrix keys, reference labels or headings. Existing authored text SHALL stay visible and intact.

#### Scenario: Follow a renamed heading

- **WHEN** the column heading for an untitled grouped cell changes from Memory to Memory management
- **THEN** its editor hint follows the new heading, its stored body remains empty and no additional heading appears inside the published cell.

#### Scenario: Keep a working name private to the editor

- **WHEN** the author names a Rows Group Supporting arguments in the editor and exports both outputs
- **THEN** the outline identifies the Group as Supporting arguments and both outputs contain its arguments without that name.
