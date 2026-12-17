# Delta: authoring-ribbons

## Purpose

Improve the Authoring process Edit publication through task-oriented ribbon navigation and compact, coherent settings groups. The foundation owns process/model definitions. The integrated slide-context-formatting capability owns contextual eligibility, allowed fields and guarded contextual saves. Existing native field semantics remain owned by the contracts indexed in `contracts/README.md`.

## ADDED Requirements

### Requirement: Present applicable identity controls once
Authoring SHALL present the applicable Slide type or Block type control beside the selected element's heading and output visibility, without duplicating it in tab content. Contextual content formatting SHALL NOT acquire type or visibility controls through this header composition. Navigation and header rendering SHALL NOT change native types, tags or values. Explicit type changes SHALL retain the existing application validation and native-tag synchronization behavior.

#### Scenario: Edit a Title Slide
- **WHEN** an author opens the ribbon for a Slide with type Title
- **THEN** Title is selectable beside its heading and visibility, with no second Slide type field or additional shortcut row in the panel.

#### Scenario: Open contextual code
- **WHEN** an author opens Code formatting for eligible untagged content
- **THEN** the header identifies content formatting without offering a Block type or visibility selector and without adding a tag.

### Requirement: Show concise visibility choices without changing stored meaning
For applicable explicitly typed elements other than Publication, Authoring SHALL label the existing visibility choices Always, Presentation only, Document only and Hidden. It SHALL present the normal unset fallback as Always, omit Inherit, and distinguish an unset value from an explicitly stored choice through the existing local-value indication and accessible description. Selecting Always explicitly SHALL store the existing `show` value; resetting a local value SHALL retain the existing missing-value representation. Help SHALL distinguish the local setting/fallback from actual export eligibility and SHALL NOT claim an effective-export preview.

#### Scenario: Use the normal fallback without authoring a value
- **WHEN** an author opens a Block with no local visibility in the normal default configuration and closes it unchanged
- **THEN** the selector reads Always without a local-value marker and no visibility field is written.

#### Scenario: Explicitly select Always and reset it
- **WHEN** an author changes Hidden to Always and later resets the local field
- **THEN** the first save reads back `show` with a local marker and the reset removes the local field and marker while retaining the Always fallback label.

### Requirement: Retain output exclusion and Publication compatibility
Authoring SHALL omit Publication's ordinary visibility selector from header, ribbon settings and field search, retaining Outputs as the normal target configuration. It SHALL preserve and disclose any existing non-Always Publication visibility through a read-only notice with an existing inspection/reset recovery route. Publishing SHALL retain its packaged visibility/default contracts, including absence of ordinary ancestor-field inheritance, subtree exclusion, disabled output handling and explicitly configured template/publisher defaults. Removing the selector SHALL NOT silently migrate or disregard stored Publication visibility.

#### Scenario: Open a new Publication
- **WHEN** an author opens a Publication without stored visibility
- **THEN** Outputs remains available and no visibility selector or Inherit choice is offered.

#### Scenario: Inspect an existing restricted Publication
- **WHEN** an author opens a Publication whose stored visibility is Hidden
- **THEN** the editor warns that an existing visibility value restricts export and provides its inspection/reset route; opening or dismissing the notice preserves that value.

#### Scenario: A child cannot restore an excluded branch
- **WHEN** a Slide is Hidden and a child has explicit Always, or the requested Publication output is disabled
- **THEN** the existing packaged planning path excludes that branch or output rather than rendering the child because its selector says Always.

### Requirement: Give settings one discoverable task-oriented home
Authoring SHALL assign every eligible non-header field one primary tab and coherent task group, shared by the outline editor, inspector, field search and local-value indicators. It SHALL remove the separate shortcut row for opening existing settings, while retaining distinct save/discard, search, preset and necessary delegated editing operations. It SHALL group by the author's task rather than using schema group plus output target as the entire information architecture. Presentation-specific typography, media and animation SHALL retain their functional homes rather than all accumulating under Presentation.

#### Scenario: Find the column layout setting
- **WHEN** an author searches for the existing presentation layout setting or opens Layout directly
- **THEN** both routes reach the same control and no Use columns shortcut duplicates that entry.

#### Scenario: Find slide frame settings
- **WHEN** an author opens a Slide's Presentation tab
- **THEN** background, visible slide elements and frame/sizing settings are distinguishable groups, while content inclusion is reachable through Contents rather than mixed into that collection.

#### Scenario: Open a mixed-media block
- **WHEN** an explicitly typed block contains both an image and a video
- **THEN** shared media controls have one primary position, video playback remains reachable and search focuses the actual owning control rather than a duplicate.

### Requirement: Keep navigation meaningful and preserve contextual scope
Authoring SHALL omit tabs without useful fields or operations, preserve a stable relative order for remaining task tabs, and select an available task tab when the previous selection disappears. It SHALL apply reorganized media groups to the overlap of tagged and contextual field sets without expanding contextual eligibility. The existing single tagged Table editor, ordinary-text exclusion, Markdown-table caption/reference scope and whole-node Figure meaning SHALL remain governed by slide-context-formatting.

#### Scenario: Open a code-only contextual editor
- **WHEN** an author activates eligible code with no general Block fields
- **THEN** Code opens with line numbers and highlights available and no empty Formatting tab, while its size/document detail entry remains reachable.

#### Scenario: Lose the selected task
- **WHEN** content changes so that an active Image tab is no longer applicable but Code remains applicable
- **THEN** navigation selects an available task, retains unrelated drafts and stored values, and does not revive a generic contextual editor for ordinary text.

### Requirement: Organize dense tasks with discoverable details
Authoring SHALL distinguish table structure/dimensions/images, outer/inner spacing, media size/appearance/playback, diagram layers/viewport, automatic/explicit contents, composition families, theme families and bibliographic identification tasks. Less common related values MAY use explicit detail editing, but locally stored values, pending edits and validation errors in collapsed details SHALL remain discoverable at their entry. Collapsing, opening or navigating details SHALL NOT initialize, delete or silently save values.

#### Scenario: Preserve a side override
- **WHEN** a Block has a margin shorthand and an explicit left-side override and the author opens Spacing
- **THEN** Outer spacing exposes its shorthand and indicates the existing side detail; opening and closing that detail preserves both values and their existing precedence.

#### Scenario: Edit an artifact list
- **WHEN** an author edits Plugins in Composition and enters an invalid artifact list
- **THEN** explicit save reports validation failure, keeps the draft available and preserves the previous stored list, including the distinction between an explicit empty list and no local override.

#### Scenario: Configure a chapter overview
- **WHEN** an author enables an automatic chapter overview and supplies an image
- **THEN** overview scope/output and image controls are distinguishable from chapter heading controls and from an explicitly placed Contents block's settings.

### Requirement: Use available width before wrapping controls
Authoring SHALL keep related field units side by side when their combined required width fits the available editor area, size groups to their content, and align control rows consistently. It SHALL avoid internal stacking caused by unnecessarily wide group labels or reserved space. When space genuinely does not fit, it SHALL preserve readable controls and access to every operation, allowing coherent whole-group reflow rather than hiding fields, forcing illegible widths or using clipping as a substitute for task partitioning. Labels above inputs are permitted; expanded detail editing is a separate interaction from the compact control row.

#### Scenario: Fit the Design controls
- **WHEN** the actual editor width fits shared View/Tone and both output-specific View/Tone pairs
- **THEN** all six controls occupy one control row in three adjacent groups rather than stacking one pair inside an otherwise wide group.

#### Scenario: Edit in a narrow nested outline
- **WHEN** indentation or a narrow viewport leaves insufficient width for multiple complete groups
- **THEN** groups reflow with readable labels and reachable controls, without clipped settings, lost focus or a fixed-height container hiding content.

### Requirement: Preserve guarded editing and accessible feedback
Authoring SHALL retain typed save validation, concurrent-value checks, graph/schema checks, explicit text/detail saves, immediate-choice behavior where already supported, draft preservation across tab changes, partial-failure reporting and no automatic retry of ambiguous writes. Tab/header/detail controls SHALL support keyboard operation, accessible names, visible focus, value/draft/error state feedback and the existing field-help access. Tab/detail navigation SHALL require no additional graph reads or writes solely to reorganize the current model. Header and detail fields SHALL remain in field-search focus routing and local-value accounting where permitted.

#### Scenario: Switch tabs with an unsaved caption
- **WHEN** an author types a caption, switches to Design and returns to Figures
- **THEN** the caption draft and unsaved indicator remain present and no save occurred because of navigation.

#### Scenario: Fail a save after another edit
- **WHEN** another editor changes the stored field before a detail save, or a write returns an ambiguous transport error
- **THEN** the existing application checks reject the stale mutation or report uncertainty without automatic retry, preserving unrelated values and available drafts.

#### Scenario: Navigate by keyboard without extra host work
- **WHEN** an author uses arrow keys/Home/End for tabs and opens/closes a focused detail entry on an already loaded model
- **THEN** selection and focus follow visible controls, help remains accessible, and that navigation performs no graph queries or mutations.

### Requirement: Explain constrained input and background setup
Authoring SHALL include numeric bounds and integer/decimal guidance from existing field constraints in both field-help tooltips and accessible descriptions. Constrained text inputs SHALL explain their supported input format. Slide background help SHALL retain the existing color and legacy asset capability, provide a color example, explain separate lp.Slide.Background image/video blocks and identify the existing prohibition on simultaneous providers. This guidance SHALL NOT change native field identities, validators or export meaning.

#### Scenario: Set a fractional opacity
- **WHEN** an author reads Background opacity help
- **THEN** the help identifies the inclusive 0-to-1 range and explains that 0.35 represents 35% opacity.

#### Scenario: Choose slide background media
- **WHEN** an author reads Slide background help before adding an image or video
- **THEN** the help describes assigning lp.Slide.Background to a separate media block, editing media settings there and clearing the direct color before using that provider.

### Requirement: Document property defaults and reusable DesignProfiles
The user documentation SHALL explain the existing property-specific sources and precedence of export defaults, distinguish them from Start values and native initialization, and provide an actionable procedure for creating and assigning a DesignProfile through the supported extension/native controls. It SHALL reference the existing semantic owners rather than establish a second default-resolution contract. Examples SHALL show a missing local value, a deliberate local override and clearing that override. The guide SHALL explain the current ribbon's limits and SHALL NOT describe its local-value display as a resolved effective-source preview.

#### Scenario: Configure a reusable profile
- **WHEN** an author follows the DesignProfile procedure using the installed extension
- **THEN** the author can create an lp.DesignProfile element, configure a type default, assign its reference to a Publication, and observe that default on eligible exported content while a local override takes priority.

#### Scenario: Understand a Start value
- **WHEN** an author compares the guide's Start-value and export-default examples
- **THEN** the guide explains why an initialized local value remains after a Start-value change and how clearing the local override resumes the applicable export-default resolution without changing the profile.

### Requirement: Present meaningful default states without changing resolution
Authoring SHALL replace ambiguous Default presentation according to a property-specific treatment: a concrete normal fallback where appropriate, a truthful follow-defaults description, or an unset/selection prompt. Slide Type SHALL display Standard as its normal fallback while retaining explicit Title and existing initialization behavior. The concrete source-list style with key default SHALL be labeled Standard without changing that key. Authoring SHALL consolidate empty Default and explicit Inherit menu entries only where their applicable behavior is demonstrably equivalent. It SHALL retain stored/missing distinctions, explicit reset, unknown values, native identities and export precedence. Opening, refreshing and navigating SHALL NOT normalize stored data. Source-specific wording such as As Shared SHALL be used only where supported by the actual fallback relationship and SHALL NOT imply unverified effective provenance.

#### Scenario: Open a Slide without a local type
- **WHEN** an author opens a Slide with no local Slide Type in the normal default configuration
- **THEN** its type control displays Standard without a local-value marker or graph write, while an explicitly authored Title remains Title.

#### Scenario: Reopen a stored Inherit value
- **WHEN** a field with equivalent missing/Inherit behavior contains a stored inherit value and the author opens its consolidated menu
- **THEN** one follow-defaults operation is discoverable, the stored local state remains indicated, and closing the editor preserves the native value until an explicit edit or reset.

#### Scenario: Choose an explicit standard source-list style
- **WHEN** an author selects Standard for the source-list style
- **THEN** the existing concrete default style is saved and distinguished from removing the local override to follow configured defaults.
