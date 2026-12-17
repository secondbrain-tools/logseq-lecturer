# Delta: authoring-ribbons

## ADDED Requirements

### Requirement: Match the control form to the kind of value

Authoring SHALL present a ribbon or header choice in a form that shows its options and its state without opening a list:

- a yes/no field as a toggle, using a symbol where a common pictogram exists and a short text chip otherwise;
- a field with two to five choices as a segmented control;
- the layout of direct children as a gallery of pictograms, with the current value shown as a word;
- horizontal and vertical placement together as one alignment grid of nine positions, with a separate stretch option per axis;
- tone as a row of swatches, each named in its accessible name and tooltip, with the current tone shown as a word.

Slide type and Visibility SHALL be segmented controls in the header, with the current Visibility shown as a word. Block type, longer choice lists, text, lengths, numbers, colours and references SHALL keep list or input controls.

A control without a local value SHALL display the field's normal fallback in a neutral form where Authoring knows one, SHALL otherwise show the existing unset caption, and SHALL store nothing. Activating an option that is not the locally stored value SHALL store that option, including an option displayed as the fallback. Activating the locally stored option again SHALL remove the local value. Activating a toggle without a local value SHALL store the opposite of its normal fallback, and Authoring SHALL provide a separate route, reachable by keyboard, to store the fallback value explicitly. Activating a position of the alignment grid SHALL store both axes. A value stored on only one axis SHALL be shown on that axis and preserved until the author activates a position, a stretch option or Reset. A stored value that a control does not offer as an option, including a stored Inherit or an unknown value, SHALL be shown as a local value and preserved until an explicit edit or reset.

These forms SHALL NOT change native identities, stored values, validation or commit triggers. Each activation SHALL commit like the list choice it replaces under "Preserve guarded editing and accessible feedback"; an activation that writes more than one field SHALL follow its batch rules. The neutral fallback display SHALL keep the limits of "Present meaningful default states without changing resolution" and SHALL NOT be presented as the effective export result.

No local value, a locally selected state and a locally deselected state SHALL be distinguishable by fill, border or shape and not by colour alone, including in forced-colour themes. Each control SHALL expose the full field name, its current state and whether that state is a local value to assistive technology. Arrow keys SHALL move within a segmented control, gallery or grid, and Tab SHALL leave it.

#### Scenario: Hide the footer and restore the fallback
- **WHEN** an author opens a Slide without a local Footer value, activates the Footer toggle and then activates it again
- **THEN** the first activation stores the existing hide-footer field as Yes and shows the toggle as locally off with a local-value mark, and the second activation removes that local value so the toggle shows the neutral fallback again; no other field is written.

#### Scenario: Store the fallback explicitly
- **WHEN** an author uses the keyboard to open the Footer toggle's menu on a Slide without a local Footer value and chooses to keep the footer shown explicitly
- **THEN** the hide-footer field is stored as No, the toggle shows a locally selected state that differs visibly from the neutral fallback, and Reset removes the value again.

#### Scenario: Centre the content with one activation
- **WHEN** an author opens a Slide without local placement and activates the centre position of the alignment grid
- **THEN** horizontal and vertical placement are both stored as Center after this one activation, and activating the centre position again removes both local values.

#### Scenario: Preserve a placement stored on one axis
- **WHEN** an author opens a Slide that stores only vertical placement Bottom and closes it unchanged
- **THEN** the grid marks the bottom row as locally set without marking a column, and no placement field is written.

#### Scenario: Choose a layout from the gallery
- **WHEN** an author activates the Columns pictogram on a Slide without a stored layout
- **THEN** Columns is stored after this one activation, the pictogram shows a locally selected state and the word Columns appears at the gallery.

#### Scenario: Select Always explicitly in the header
- **WHEN** an author opens a Block without local visibility, where Always is displayed as the neutral fallback, and activates the Always segment
- **THEN** the existing `show` value is stored and Always shows a local-value mark; activating Always again removes the local value and keeps Always as the fallback.

#### Scenario: Read a toggle without colour
- **WHEN** an author views the Show group in a forced-colour theme with Title unset, Footer locally hidden and Decoration locally shown
- **THEN** the three toggles differ by fill, border or shape, and assistive technology announces each field name with its state and whether it is a local value.

#### Scenario: Open a field with a stored Inherit value
- **WHEN** an author opens an element whose segmented field stores Inherit and closes it unchanged
- **THEN** no segment is shown as locally selected, the stored local state is indicated with the follow-defaults caption, and the native value remains stored.

### Requirement: Present one value for both outputs until they differ

Layout with its layout options, View, Tone and Bullets can be stored for both outputs and separately for the presentation and the document. For each of these settings Authoring SHALL present one control, a linked setting, while the one control can show every stored value of the setting. This is the case when no output-specific local value is stored or, for a setting without a shared field, when both output fields hold the same local value or none. Otherwise Authoring SHALL present one control per output, a split setting. For Layout, a document layout of Flow SHALL be presented as the switch Linear in document beside the linked control and SHALL NOT split the setting. A presentation layout of Rows, Split-y or Centered stack without a shared layout value SHALL be presented as the value of the linked Layout, with Linear in document shown on and unchangeable, and SHALL NOT split the setting, because the document presents these layouts as natural flow.

Editing a linked setting SHALL store one value that both outputs use: the existing shared field where one exists, and otherwise the same value in both output fields. As the one exception, choosing Rows, Split-y or Centered stack in the linked Layout SHALL store it as the presentation layout and remove a stored shared layout, and choosing another layout or removing the value SHALL also remove that presentation layout. Join SHALL keep such a presentation layout for the presentation. Set per output SHALL reveal the per-output controls and SHALL store nothing. A split setting SHALL offer Join. Join SHALL be an explicit author action that applies the presentation's value to both outputs. Before it is activated, Join SHALL name the value both outputs will use in its label or tooltip and in its accessible name. Where the presentation stores its own value, Join SHALL store that value as the linked value and remove the output-specific local values. Where the presentation stores no value of its own, Join SHALL remove the document-specific local value and leave the shared value as it is. Opening, refreshing, navigating, searching and collapsing SHALL NOT join, split or normalize stored values. Existing content that stores only an output-specific value SHALL appear as a split setting with its values unchanged. Selecting an output-specific field in field search SHALL reveal the per-output controls and focus that field without storing a value.

On Slide, Group and Block ribbons Authoring SHALL identify output scope by an output mark instead of group titles: a presentation mark on a control or group that applies to the presentation only, a document mark on one that applies to the document only, and no mark where the value applies to both outputs. Each mark SHALL carry the output's name as accessible name and tooltip. Field search and accessible names SHALL retain the full property names. Media size SHALL always be presented per output as defined in "Organize dense tasks with discoverable details".

#### Scenario: Set a layout once
- **WHEN** an author activates Columns in the Layout gallery of a Slide without stored layout values
- **THEN** the shared layout is stored as Columns, no presentation-specific or document-specific layout is written, and the gallery stays one control without an output mark.

#### Scenario: Keep the document linear
- **WHEN** the author then turns on Linear in document and later turns it off
- **THEN** turning it on stores the document layout Flow while Layout remains one control, and turning it off removes that local document layout.

#### Scenario: Choose a layout the document cannot reproduce
- **WHEN** an author activates Rows in the linked Layout gallery of a Slide that stores the shared layout Columns, and later activates Columns again
- **THEN** the first activation stores the presentation layout Rows and removes the shared layout, the gallery stays one control showing Rows, and Linear in document is shown on and cannot be changed; the second activation stores the shared layout Columns and removes the presentation layout.

#### Scenario: Open content that stores only a presentation layout
- **WHEN** an author opens a Slide that stores the presentation layout Columns and no other layout value, switches tabs and closes the editor
- **THEN** Layout is shown per output with Columns on the presentation row and the unset caption on the document row, and no field is written.

#### Scenario: Split View without storing
- **WHEN** a Block stores the shared View Card and the author chooses Set per output and then selects Callout on the document row
- **THEN** revealing the two rows writes nothing and both rows first read As Shared; selecting Callout stores only the document View, and the shared View Card remains stored.

#### Scenario: Join two different tones
- **WHEN** a Block stores the presentation Tone Warning and the document Tone Info and the author chooses Join
- **THEN** Join names Warning as the value for both outputs before it is activated; activating it stores Warning as the shared Tone and removes both output-specific values, so Info is no longer stored and Tone is one control.

#### Scenario: Join when only the document differs
- **WHEN** a Block stores the shared View Card and the document View Callout, and the author chooses Join
- **THEN** Join names Card, the document View is removed, the shared View Card stays stored and no presentation-specific value is written.

#### Scenario: Turn off bullets for both outputs
- **WHEN** neither bullets field is stored and the author activates the Bullets toggle, and the second of the two writes fails
- **THEN** the failure is reported as a partial result, and the Bullets setting is shown per output with the values that are actually stored.

#### Scenario: Reach an output-specific field through search
- **WHEN** View is a linked setting and the author selects Document View in field search
- **THEN** Design opens, the per-output rows appear, the document row has focus and no value is stored.

### Requirement: Reach field help from the control itself

Authoring SHALL keep each field's help text, input constraints, current-value explanation and choice descriptions reachable for controls that show no field label. Resting the pointer on a toggle, text chip, segment, gallery option, swatch or alignment position SHALL show its name after about half a second and its full help after the existing help delay of two seconds. For an option of a segmented control, gallery or grid, the help SHALL describe that option. Resting the pointer on a group title SHALL show the help of the group's field, or a short overview where the group holds several fields. Lists and inputs with a visible field label SHALL keep help on that label.

On touch input, a long press SHALL open the help without changing the value. Focus alone SHALL NOT open help; the accessible description of the control SHALL carry the field name and help. The help SHALL NOT cover the control it describes and SHALL close on Escape, on activation and on a tab change. Authoring SHALL NOT add a separate visible help mark to symbol controls. Opening or closing help SHALL perform no graph query or mutation.

#### Scenario: Read the help of a toggle
- **WHEN** an author rests the pointer on the Footer toggle for half a second and keeps it there for two seconds
- **THEN** the name Footer appears first and the full help follows with the meaning of the current state, the help leaves the toggle uncovered, and the stored value is unchanged.

#### Scenario: Read the help of one layout option
- **WHEN** an author rests the pointer on the Columns pictogram for two seconds
- **THEN** the help describes Columns, namely that each direct child becomes a column, instead of listing every layout.

#### Scenario: Long-press on touch input
- **WHEN** an author long-presses the Decoration toggle on a touch device and afterwards taps it briefly
- **THEN** the long press opens the help and stores nothing, and the brief tap changes the value.

#### Scenario: Focus the alignment grid by keyboard
- **WHEN** an author moves focus to the alignment grid with Tab
- **THEN** no help opens, and assistive technology reads the field name and its help from the accessible description.

### Requirement: Complete a length entered without a unit

When an author commits a single-length ribbon field with a plain number other than zero and no unit, Authoring SHALL complete the value with the unit `em` before validation and SHALL store and show the completed value. The completion SHALL apply in the same way to presentation, document and shared length fields. Zero, keywords such as `auto`, values with a unit and expressions SHALL be stored as entered under the existing validation. Spacing shorthand fields SHALL keep their existing input rules. The placeholder of a length field SHALL show an example with a unit, and its help SHALL state that a plain number is read as `em`. Authoring SHALL NOT rewrite stored values when an editor opens. The meaning of each unit in each output remains owned by Publishing.

#### Scenario: Enter a width without a unit
- **WHEN** an author types 18 into the width of a Fixed presentation image size and leaves the field
- **THEN** the field shows 18em, the stored value is `18em`, and no validation error is reported.

#### Scenario: Keep units, zero and keywords
- **WHEN** an author commits 60%, 0 and auto in three length fields
- **THEN** the three values are stored exactly as entered.

#### Scenario: Enter a document height without a unit
- **WHEN** an author types 20 into the Maximum height of a document image size and presses Enter
- **THEN** the stored value is `20em`, the same completion as in a presentation field.

#### Scenario: Reject an unsupported unit
- **WHEN** an author commits 18 furlongs in a length field
- **THEN** the existing validation rejects the value, the draft stays available and the previous stored value is preserved.

## MODIFIED Requirements

### Requirement: Give settings one discoverable task-oriented home
Authoring SHALL assign every eligible non-header field one primary tab and coherent task group, shared by the outline editor, inspector, field search and local-value indicators. It SHALL remove the separate shortcut row for opening existing settings, while retaining distinct save/discard, search, preset and necessary delegated editing operations. Each of these operations SHALL be offered once per editor. It SHALL group by the author's task. No tab of a Slide, Group or Block SHALL be named after an output; the output that a setting applies to SHALL be shown by the output mark defined in "Present one value for both outputs until they differ".

For a Slide, Authoring SHALL offer the tabs Slide, Design, Animation and More in this order. The Slide tab SHALL hold the layout and alignment of the Slide's children, the visible slide elements, background and frame, and a separate Contents group for the Slide's inclusion in contents lists. For a Group or Block, Authoring SHALL offer Layout, Design, Animation and More in this relative order and SHALL place the element's applicable Table, Image, Video, Code and Diagram tasks before Animation. Design SHALL hold view and tone, block surface, text treatment and spacing. A figure caption and its reference fields SHALL have their home in the element's media or Table task; on an element without such a task they SHALL have their home in More. More SHALL hold the less common settings of the element: document page flow, source lists on a Slide, a fixed font size and compatibility settings. The reorganization SHALL preserve native field identities, stored values and export meaning.

#### Scenario: Find the column layout setting
- **WHEN** an author searches for Layout on a Slide or opens the Slide tab directly
- **THEN** both routes reach the same Layout gallery and no Use columns shortcut duplicates that entry.

#### Scenario: Find slide frame settings
- **WHEN** an author opens a Slide's Slide tab
- **THEN** Layout, Align, Show, and Background and frame are distinguishable groups, and Include in contents is the only control of a separate Contents group rather than one of the Show toggles.

#### Scenario: Open a mixed-media block
- **WHEN** an explicitly typed block contains both an image and a video
- **THEN** shared media controls have one primary position, video playback remains reachable and search focuses the actual owning control rather than a duplicate.

#### Scenario: Open a Slide with a stored page break
- **WHEN** an author opens a Slide whose only local value is Page break before
- **THEN** the tabs are Slide, Design, Animation and More, the editor opens on Slide, More carries the local-value mark, and no Presentation, Text, Spacing, Figures, Document, Contents or Sources tab is offered.

#### Scenario: Find a caption on a Slide and on an image Block
- **WHEN** an author searches for Caption on a Slide without media and then on an image Block
- **THEN** the Slide result opens More and focuses the caption there, and the Block result opens Image and focuses the caption beside the size rows.

### Requirement: Organize dense tasks with discoverable details
Authoring SHALL distinguish table structure/dimensions/images, outer/inner spacing, media size/appearance/playback, diagram layers/viewport, automatic/explicit contents, composition families, theme families and bibliographic identification tasks. Less common related values MAY use explicit detail editing, but locally stored values, pending edits and validation errors in collapsed details SHALL remain discoverable at their entry. Collapsing, opening or navigating details SHALL NOT initialize, delete or silently save values.

For an image, video or diagram, Authoring SHALL keep the presentation size and the document size visible together, each with its output mark. It SHALL present cropping as one on/off option, Crop to fill, in the Size group, shown only while a fixed size has both width and height. The applicability and meaning of cropping remain governed by `media-sizing`. The caption SHALL be a single-line field in the same task, with its reference fields in a detail beside it.

In the shared Contents tab, Authoring SHALL distinguish the automatic Chapter-start slide controls from the independently configured document contents, chapter heading controls, and explicitly placed Contents block controls. It SHALL expose Off, Presentation roadmap, Chapter contents and Both on applicable automatic settings and on placed Contents, with an unset state that explains the existing default or scope behavior. Side by side and Stacked SHALL appear as layout choices for Both. Highlight current chapter SHALL be applicable to the roadmap component in the new modes, with the existing legacy controls reachable where their compatibility behavior applies. Image and image-position controls for placed Contents blocks SHALL remain discoverable. The existing Slide Include in contents control, which has its home in the Slide tab's Contents group, SHALL explain that it changes list inclusion while preserving Slide visibility and its Chapter's roadmap membership. Hidden inapplicable overrides SHALL be preserved when switching modes. Selecting or resetting a presentation control SHALL preserve existing document settings.

For each list included by the applicable presentation mode, Authoring SHALL expose an optional single-line heading field beside the other automatic or placed Contents settings in the existing outline and inspector. Both SHALL expose both fields. Off SHALL make both inapplicable. When the Chapter mode is unset, the automatic headings SHALL remain discoverable for authors who want to override a heading while inheriting the mode. Authoring SHALL use the normal text draft, save and reset behavior. Temporarily hiding an inapplicable field SHALL preserve its stored value. Empty or whitespace-only input SHALL clear the local override.

Authoring SHALL show the existing chapter overview enablement, output, depth and highlight controls under More. The automatic Overview image and Position fields SHALL be available through native graph properties only. Authoring SHALL preserve their stored values and omit the fields from the Outline and Inspector ribbons, search and compact summaries.

#### Scenario: Preserve a side override
- **WHEN** a Block has a margin shorthand and an explicit left-side override and the author opens Design
- **THEN** the Spacing group exposes the outer spacing shorthand and indicates the existing side detail; opening and closing that detail preserves both values and their existing precedence.

#### Scenario: Edit an artifact list
- **WHEN** an author edits Plugins in Composition and enters an invalid artifact list
- **THEN** explicit save reports validation failure, keeps the draft available and preserves the previous stored list, including the distinction between an explicit empty list and no local override.

#### Scenario: Configure a chapter overview
- **WHEN** an author opens the Contents ribbon on a Chapter with a stored overview image and opens field search
- **THEN** the automatic Overview image and Position fields are absent from both surfaces, the stored native values remain available, and the chapter overview output controls are reachable in More.

#### Scenario: Set both lists without changing document contents
- **WHEN** a Publication already has document contents enabled and the author selects Both and Stacked under Chapter-start slide
- **THEN** the two selections are available on reopening in the outline and inspector, Highlight current chapter applies to the roadmap, and the stored document contents option is preserved.

#### Scenario: Turn off an inherited chapter-start slide and reset it
- **WHEN** an author selects Off on a Chapter that inherits Presentation roadmap, then clears the local selection
- **THEN** Off is first shown as a local override and reset removes only the local mode so the Chapter follows Publication defaults again.

#### Scenario: Apply a layout and switch away from it
- **WHEN** an author sets Stacked under Both on a Contents block, switches to Presentation roadmap, and later returns to Both
- **THEN** the layout control becomes inapplicable in the single-list mode and Stacked is available again without authoring a second layout choice.

#### Scenario: Edit and reset list headings from the existing Contents group
- **WHEN** an author chooses Both, saves custom headings in the outline, switches to Presentation roadmap, then returns to Both in the inspector and clears the Chapter contents heading
- **THEN** the Chapter contents heading returns with its saved text after the mode switch, clearing it removes only that local override, and the saved Presentation roadmap heading stays available in both editors.

#### Scenario: Crop a fixed image frame
- **WHEN** an image Block has the presentation size Fixed with width 60% and height 18em, and the author turns on Crop to fill and later clears the height
- **THEN** the toggle appears only while both lengths are set, turning it on stores the existing cropping value Fill frame and crop edges, and clearing the height hides the toggle while that stored value is preserved.

### Requirement: Use available width before wrapping controls
Authoring SHALL keep related field units side by side when their combined required width fits the available editor area, size groups to their content, and align control rows consistently. It SHALL avoid internal stacking caused by unnecessarily wide group labels or reserved space. When space genuinely does not fit, it SHALL preserve readable controls and access to every operation, allowing coherent whole-group reflow rather than hiding fields, forcing illegible widths or using clipping as a substitute for task partitioning. Labels above inputs are permitted; expanded detail editing is a separate interaction from the compact control row. A single-line text field SHALL grow with the free width of its row up to its useful length, and Authoring SHALL NOT open a further control row in a tab while a field fits into free space of an existing row.

#### Scenario: Fit the Slide tab
- **WHEN** the actual editor width fits the Layout, Align, Show, Background and frame, and Contents groups of a Slide
- **THEN** the five groups occupy one control row.

#### Scenario: Fit the Design controls
- **WHEN** View and Tone are shown per output and the actual editor width fits both pairs
- **THEN** the presentation pair and the document pair occupy one control row in one group, each identified by its output mark, rather than in three titled groups.

#### Scenario: Place an image caption without a third row
- **WHEN** an image Block shows its presentation size and its document size on two rows and the editor width fits Align, Effects and Caption
- **THEN** the caption and its References entry stand on the second row beside the document size, the tab has two control rows, and the caption field shows about 50 characters when that much width is free.

#### Scenario: Edit in a narrow nested outline
- **WHEN** indentation or a narrow viewport leaves insufficient width for multiple complete groups
- **THEN** groups reflow with readable labels and reachable controls, without clipped settings, lost focus or a fixed-height container hiding content.

### Requirement: Preserve guarded editing and accessible feedback

During Edit publication, Authoring SHALL request a save when an author moves focus away from a changed ribbon text input, URL input or textarea in the outline editor or inspector. This applies to user-edited values and retains existing typed validation and missing-value semantics. Untouched fields, edits reverted to their starting value, preset previews, programmatic focus loss due to rerender or teardown, and window deactivation SHALL cause no automatic write. Structured list editors, numeric and date inputs, and choices SHALL retain their existing commit triggers. Explicit Save, Save changes and applicable keyboard shortcuts SHALL remain available. A focus departure accompanying an explicit commit of the same draft revision SHALL result in at most one write.

Authoring SHALL order ribbon mutations without blocking continued editing. Each accepted save request SHALL retain the graph, node, property and draft revision that the author submitted. Verified completion SHALL acknowledge only the submitted revision and preserve focus and later edits. A later commit in the same local draft sequence SHALL compare against the verified value from the preceding local commit. Other field baselines SHALL retain their own edit-start values. Authoring SHALL preserve the existing concurrent-value, graph, schema and applicability checks. An earlier local failure SHALL leave a newer same-field draft available for review without automatically submitting it against uncertain state.

Authoring SHALL show accessible pending, failure and verified outcomes. Failed, rejected and unverified saves SHALL preserve the relevant draft for review and provide a route to inspect current stored data before explicitly retrying or discarding. Batch commits SHALL retain partial-failure reporting. Discard SHALL abandon unsent drafts and SHALL NOT represent an in-flight or verified write as undone. Ambiguous writes SHALL receive no automatic retry.

Tab, header and detail controls SHALL retain keyboard operation, accessible names, visible focus, value/draft/error feedback and field-help access as defined in "Reach field help from the control itself". Tab or detail navigation itself SHALL perform no additional graph queries or mutations. A concurrent user focus departure from an eligible edited field follows the commit rule above. Header and detail fields SHALL remain in field-search focus routing and local-value accounting where permitted.

#### Scenario: Tab through two text edits while the first save is pending
- **WHEN** an author edits Reference label and then tabs to Reference text on a figure with a stored caption, edits Reference text and tabs away before the first read-back returns
- **THEN** both fields are persisted in order, focus stays where the author moved it, and the first completion leaves the second edit visible until its own verification.

#### Scenario: Save and leave the same field
- **WHEN** an author clicks Save while a changed text input has focus
- **THEN** the focus departure and Save action produce one native write for that revision and one verified outcome.

#### Scenario: Edit a field again before its first save completes
- **WHEN** an author leaves a caption edited to First, returns and changes it to Second while First is pending, and then leaves again
- **THEN** the editor retains Second while First is verified and stores Second next unless a genuine concurrent change or another guard rejects it.

#### Scenario: Fail a save after another edit
- **WHEN** a native edit changes a reference label from Original to External before the ribbon checks its pending draft Local
- **THEN** the save reports a conflict, the graph still contains External, and Local remains available for review.

#### Scenario: Report an uncertain write
- **WHEN** a caption write returns an ambiguous transport error and the author has entered newer text in that field
- **THEN** the editor reports uncertain persistence, retains the newer text and offers a current-value review without automatically issuing another caption write.

#### Scenario: Change graphs with work queued
- **WHEN** a reference-label save is waiting behind a caption save and Logseq switches graphs before the reference-label save starts
- **THEN** the queued save reports the target change, leaves the replacement graph untouched and does not silently discard the reference-label draft.

#### Scenario: Switch tabs with an unsaved caption
- **WHEN** an author leaves an edited caption on an image Block and its save reports a conflict, then switches to Design and returns to Image
- **THEN** the caption draft and error indication remain present and switching tabs issues no additional save.

#### Scenario: Navigate by keyboard without extra host work
- **WHEN** an author uses arrow keys or Home/End for tabs, opens and closes a detail on an already loaded model, or leaves a text field after reverting it to its original input
- **THEN** selection and focus follow visible controls, help remains accessible, and there are no additional graph queries or mutations from those actions.

#### Scenario: Preview a preset
- **WHEN** an author previews a preset and tabs through one of the staged text values without editing it
- **THEN** its draft remains staged and the stored field changes only when the author explicitly applies the preview or saves the draft.
