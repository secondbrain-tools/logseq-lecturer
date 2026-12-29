# Delta for Arrange

## Purpose

Specialize Edit lecture and Plan output so an author can compose arrangements on an existing outline and explicitly group adjacent blocks. The [model assessment](../../domain-model-changes.md) supplies the proposed vocabulary.

## ADDED Requirements

### Requirement: Arrange an existing owner or a selection

Authoring SHALL start Arrange on an explicit request for a Slide, Group, layout-capable Block or a selection of adjacent content siblings within an editable outline. It SHALL show the intended owner and affected branches. A choice on an existing owner SHALL affect its children directly. A selection that covers all content children of a suitable parent SHALL offer that parent as the default. For a subset, Authoring SHALL propose a single new Group. Only explicit confirmation of grouping may change containment. Dismissal SHALL leave graph data unchanged. A save completes only after the native result is verified.

#### Scenario: Arrange a whole Slide

- **WHEN** an author selects the two content branches of a Slide and confirms Columns on the suggested Slide
- **THEN** the Slide owns Columns, its two direct children retain their UUIDs and no wrapper appears.

#### Scenario: Review a partial selection

- **WHEN** an author selects B and C between A and D, previews a Tree and dismisses Arrange
- **THEN** the preview identifies B and C inside one proposed Group and the outline still has four siblings with no new fields or tags.

### Requirement: Verify native grouping and edits

The Authoring application SHALL obtain graph identity, ordered sibling identities, containment, selected subtrees, relevant fields and schema identity through its native boundary. It SHALL reject ambiguous, stale, cross-parent or discontiguous selections, structural Slide or Chapter moves, background providers and notes as selected roots. Before mutation it SHALL recheck the proposed scope and concurrent values. It SHALL serialize writes with existing edits, verify each step and read back the final order, parentage and requested typed values on the same graph.

Grouping SHALL insert one Group at the first selected position and move the selected roots into it in outline order. Existing UUIDs, content, descendants, references, tags, properties and unselected sibling order SHALL survive. On failure it SHALL stop, distinguish confirmed from unverified changes, identify the affected blocks and offer a fresh inspection. It SHALL NOT retry an ambiguous write, delete content or claim rollback.

#### Scenario: Group in outline order

- **WHEN** the author selects C then B from A, B, C, D and confirms grouping
- **THEN** the siblings are A, Group, D, the Group contains B then C, a reference to C still targets C and B retains its nested image.

#### Scenario: A selection becomes stale

- **WHEN** X is inserted between B and C after preview and before confirmation
- **THEN** the edit stops before creating a Group and requests a fresh selection.

#### Scenario: A move cannot be verified

- **WHEN** the Group and the first move are confirmed but a second move times out
- **THEN** the editor identifies the Group and first move as confirmed, names the second block as unverified, issues no further move and asks the author to inspect the outline.

### Requirement: Compose arrangements per output

Publishing SHALL resolve the owner's choice independently for each eligible output. It SHALL treat an explicitly arranged child as one unit, preserve that unit's own arrangement and prevent the outer interpretation from consuming its interior. Existing typed Tables are also units. Inherited defaults alone SHALL NOT establish boundaries. A Slide SHALL retain its title, frame, background and eligibility rules. Its title and an owner's own body SHALL stay outside the arranged children. Authored content roles SHALL come from the chosen interpretation without requiring tags for labels or cells.

The existing direct-child layouts SHALL retain their documented behavior. Selecting or clearing an arrangement SHALL preserve View, Tone, identity, reveal settings and unrelated output values. A graph without new choices SHALL retain its existing output behavior, including tagged and Markdown tables.

#### Scenario: Put two Trees side by side

- **WHEN** the author chooses Tree on two Groups and Columns on their Slide in either order
- **THEN** the presentation has one Slide title and two columns, each with its own connected hierarchy. The right branch stays in the right column when a grandchild is added on the left.

#### Scenario: Use different depths of interpretation by output

- **GIVEN** a Slide with Tree in both outputs and a child with explicit Columns only in the presentation
- **WHEN** both outputs are planned
- **THEN** the presentation tree stops at that child and shows its columns as a unit. The document tree includes the child's descendants as nodes.

#### Scenario: Return to an existing layout

- **WHEN** a Group with Columns, Card and Question uses Tree for the presentation and the author resets that choice
- **THEN** Columns applies again, Card and Question survive, and document settings are unchanged.

### Requirement: Limit structural interpretation without truncating content

A collection SHALL arrange its direct children as items. Tree SHALL show parent-child relationships in source order using all eligible levels by default or a positive whole number of levels chosen by the author. At the limit, Publishing SHALL present deeper eligible content under its parent in reading order. An earlier arrangement boundary takes precedence. Output SHALL retain an accessible reading order independent of the connectors. Tree on a Slide SHALL use the Slide's children as roots without duplicating the Slide title.

#### Scenario: Stop at the second level

- **WHEN** Tree with two levels renders Systems → Storage → Indexes → B-trees under the owner
- **THEN** Systems and Storage are connected nodes. Indexes and its nested B-trees remain readable inside Storage. Increasing the limit to three makes Indexes a node without changing a source block.

### Requirement: Map a matrix by position

In positional mode, the first authored branch SHALL supply the corner label and ordered column headings from its children. The remaining branch titles SHALL supply row headings. Each direct child of a data branch SHALL occupy its authored column, including its body and entire eligible subtree in that cell. An absent trailing cell or a hidden cell SHALL leave a hole without shifting subsequent values. A hidden row or column heading SHALL suppress its axis entry and associated cells in that output. Publishing SHALL NOT promote a data row to replace a hidden header. Unmatched extra cells or unusable header structure SHALL trigger the arrangement fallback. Authors SHALL be able to wrap adjacent content as one cell using the verified grouping operation.

#### Scenario: Repair a row before or after choosing Table

- **GIVEN** Runtime, Typing and Memory management are the three headings and the Rust branch has five direct children
- **WHEN** the author previews positional mapping, selects the last three siblings in that row and confirms Group as one cell
- **THEN** the row has three content positions, the final position contains the three original blocks in order and the enclosing Table can be selected or restored. The Rust branch needs no new tag.

#### Scenario: Two rich cells with different shapes

- **GIVEN** the first branch Language names Runtime, Typing and Memory management
- **WHEN** the author groups Ownership, Borrowing and Lifetimes as the third Rust cell and keeps Garbage collection with three children as the third Java cell
- **THEN** the Rust cell shows three peer bullets with no extra heading. The Java cell shows Garbage collection followed by its three children. Both rows end in the same column.

#### Scenario: A hidden middle value retains its position

- **WHEN** the document hides Static in the sequence Native, Static, Ownership
- **THEN** the document shows an empty Typing cell and Ownership under Memory management. The presentation still shows Static.

### Requirement: Map a matrix by named categories

In named mode, branch titles SHALL label rows. Direct child category titles SHALL establish columns in first appearance order across eligible branches in outline order. Match plain titles after trimming surrounding whitespace, preserving case. Category descendants SHALL form the cell content. A category heading SHALL appear once on its axis. Reordering categories SHALL preserve their associations. Missing categories SHALL yield empty cells. Blank, ambiguous or duplicate keys within a row SHALL never silently combine data. An author SHALL be able to select named or positional mapping explicitly even when both fit.

#### Scenario: Compare independent outlines

- **GIVEN** Python has Runtime and Typing, Rust has Typing with Static followed by Runtime with Native, and Java has only Runtime
- **WHEN** the author selects named mapping
- **THEN** the columns are Runtime and Typing, Rust's Static is under Typing and Java has a blank Typing cell.

#### Scenario: Detect repeated keys

- **WHEN** Rust has both “Runtime” and “ Runtime ” as categories
- **THEN** Arrange identifies both colliding branches and does not offer a valid named result until resolved. A previously saved named arrangement uses the fallback.

### Requirement: Present either matrix orientation

Publishing SHALL use the same cell associations for Table and Swimlanes. Transpose SHALL exchange row and column headings with their associated cell coordinates for the chosen output without editing the graph order. Table SHALL distinguish row and column headers from data in both outputs and associate them with cells in HTML. Swimlanes SHALL show one labeled horizontal lane per row aligned under the column headings. They SHALL imply no causal arrows. A projected matrix SHALL preserve nested content, bullet levels and independently arranged units in the cells.

#### Scenario: One outline supports two readings

- **GIVEN** Planning and Release each have Developer and Owner categories, and Release → Owner contains Approve
- **WHEN** the presentation uses transposed Swimlanes and the document uses an untransposed Table
- **THEN** Approve appears once in the Owner lane under Release and once in the document's Release row under Owner. The outline still starts with Planning.

### Requirement: Report an unusable arrangement without losing content

When an otherwise valid stored arrangement can no longer be interpreted, Publishing SHALL emit a source-located warning for the affected owner and output and render its eligible children in outline order with independent inner arrangements intact. This includes unavailable required axes, excess positional cells and any mapping that would have to split an existing arrangement to obtain labels or coordinates. It SHALL preserve the stored preference, references, notes and target exclusions. Recovery SHALL happen on the next valid plan. Existing errors in the native contract or source SHALL retain their normal severity. Structural compatibility SHALL NOT be presented as a guarantee of visual fit.

#### Scenario: A new cell has no heading

- **WHEN** a fourth cell is added to a three-column data row
- **THEN** the affected output warns at the owner and shows all four values in the outline. Adding the missing fourth heading restores the matrix on the next plan.

#### Scenario: Preserve an inner arrangement

- **WHEN** a row whose children a named matrix would need as categories becomes an independent Tree for the presentation
- **THEN** the presentation falls back to the outline with that Tree intact. The unchanged document matrix still renders.
