# Slide context formatting

## Purpose

Specialize the Authoring process Edit lecture with discoverable content-specific options inside Slides. The foundation owns process/model meanings; this capability owns contextual eligibility, field selection, routing and safe save outcomes. Existing native field meanings remain owned by projections indexed in `contracts/README.md`.

## Requirements

### Requirement: Resolve ordinary content eligibility from outline containment
Authoring SHALL make content-specific editing available on an untagged Logseq block with supported own content when a native Lecturer Slide is an actual outline ancestor, without adding a Lecturer Block/content-specific tag. Ordinary containers SHALL be transparent. References SHALL NOT establish containment; traversal SHALL stop at a Lecture boundary. Missing, cyclic, ambiguous or failed ancestry SHALL NOT grant contextual eligibility. Contextual eligibility SHALL NOT imply native-tag membership, Lecturer-only data or authority to hide unrelated native controls.

#### Scenario: Direct and nested code content
- **WHEN** an author selects native or fenced Python code directly under a Slide or through an ordinary untagged container
- **THEN** applicable code options are available without creating a Lecturer Block tag on the content or container.

#### Scenario: A reference does not grant eligibility
- **WHEN** untagged code outside Slides contains a reference to a Slide
- **THEN** the reference does not activate contextual editing and no value or tag is written.

#### Scenario: A nested Lecture limits ancestry
- **WHEN** content belongs to a nested Lecture inside an outer Slide but has no Slide inside its own Lecture
- **THEN** the outer Slide does not grant contextual editing.

#### Scenario: Ancestry is unavailable
- **WHEN** a parent read fails, is ambiguous or reveals a cycle
- **THEN** contextual writes are unavailable and native editing remains accessible.

### Requirement: Limit contextual fields to detected content
Authoring SHALL derive the new menu's field set from supported content on the selected node, using existing applicability/target rules. Code options SHALL cover existing line numbers, highlights/highlight steps, size and document code breaks. Image/video/diagram options SHALL cover their existing applicable media controls, including diagram layer/viewport steps. Images, diagrams and recognized tables SHALL offer existing caption/reference options. General Block layout, appearance/tone, background, spacing, typography, visibility, page/column layout, whole-block reveal effects/order and child-block sequences SHALL NOT appear in this menu, its search, its presets or its summaries. Membership of a property in the native Block schema SHALL NOT by itself determine contextual inclusion. Ordinary text, headings, list items and unsupported content SHALL have no new contextual entry.

#### Scenario: Code options exclude general Block configuration
- **WHEN** an author opens options for untagged code within a Slide
- **THEN** line numbers and highlighted lines are offered, while visibility, margins, tone, reveal effect/index and child sequence controls are absent from both the menu and its field search.

#### Scenario: Content highlight steps remain available
- **WHEN** an author enters `1-3|5-8` as code highlights
- **THEN** the existing code-step setting can be saved without exposing or changing whole-block fragment order or child sequences.

#### Scenario: Diagram steps use diagram settings
- **WHEN** an author selects a supported diagram and enables layer steps
- **THEN** existing applicable viewport/diagram-step controls become available without a general Block animation panel.

#### Scenario: Ordinary descendants do not become tables
- **WHEN** an author selects an ordinary text/list child of a tagged Table inside a Slide
- **THEN** no new contextual formatting or caption entry appears merely because its ancestor is a Table.

### Requirement: Discover applicable formatting without property knowledge
For eligible selected/keyboard-focused content, Authoring SHALL expose a labeled content-specific entry and make relevant unset options discoverable without machine-key search. Initial code options SHALL show line numbers and highlights, with less common size/document options progressively disclosed and output targets identified. Mixed content SHALL use one entry exposing the union of applicable content groups. Inactive unset content SHALL reserve no helper row; contextual headers SHALL NOT inherit Slide/Table labels. Opening, dismissing, detecting or selecting SHALL NOT write graph content, tags, values or defaults. No generic Formatting fallback SHALL be shown for ordinary text or unknown content.

#### Scenario: Read a dense nested outline
- **WHEN** an author reads a Slide/Table outline with ordinary text descendants and one unselected code block
- **THEN** ordinary descendants have no new entry, idle code reserves no helper row, and activating the code exposes only its content options without inherited role labels.

#### Scenario: Discover unset code options by keyboard
- **WHEN** an author focuses eligible code with no local overrides and opens Code formatting by keyboard
- **THEN** line numbers/highlights are visible and closing without saving leaves native data unchanged.

#### Scenario: Mixed image and code
- **WHEN** a selected eligible Logseq block contains both code and an image
- **THEN** one entry exposes their applicable groups and explains that a caption belongs to the whole Logseq block, not a selected contained item.

#### Scenario: Program text is not media evidence
- **WHEN** native code metadata or a code fence contains an example image link
- **THEN** that example does not cause image controls to appear.

### Requirement: Reuse the existing editor for explicitly tagged content
Authoring SHALL retain one existing editor for explicitly Lecturer-tagged content, integrating applicable content options there rather than mounting an additional contextual entry. Its general tag-owned settings SHALL remain available under existing rules. A tagged Table SHALL expose caption/reference options alongside its existing table controls; its ordinary children SHALL NOT inherit those controls or its role.

#### Scenario: A tagged table has one editor
- **WHEN** an author selects `ll.Block.Table` and edits its caption
- **THEN** caption and table settings are reachable in its existing editor with no second Formatting/Table-caption action surface.

#### Scenario: An explicit Block keeps general configuration
- **WHEN** an author opens the existing editor for a Lecturer Block containing code
- **THEN** its existing general settings and relevant code group remain reachable through that editor without adding a second code menu.

### Requirement: Save contextual properties against current host state

A contextual Edit lecture operation SHALL begin on an explicit save or a focus departure eligible under the [guarded ribbon editing requirement](../authoring-ribbons/spec.md#requirement-preserve-guarded-editing-and-accessible-feedback). It SHALL complete only after the requested native typed field is read back from the same graph/node. It SHALL revalidate current containment, detected content, the permitted contextual field set, existing activation conditions, schema identity and concurrent values before writing. Excluded or stale fields SHALL be rejected even if requested through an old control or direct application call. Successful saves SHALL preserve tags, content, unrelated values and other plugins' data. Ambiguous failures SHALL NOT cause automatic retry; failed read-back SHALL report unverified persistence without speculative rollback.

#### Scenario: Save a supported override
- **WHEN** an author explicitly enables line numbers on eligible untagged code
- **THEN** the checkbox reads back on the same node, the node gains no Lecturer tag, and its content summary offers editing when activated.

#### Scenario: A stale broad menu requests a generic field
- **WHEN** an old contextual control requests a margin, visibility or whole-block reveal-index write on an untagged code node
- **THEN** the application rejects it without writing, even though that native property still exists.

#### Scenario: Move out of the Slide before saving
- **WHEN** a block is moved outside its Slide after content options open
- **THEN** the stale editor is removed or its save is rejected with refresh guidance, and its draft is not written.

#### Scenario: Content changes before save
- **WHEN** code is replaced by ordinary text while its code editor remains open
- **THEN** the old code-field save is rejected and previously stored values are preserved.

#### Scenario: Another editor changes a native value node
- **WHEN** another editor changes highlighted lines from 2 to 3, including by changing the content behind an unchanged value-node ID, before a pending save of 4
- **THEN** the save reports a concurrent change and preserves 3.

#### Scenario: Graph or schema changes
- **WHEN** the graph switches or a required property/Slide definition is replaced before save
- **THEN** the stale operation is rejected without writing into the replacement context.

#### Scenario: A host write times out
- **WHEN** a native write returns an ambiguous transport failure
- **THEN** the extension reports uncertainty and offers a fresh read/reopen path without automatically repeating the mutation.

#### Scenario: Leave an edited contextual text field
- **WHEN** an author enters 1,3-5 in Highlighted lines on eligible untagged code and tabs to another control
- **THEN** the native field on that code block reads back as 1,3-5, the block gains no tag and the destination control keeps focus.

### Requirement: Preserve existing values when narrowing the menu
Authoring SHALL summarize only locally stored applicable content options in the new menu, preserving explicit false/missing distinctions and block-wide scope. Removing generic fields from the menu or losing supported content SHALL NOT delete, migrate or reinterpret stored values. Previously authored generic settings and inactive values SHALL remain accessible through native properties or their existing explicit tagged editor; their existence SHALL NOT restore a universal contextual menu. Reset of an eligible content option SHALL retain existing missing-value semantics.

#### Scenario: Existing generic overrides remain stored
- **WHEN** an untagged code block already has a margin and reveal effect as well as code highlights
- **THEN** the new content menu summarizes only its applicable content settings, while the excluded values remain unchanged and inspectable through native properties.

#### Scenario: Code is removed
- **WHEN** code is replaced by ordinary text after formatting values were saved
- **THEN** the new content entry disappears, the data remains intact, and native properties remain available for inspection/removal.

#### Scenario: Explicit false and reset
- **WHEN** an author saves line numbers as No and later clears that eligible local value
- **THEN** No remains an explicit override until cleared, after which the field is missing rather than replaced with a fabricated default.

### Requirement: Preserve export behavior and general captions
Publishing SHALL consume supported native content fields using existing packaged contracts and target resolution, retaining program/language, content steps and visibility/exclusion rules. Captions and references on images, diagrams and tables SHALL use the existing whole-node general Figure semantics in HTML and PDF, without new Table or Listing counters/types. Existing native data, including captions on code, SHALL retain its prior export interpretation even when absent from the new menu. Ordinary untagged presentation branches outside Slides SHALL remain excluded.

#### Scenario: Export untagged code and its steps
- **WHEN** direct/nested eligible Python code is exported with line numbers and highlights `1|2`
- **THEN** HTML preserves its program/language and existing highlight-step behavior without requiring a Lecturer Block tag.

#### Scenario: Caption a table
- **WHEN** an author sets a caption/reference on a tagged Table or supported untagged Markdown table
- **THEN** HTML and PDF retain the table data and render one general Figure caption with its existing reference target; no separately numbered Table/Listing identity is introduced.

#### Scenario: Keep local false over a default
- **WHEN** local code line numbers are false and an applicable output default is true
- **THEN** the local false remains effective.

#### Scenario: Excluded ordinary content remains excluded
- **WHEN** an untagged code sibling outside Slides is exported with the Lecture
- **THEN** the presentation omits that branch while retaining eligible Slide content.

### Requirement: Treat a link to a native asset block as its media

For a dropped or pasted file, a link SHALL show the media with its label as alternative text if neither output has a Caption. Authoring SHALL then offer the same contextual media controls inside Slides without writing on open. Otherwise Publishing SHALL render the media once and use a block link, preserving explicit labels. Only outputs with a Caption SHALL show its text and use the Figure reference by default.

#### Scenario: Link a picture with only a Document Caption
- **WHEN** a picture with only a Document Caption is followed by an unlabelled link to its asset block
- **THEN** HTML contains one picture and a block link and the PDF contains one picture and a Figure reference.

#### Scenario: A captioned picture dropped into a Slide

- **GIVEN** a Slide that holds a native asset block of a PNG picture with the Caption "The plugin edits the graph."
- **WHEN** the Lecture is generated
- **THEN** the Presentation and the Document each show the picture once, and its caption reads "Figure 1: The plugin edits the graph." with no picture inside the caption

#### Scenario: A reference to the captioned picture

- **GIVEN** the same Slide and a text block "See [[asset block]] for the panel." in the next Slide
- **WHEN** the Lecture is generated
- **THEN** the text reads "See Figure 1 for the panel." with a link to the figure, and the picture appears only once in the output

#### Scenario: One file on two Slides

- **GIVEN** an uncaptioned native asset block of a picture on the page "Media library", and two Slides that each hold a block `[A grid of squares]([[asset block]])`
- **WHEN** the Lecture is generated
- **THEN** each Slide shows the picture with the alternative text "A grid of squares"

#### Scenario: Image controls on a linking block

- **GIVEN** a block `[A grid of squares]([[asset block]])` inside a Slide, where the asset block is an uncaptioned PNG picture
- **WHEN** the author selects the block in Logseq
- **THEN** the block shows its Lecturer controls with the image fields (size, cropping, border and caption), and nothing is written to the graph

### Requirement: Resolve Caption per output
Publishing SHALL resolve presentation_figure_caption or document_figure_caption before figure_caption for the respective output. Only a resolved Caption SHALL cause Figure registration, numbering, reference text and caption rendering in that output. The same rule SHALL apply to images, diagrams and tables. Block visibility and media placement remain independent.

#### Scenario: Number only the printed chart
- **WHEN** a diagram with only the Document Caption "Pairs" precedes a table with the shared Caption "Totals"
- **THEN** both outputs contain both blocks, HTML shows only "Figure 1: Totals" and PDF shows "Figure 1: Pairs" and "Figure 2: Totals".
