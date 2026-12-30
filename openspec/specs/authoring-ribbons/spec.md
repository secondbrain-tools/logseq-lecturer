# authoring-ribbons Specification

## Purpose

Improve the Authoring process Edit lecture through task-oriented ribbon navigation and compact, coherent settings groups. The foundation owns process/model definitions. The integrated slide-context-formatting capability owns contextual eligibility, allowed fields and guarded contextual saves. Existing native field semantics remain owned by the contracts indexed in `contracts/README.md`.

## Requirements

### Requirement: Present applicable identity controls once
Authoring SHALL present the applicable Slide type or Block type control beside the selected element's heading and output visibility, without duplicating it in tab content. Contextual content formatting SHALL NOT acquire type or visibility controls through this header composition. Navigation and header rendering SHALL NOT change native types, tags or values. Explicit type changes SHALL retain the existing application validation and native-tag synchronization behavior.

#### Scenario: Edit a Title Slide
- **WHEN** an author opens the ribbon for a Slide with type Title
- **THEN** Title is selectable beside its heading and visibility, with no second Slide type field or additional shortcut row in the panel.

#### Scenario: Open contextual code
- **WHEN** an author opens Code formatting for eligible untagged content
- **THEN** the header identifies content formatting without offering a Block type or visibility selector and without adding a tag.

### Requirement: Show concise visibility choices without changing stored meaning

For applicable explicitly typed elements other than Lecture, Authoring SHALL label the existing visibility choices Always, Presentation only, Document only and Hidden. It SHALL present the normal unset fallback using the Plan output rule in `suite-foundation` for a Title Slide and Always for other elements. It SHALL omit Inherit and distinguish an unset value from an explicitly stored choice through the existing local-value indication and accessible description. Selecting Always explicitly SHALL store the existing `show` value. Resetting a local value SHALL retain the existing missing-value representation. Help SHALL distinguish the local setting and fallback from actual export eligibility and SHALL NOT claim an effective-export preview.

#### Scenario: Use the normal fallback without authoring a value

- **WHEN** an author opens a Block with no local visibility in the normal default configuration and closes it unchanged
- **THEN** the selector reads Always without a local-value marker and no visibility field is written

#### Scenario: Explicitly select Always and reset it

- **WHEN** an author changes Hidden to Always and later resets the local field
- **THEN** the first save reads back `show` with a local marker and the reset removes the local field and marker while retaining the normal Always fallback

#### Scenario: Reset a Title Slide to the presentation fallback

- **WHEN** an author opens a Title Slide with unset Visibility, selects Always, and then resets Visibility
- **THEN** the selector initially displays Presentation only (default) without a local marker, shows Always with a local marker after the save, and returns to Presentation only (default) after reset with no stored Visibility value

### Requirement: Retain output exclusion and Lecture compatibility
Authoring SHALL omit Lecture's ordinary visibility selector from header, ribbon settings and field search, retaining Outputs as the normal target configuration. It SHALL preserve and disclose any existing non-Always Lecture visibility through a read-only notice with an existing inspection/reset recovery route. Publishing SHALL retain its packaged visibility/default contracts, including absence of ordinary ancestor-field inheritance, subtree exclusion, disabled output handling and explicitly configured template/Lecturer defaults. Removing the selector SHALL NOT silently migrate or disregard stored Lecture visibility.

Authoring SHALL present Outputs as two toggles, one marked with the presentation pictogram and one with the document pictogram, each named by its output in its accessible name and tooltip, with the current selection shown as a value word. Without a local value, both toggles SHALL show the normal fallback of both outputs in the neutral form, and nothing SHALL be stored. Activating a toggle SHALL store the resulting set of outputs. Authoring SHALL NOT offer No outputs, and it SHALL NOT allow the last output that is on to be turned off. When Outputs stores the existing exclusive value No outputs, Authoring SHALL show neither output as on, SHALL disclose the stored value in a notice with Reset, and SHALL preserve the value until an explicit edit or reset.

#### Scenario: Open a new Lecture
- **WHEN** an author opens a Lecture without stored visibility
- **THEN** Outputs remains available and no visibility selector or Inherit choice is offered.

#### Scenario: Inspect an existing restricted Lecture
- **WHEN** an author opens a Lecture whose stored visibility is Hidden
- **THEN** the editor warns that an existing visibility value restricts export and provides its inspection/reset route; opening or dismissing the notice preserves that value.

#### Scenario: A child cannot restore an excluded branch
- **WHEN** a Slide is Hidden and a child has explicit Always, or the requested Lecture output is disabled
- **THEN** the existing packaged planning path excludes that branch or output rather than rendering the child because its selector says Always.

#### Scenario: Produce only the presentation
- **WHEN** an author opens a Lecture without stored Outputs and activates the Document toggle
- **THEN** both toggles first show the neutral fallback with the value word for both outputs, and the activation stores Outputs as Presentation only; the Presentation toggle then cannot be turned off, and no No outputs choice is offered.

#### Scenario: Open a Lecture that stores No outputs
- **WHEN** an author opens a Lecture whose Outputs stores No outputs and closes the editor unchanged
- **THEN** neither toggle shows an output as on, a notice names the stored No outputs value and offers Reset, and the value is still stored.

### Requirement: Give settings one discoverable task-oriented home
Authoring SHALL assign every eligible non-header field one primary tab and coherent task group, shared by the outline editor, inspector, field search and local-value indicators. It SHALL remove the separate shortcut row for opening existing settings, while retaining distinct save/discard, search, preset and necessary delegated editing operations. Each of these operations SHALL be offered once per editor. It SHALL group by the author's task. No tab of a Slide, Group or Block SHALL be named after an output; the output that a setting applies to SHALL be shown by the output mark defined in "Present one value for both outputs until they differ". A retired field has no home under "Disclose retired inputs without offering them for editing".

For a Slide, Authoring SHALL offer the tabs Slide, Design, Animation and More in this order. The Slide tab SHALL hold the layout and alignment of the Slide's children and the visible slide elements. For a Group or Block, Authoring SHALL offer Layout, Design, Animation and More in this relative order and SHALL place the element's applicable Table, Image, Video, Code and Diagram tasks before Animation. Design SHALL hold view and tone, a Slide's background and frame, block surface, text treatment and spacing. A figure caption and its reference fields SHALL have their home in the element's media or Table task; on an element without such a task they SHALL have their home in More. More SHALL hold the less common settings of the element: document page flow, a Slide's inclusion in contents lists, source lists on a Slide and a fixed font size.

For a Lecture, Authoring SHALL offer the tabs Lecture, Design, Document, Contents, Sources and Composition in this order, omitting a tab without applicable fields. The Lecture tab SHALL hold Outputs, Structure, Date and the title page metadata. Design SHALL hold the Design profile reference, the font scale, the content and layout defaults and the presentation transition. A DesignProfile SHALL place its content and layout defaults and its presentation transition in Design as well. Neither a Lecture nor a DesignProfile SHALL offer a Defaults, Animation or More tab. The reorganization SHALL preserve native field identities, stored values and export meaning.

#### Scenario: Find the column layout setting
- **WHEN** an author searches for Layout on a Slide or opens the Slide tab directly
- **THEN** both routes reach the same Layout gallery and no Use columns shortcut duplicates that entry.

#### Scenario: Find slide frame settings
- **WHEN** an author opens a Slide's Slide tab, then its Design tab, then its More tab
- **THEN** the Slide tab holds Layout, Show and Align; Background and frame is a group of Design; and Include in contents is a control of More.

#### Scenario: Open a mixed-media block
- **WHEN** an explicitly typed block contains both an image and a video
- **THEN** shared media controls have one primary position, video playback remains reachable and search focuses the actual owning control rather than a duplicate.

#### Scenario: Open a Slide with a stored page break
- **WHEN** an author opens a Slide whose only local value is Page break before
- **THEN** the tabs are Slide, Design, Animation and More, the editor opens on Slide, More carries the local-value mark, and no Presentation, Text, Spacing, Figures, Document, Contents or Sources tab is offered.

#### Scenario: Find a caption on a Slide and on an image Block
- **WHEN** an author searches for Caption on a Slide without media and then on an image Block
- **THEN** the Slide result opens More and focuses the caption there, and the Block result opens Image and focuses the caption beside the size rows.

#### Scenario: Open a Lecture
- **WHEN** an author opens a Lecture that stores a font scale, a default block view and Auto-Animate
- **THEN** the tabs are Lecture, Design, Document, Contents, Sources and Composition; Design carries the local-value mark and holds the Design profile, Font scale, the default block view and Auto-Animate; and no Defaults, Animation or More tab is offered.

### Requirement: Keep navigation meaningful and preserve contextual scope
Authoring SHALL omit tabs without useful fields or operations, preserve a stable relative order for remaining task tabs, and select an available task tab when the previous selection disappears. It SHALL apply reorganized media groups to the overlap of tagged and contextual field sets without expanding contextual eligibility. The existing single tagged Table editor, ordinary-text exclusion, Markdown-table caption/reference scope and whole-node Figure meaning SHALL remain governed by slide-context-formatting.

#### Scenario: Open a code-only contextual editor
- **WHEN** an author activates eligible code with no general Block fields
- **THEN** Code opens with line numbers and highlights available and no empty Formatting tab, while its size/document detail entry remains reachable.

#### Scenario: Lose the selected task
- **WHEN** content changes so that an active Image tab is no longer applicable but Code remains applicable
- **THEN** navigation selects an available task, retains unrelated drafts and stored values, and does not revive a generic contextual editor for ordinary text.

### Requirement: Match the control form to the kind of value

Authoring SHALL present a ribbon or header choice in a form that shows its options and its state without opening a list:

- a yes/no field as a toggle, using a symbol where a common pictogram exists and a short text chip otherwise;
- a field with two to five choices as a segmented control;
- a number field that allows at most five integer values as a segmented control of those values;
- the layout of direct children as a gallery of pictograms, with the current value shown as a word;
- horizontal and vertical placement together as one alignment grid of nine positions, with a separate stretch option per axis;
- tone as a row of swatches, each named in its accessible name and tooltip, with the current tone shown as a word.

Slide type and Visibility SHALL be segmented controls in the header, with the current Visibility shown as a word. Lecture Structure SHALL be a segmented control of two pictograms, flat slides and chapters, with the current value shown as a word. The Lecture Date SHALL be a segmented control labelled Auto, Date, Text and None for the existing choices Generated, Custom, Custom label and None, followed on the same line by the date input or the text input that the selected choice requires. A Design profile reference SHALL show the title of the assigned DesignProfile, or None, together with an action named Choose that opens the existing reference editing. Block type, longer choice lists, text, lengths, other numbers, colours and other references SHALL keep list or input controls. Ribbon labels of choices MAY differ from the field's native choice labels; field search and accessible names SHALL retain the native field name.

A toggle that shows text SHALL carry a leading state mark that shows on or off independently of border style. A symbol toggle in the off state SHALL be distinguishable from every other symbol of the same tab.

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

#### Scenario: Read the state of Auto-Animate
- **WHEN** an author opens the Lecture's Design tab without a local Auto-Animate value and activates the Auto-Animate toggle
- **THEN** the toggle first shows an empty state mark with the neutral fallback, and after the activation it shows a filled state mark and a local-value mark while its border style alone does not carry the state.

#### Scenario: Choose a fixed date
- **WHEN** an author activates Date in the Lecture's Date control and enters 27.10.2026
- **THEN** the existing date choice Custom is stored, the date input stands on the same line as the segments, and field search still finds the field by its native name.

#### Scenario: Set two document columns
- **WHEN** an author activates 2 in the Columns control of a Slide's page flow
- **THEN** the existing document columns field stores 2, and activating 2 again removes the local value.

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

### Requirement: Organize dense tasks with discoverable details
Authoring SHALL distinguish table structure/dimensions/images, outer/inner spacing, media size/appearance/playback, diagram layers/viewport, automatic/explicit contents, composition families, theme families and bibliographic identification tasks. Less common related values MAY use explicit detail editing, but locally stored values, pending edits and validation errors in collapsed details SHALL remain discoverable at their entry. Collapsing, opening or navigating details SHALL NOT initialize, delete or silently save values.

For an image, video or diagram, Authoring SHALL keep the presentation size and the document size visible together, each with its output mark. It SHALL present cropping as one on/off option, Crop to fill, in the Size group, shown only while a fixed size has both width and height. The applicability and meaning of cropping remain governed by `media-sizing`. The caption SHALL be a single-line field in the same task, with its reference fields in a detail beside it.

In the shared Contents tab, Authoring SHALL distinguish the automatic Chapter-start slide controls from the independently configured document contents, chapter heading controls, and explicitly placed Contents block controls. It SHALL expose Off, Presentation roadmap, Chapter contents and Both on applicable automatic settings and on placed Contents, with an unset state that explains the existing default or scope behavior. Side by side and Stacked SHALL appear as layout choices for Both. Highlight current chapter SHALL be applicable to the roadmap component in the new modes. Image and image-position controls for placed Contents blocks SHALL remain discoverable. The existing Slide Include in contents control, which has its home in the Slide's More tab, SHALL explain that it changes list inclusion while preserving Slide visibility and its Chapter's roadmap membership. Hidden inapplicable overrides SHALL be preserved when switching modes. Selecting or resetting a presentation control SHALL preserve existing document settings.

For each list included by the applicable presentation mode, Authoring SHALL expose an optional single-line heading field beside the other automatic or placed Contents settings in the existing outline and inspector. Both SHALL expose both fields. Off SHALL make both inapplicable. When the Chapter mode is unset, the automatic headings SHALL remain discoverable for authors who want to override a heading while inheriting the mode. Authoring SHALL use the normal text draft, save and reset behavior. Temporarily hiding an inapplicable field SHALL preserve its stored value. Empty or whitespace-only input SHALL clear the local override.

The chapter overview fields retired by `presentation-contents` SHALL follow "Disclose retired inputs without offering them for editing".

#### Scenario: Preserve a side override
- **WHEN** a Block has a margin shorthand and an explicit left-side override and the author opens Design
- **THEN** the Spacing group exposes the outer spacing shorthand and indicates the existing side detail; opening and closing that detail preserves both values and their existing precedence.

#### Scenario: Edit an artifact list
- **WHEN** an author edits Plugins in Composition and enters an invalid artifact list
- **THEN** explicit save reports validation failure, keeps the draft available and preserves the previous stored list, including the distinction between an explicit empty list and no local override.

#### Scenario: Configure a chapter overview
- **WHEN** an author opens the Contents ribbon on a Chapter that stores the retired chapter overview enablement and opens field search
- **THEN** no tab, detail or search result offers a chapter overview field, the retired-input notice lists the stored value, and the native value remains stored.

#### Scenario: Set both lists without changing document contents
- **WHEN** a Lecture already has document contents enabled and the author selects Both and Stacked under Chapter-start slide
- **THEN** the two selections are available on reopening in the outline and inspector, Highlight current chapter applies to the roadmap, and the stored document contents option is preserved.

#### Scenario: Turn off an inherited chapter-start slide and reset it
- **WHEN** an author selects Off on a Chapter that inherits Presentation roadmap, then clears the local selection
- **THEN** Off is first shown as a local override and reset removes only the local mode so the Chapter follows Lecture defaults again.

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
Authoring SHALL compose each tab from rows in an arrangement defined for that tab. A group SHALL show its title in front of its controls on the same line. Groups that share a row SHALL be separated by space and SHALL NOT be separated by vertical rules. A group whose controls are taller than one row, such as the alignment grid, MAY stand as one column beside the rows it accompanies. Authoring SHALL keep a group's title and controls together. When the available width does not fit a row, Authoring SHALL move whole groups or whole columns to a following line, preserving readable controls and access to every operation, without hiding fields, forcing illegible widths, clipping or a fixed-height container. Expanded detail editing is a separate interaction from the control rows.

A single-line text field SHALL grow with the free width of its row up to its useful length. The tab bar SHALL stay on one line; tabs that do not fit SHALL remain reachable through an overflow control.

#### Scenario: Fit the Slide tab
- **WHEN** an author opens the Slide tab of a Slide in an editor 900 px wide
- **THEN** Layout is the first row and Show the second, Align stands as one column beside both rows, the tab has two rows, and no vertical rule is drawn.

#### Scenario: Fit the Design controls
- **WHEN** View and Tone are shown per output and the actual editor width fits both pairs
- **THEN** the presentation pair and the document pair occupy one control row in one group, each identified by its output mark, rather than in three titled groups.

#### Scenario: Place an image caption without a third row
- **WHEN** an image Block shows its presentation size and its document size on two rows and the editor width fits Align, Effects and Caption
- **THEN** the caption and its References entry stand on the second row beside the document size, the tab has two control rows, and the caption field shows about 50 characters when that much width is free.

#### Scenario: Edit in a narrow nested outline
- **WHEN** indentation leaves 440 px for the Slide tab
- **THEN** the Align column moves below Layout and Show as a whole, its grid and stretch options stay together, the tab bar stays on one line, and no control is clipped, loses focus or is hidden by a fixed-height container.

#### Scenario: Write a long subtitle
- **WHEN** an author enters the 60-character subtitle "Wie Agenten, Werkzeuge und Menschen gemeinsam Software bauen" on a Lecture in an editor 900 px wide
- **THEN** the Subtitle field shares its row with Author, grows into the free width of that row and shows the whole text.

### Requirement: Preserve guarded editing and accessible feedback

During Edit lecture, Authoring SHALL request a save when an author moves focus away from a changed ribbon text input, URL input or textarea in the outline editor or inspector. This applies to user-edited values and retains existing typed validation and missing-value semantics. Untouched fields, edits reverted to their starting value, preset previews, programmatic focus loss due to rerender or teardown, and window deactivation SHALL cause no automatic write. Structured list editors, numeric and date inputs, and choices SHALL retain their existing commit triggers. Explicit Save, Save changes and applicable keyboard shortcuts SHALL remain available. A focus departure accompanying an explicit commit of the same draft revision SHALL result in at most one write.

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

### Requirement: Explain constrained input and background setup
Authoring SHALL include numeric bounds and integer/decimal guidance from existing field constraints in both field-help tooltips and accessible descriptions. Constrained text inputs SHALL explain their supported input format. Slide background help SHALL state that the field takes a color, provide a color example, explain that an image or video background is a separate ll.Slide.Background block, and identify the existing prohibition on simultaneous providers. The help SHALL NOT describe a path, a file name or an address of an image as a value. This guidance SHALL NOT change native field identities, validators or export meaning.

#### Scenario: Set a fractional opacity
- **WHEN** an author reads Background opacity help
- **THEN** the help identifies the inclusive 0-to-1 range and explains that 0.35 represents 35% opacity.

#### Scenario: Choose slide background media
- **WHEN** an author reads Slide background help before adding an image or video
- **THEN** the help describes assigning ll.Slide.Background to a separate media block, editing media settings there and clearing the direct color before using that provider.

#### Scenario: Look for a way to type an image
- **WHEN** an author reads Slide background help
- **THEN** the help names a color such as `#e9c46a` as the value and mentions no path or address of an image.

### Requirement: Reach field help from the control itself

Authoring SHALL keep each field's help text, input constraints, current-value explanation and choice descriptions reachable for controls that show no field label. Resting the pointer on a toggle, text chip, segment, gallery option, swatch or alignment position SHALL show its full help after the existing help delay of two seconds. A control without visible text SHALL additionally show its name after about half a second; a control whose visible text already names it SHALL NOT show a separate name stage. For an option of a segmented control, gallery or grid, the help SHALL describe that option. Resting the pointer on a group title SHALL show the help of the group's field, or a short overview where the group holds several fields. Lists and inputs with a visible field label SHALL keep help on that label.

On touch input, a long press SHALL open the help without changing the value. Focus alone SHALL NOT open help; the accessible description of the control SHALL carry the field name and help. The help SHALL cover neither the control it describes nor that field's label, its group title or the tab bar, and SHALL close on Escape, on activation and on a tab change. Authoring SHALL NOT add a separate visible help mark to symbol controls. Opening or closing help SHALL perform no graph query or mutation.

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

#### Scenario: Read the help of a text segment
- **WHEN** an author rests the pointer on the Numbers segment of the Lecture's citation markers for two seconds
- **THEN** no separate name stage repeats the word Numbers, the help describes numeric citation markers, and neither the Citation markers label, its group title nor the tab bar is covered.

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

### Requirement: Document property defaults and reusable DesignProfiles
The user documentation SHALL explain the existing property-specific sources and precedence of export defaults, distinguish them from Start values and native initialization, and provide an actionable procedure for creating and assigning a DesignProfile through the supported extension/native controls. It SHALL reference the existing semantic owners rather than establish a second default-resolution contract. Examples SHALL show a missing local value, a deliberate local override and clearing that override. The guide SHALL explain the current ribbon's limits and SHALL NOT describe its local-value display as a resolved effective-source preview.

#### Scenario: Configure a reusable profile
- **WHEN** an author follows the DesignProfile procedure using the installed extension
- **THEN** the author can create an ll.DesignProfile element, configure a type default, assign its reference to a Lecture, and observe that default on eligible exported content while a local override takes priority.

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

### Requirement: Edit independent document heading numbering

The Lecture and Design profile ribbons SHALL expose an independent Document heading numbering choice under Document. The Contents ribbon SHALL retain its existing footprint and access to presentation chapter numbering.

#### Scenario: Set document numbering independently

- **WHEN** the author changes Document heading numbering to Chapters + sections while presentation chapter numbering is None
- **THEN** the Document tab reflects the saved choice and Contents still shows None for presentation chapter numbering.

### Requirement: Select the style of a Title Slide

Authoring SHALL expose a single Title Slide style control in the existing presentation appearance workflow for a typed Title Slide and a default style control in Design profile. Both controls SHALL expose Plain, Banner and an unset inheritance state. Changing the style SHALL preserve the Slide type, tags and content. Other Slide types and contextually formatted ordinary content SHALL omit the local control. Displaying an unset value, navigating, or changing the Slide type SHALL preserve existing stored settings until the author explicitly edits the style. Clearing a local style SHALL remove only that override.

#### Scenario: Choose a plain title inside a branded Lecture
- **WHEN** an author selects Plain on a Title Slide while its Design profile specifies Banner
- **THEN** the native slide style is saved as Plain and the Title Slide type and Design profile values are preserved

#### Scenario: Clear an override
- **WHEN** an author clears the local style on that same Title Slide
- **THEN** the local value is absent and the existing Design profile setting is available for inheritance

### Requirement: Show Slide references in the outline

Authoring SHALL display each authored Slide's Slide reference, as defined by the suite foundation, as a compact badge such as `S7` in the Slide's inline outline controls. The badge SHALL have the accessible name "Slide reference 7". An established automatic Chapter-start position SHALL appear at its Chapter as a compact Chapter-start slide annotation including its `S<number>`. An unresolved requested or potentially inherited Chapter-start slide SHALL have an unnumbered annotation explaining that the reference could not be established. A confirmed excluded or absent Chapter-start slide SHALL have no annotation. Other content SHALL have no reference badge. When the Lecture or any claimed reference position cannot be determined, Authoring SHALL show no guessed number.

Authoring SHALL refresh references after changes to outline order or graph-owned inputs that affect Chapter-start eligibility. The plugin-local setting "Show slide references" SHALL control both the Slide badges and Chapter annotations and SHALL be enabled by default. Display and refresh SHALL preserve native values.

#### Scenario: Find a reported Slide

- **WHEN** Logseq Lecturer reports an error at Slide S6 "Components" and the author opens that Lecture in Logseq
- **THEN** the Slide titled Components shows the badge S6 and its accessible name is "Slide reference 6"

#### Scenario: Reorder Slides

- **WHEN** the author moves Slide S6 before Slide S2 in a Lecture whose first six positions are authored Slides
- **THEN** the moved Slide shows S2 and the Slides formerly S2 to S5 show S3 to S6, and the graph contains no new or changed property values

#### Scenario: Hide the badges

- **WHEN** the author turns off "Show slide references" in the extension settings
- **THEN** the authored Slide badges and Chapter-start slide annotations are absent and the native graph field values remain unchanged

#### Scenario: Show and remove a Chapter-start annotation

- **WHEN** a Chapter's Presentation roadmap gains an established position at S6, and the author then sets the Chapter-start mode to Off
- **THEN** a Chapter-start slide annotation with reference S6 appears on the Chapter and disappears after the edit. The following authored Slide updates from S7 to S6 without an additional graph write.

#### Scenario: Explain an unresolved opening

- **WHEN** a Chapter requests an automatic opening but an applicable graph input leaves its presence unresolved
- **THEN** a Chapter-start slide annotation appears without an S-number and its accessible description identifies the unresolved input

### Requirement: Separate the ribbon from the element's content

While the ribbon of an element is open in the outline editor, Authoring SHALL close the ribbon with a full-width rule below its last control row. It SHALL leave a gap of at least 12 px between that rule and the first line of the element's content. The separation SHALL be the same for headings, images and ordinary text. It SHALL NOT depend on the content's type size or on a background colour. Authoring SHALL NOT draw an own tinted surface behind the ribbon.

#### Scenario: Open a Slide whose content is ordinary text
- **WHEN** an author opens the ribbon of a Slide whose only content line is the ordinary text "LLM-gestützte Softwareentwicklung"
- **THEN** a rule spans the full width of the ribbon below its last control row, and the text line starts at least 12 px below that rule.

#### Scenario: Change the tab
- **WHEN** the author switches from the Slide tab to the More tab of the same Slide
- **THEN** the rule and the gap stay below the last control row of More, and the content line keeps the same distance to the rule.

### Requirement: Keep ribbon text and targets readable

At Logseq's default font size, ribbon tab labels, group titles, field labels, value words and option texts SHALL render at 12 px or larger. Every pointer target of the ribbon, including each alignment position and the Set per output and Join tools, SHALL measure at least 24 × 24 px. A focus indicator SHALL appear when a control receives focus from the keyboard. It SHALL NOT remain on a tab that the author activated with the pointer. Tab labels and muted texts SHALL keep a contrast of at least 4.5:1 against their background.

The header controls SHALL be compact: the Slide type and Block type segments, the Visibility segments and the header actions SHALL be 24 px high, with pictograms of 14 px and no more horizontal padding than their label or pictogram needs. They SHALL NOT be smaller than the minimum pointer target of 24 × 24 px.

#### Scenario: Read a compact header
- **WHEN** an author opens a Title Slide in an editor 900 px wide
- **THEN** the Standard and Title segments, the four Visibility segments and the header actions are each 24 px high and at least 24 px wide, the pictograms are 14 px, and the header with type, Visibility and value word stays on one line.

#### Scenario: Measure the alignment grid
- **WHEN** an author opens the Slide tab with a fine pointer
- **THEN** each of the nine alignment positions measures at least 24 × 24 px, and the field labels and group titles render at 12 px or larger.

#### Scenario: Activate a tab with the pointer
- **WHEN** an author clicks the Design tab and then presses Tab
- **THEN** the Design tab shows no focus ring after the click, and the next control shows a focus ring after the key press.

### Requirement: Disclose retired inputs without offering them for editing

Authoring SHALL NOT offer a field whose authoring status is retired in a tab, a group, a detail, field search or a compact summary of any ribbon. When the selected element stores a value of a retired field, Authoring SHALL show one notice in the ribbon. The notice SHALL state how many retired values are stored. On request, it SHALL list each one with its field name and stored value. The notice SHALL state that the values are kept and ignored on export, and that they can be removed in Logseq's own property editor. The notice SHALL offer no editing or removal action and SHALL perform no graph write. Opening, refreshing or navigating SHALL NOT remove, convert or rewrite a retired value. An element without stored retired values SHALL show no notice.

#### Scenario: Open a block with a stored custom position
- **WHEN** an author opens a Block that stores the retired Custom block position `left: 2em` and searches for Position
- **THEN** no tab or search result offers Custom block position, the ribbon shows a notice that one retired value is stored, the listed entry names Custom block position with `left: 2em`, and the graph still stores the value after the editor closes.

#### Scenario: Remove a retired value natively
- **WHEN** the author expands the notice of that Block, then deletes the `position` property in Logseq's own property editor and reopens the ribbon
- **THEN** the expanded notice offers no removal action and writes nothing, and after the native deletion the ribbon shows no notice.

### Requirement: Offer the Slide background as a colour

The ribbon of a Slide SHALL offer the Slide background field as a colour control with the label Background color. When a Slide stores a value in that field that is not a colour, the control SHALL show no value, and the ribbon SHALL list the stored value in the notice for stored retired values, with the field's name. Opening, refreshing or navigating SHALL NOT remove or rewrite that value. Choosing a colour in the control SHALL replace it, as an explicit edit of the field.

#### Scenario: Open a Slide with a stored image address
- **WHEN** an author opens a Slide that stores the Slide background `../assets/hall.jpg`
- **THEN** the control Background color shows no value, the notice states that one retired value is stored and lists Slide background with `../assets/hall.jpg`, and the graph still stores the value after the editor closes

#### Scenario: Choose a colour instead
- **WHEN** the author chooses `#20252b` in the control on that Slide
- **THEN** the field stores `#20252b`, and the notice no longer lists the Slide background

#### Scenario: Search for the Contents block image
- **WHEN** an author opens a Contents block that stores the image `../assets/map.png` and searches for Image
- **THEN** no tab or search result offers Contents block image or its position, and the notice lists the stored value

### Requirement: Choose the variant of Slides

The ribbon of a Slide SHALL offer one control Variant with the choices Standard and Inverse in the Design tab, beside the background of the Slide. The control SHALL be offered for a Slide of every type, including a Title Slide. The ribbons of a Lecture and of a Design profile SHALL offer the same control in their Design tab, as the default of their Slides. The ribbons of a Chapter, a Lecture and a Design profile SHALL offer a control Variant with the same choices for the Chapter-start variant, among the settings of the Chapter-start slide, unless the Chapter-start slide is turned off in the same element. Every one of these controls SHALL be marked as applying to the Presentation. No control of either field SHALL be offered for a Group or a Block.

A control without a stored value SHALL show neither choice as stored and SHALL say that the defaults apply, and displaying it SHALL store nothing. Choosing a variant SHALL store only that field and SHALL preserve the element's type, tags, other settings and content. Choosing the stored variant again SHALL remove the stored value.

#### Scenario: Make a Slide inverse
- **WHEN** an author opens the Design tab of a Slide without a stored variant and chooses Inverse
- **THEN** the variant of the Slide is stored as `inverse`, the control shows Inverse with a local-value mark, and the Slide's type, background and content are unchanged

#### Scenario: Return to the default
- **WHEN** an author chooses Inverse again on that Slide
- **THEN** the Slide has no stored variant and the control has no local-value mark

#### Scenario: Open a Title Slide
- **WHEN** an author opens the Design tab of a Title Slide whose style is Banner
- **THEN** the control Variant is offered, and choosing Inverse leaves the style Banner stored

#### Scenario: Make all Slides of a profile inverse
- **WHEN** an author chooses Inverse as Slide variant in the Design tab of a Design profile
- **THEN** the value is stored on the Design profile, and no Lecture or Slide that uses the profile gets a stored value

#### Scenario: Open every Chapter dark
- **WHEN** an author chooses Inverse as Chapter-start variant on a Lecture
- **THEN** the value is stored on the Lecture beside its other Chapter-start settings, and no Chapter gets a stored value

#### Scenario: Open a Block
- **WHEN** an author opens the ribbon of a Block inside a Slide
- **THEN** no control for a variant is offered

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

### Requirement: Choose the date format

The ribbon of a Lecture SHALL offer a control Date format in the Date group of the Lecture tab, after the date mode and its value. The ribbon of a Design profile SHALL offer the same field in its Design tab. The control SHALL list the six formats by an example of today's date in each format, and SHALL apply to both outputs. A control without a stored value SHALL show that a default applies, and displaying it SHALL store nothing. Choosing a format SHALL store only that field; resetting the control SHALL remove the stored value.

#### Scenario: Pick a format by its example
- **WHEN** an author opens the Date group of a Lecture on 14 December 2026 and opens Date format
- **THEN** the choices read "14.12.2026", "2026-12-14", "14. Dezember 2026", "14 December 2026", "Dezember 2026" and "December 2026", and choosing "14 December 2026" stores `long-en`

#### Scenario: Use a custom date text
- **WHEN** the date mode of a Lecture is Custom text
- **THEN** the control Date format is still offered, and its help says that a custom text is shown as typed

#### Scenario: Return to the profile's format
- **WHEN** an author resets Date format on a Lecture whose Design profile sets `numeric`
- **THEN** the Lecture has no stored value, and the control shows that a default applies

### Requirement: Name each layout once

Every layout of direct children SHALL have one name wherever Authoring offers it: in the Layout of a Slide, of a Block or Group, in the document layout and in the layout defaults of a Lecture, Chapter or Design profile. The names SHALL be Flow, Stack, Columns, Rows, **Side by side**, **Top and bottom** and **Centered stack**. A pictogram's name, its tooltip and the word for the current value SHALL use the same name. The stored keys SHALL stay unchanged.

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

### Requirement: Edit the footer texts of the Slides

The ribbons of a Lecture and of a Design profile SHALL offer three one-line text fields, Left, Center and Right, in a group Footer of the Design tab, and SHALL mark them as applying to the Presentation. The help of each field SHALL list the placeholders and the value `{none}` with their meaning.

Authoring SHALL store a footer text as the author typed it, including its braces, and SHALL NOT replace a placeholder. A field without a value SHALL show that a default applies, and displaying it SHALL store nothing. Clearing a field SHALL remove only that field's value.

#### Scenario: Put the author on the left
- **WHEN** an author types `{author}` into Left in the Design tab of a Lecture and leaves the field
- **THEN** the left footer text of the Lecture is stored as `{author}`, Center and Right have no stored value, and the ribbon shows `{author}` after the Lecture is opened again

#### Scenario: Look up the placeholders
- **WHEN** an author opens the help of the Center field
- **THEN** the help lists `{title}`, `{subtitle}`, `{author}`, `{date}`, `{chapter}`, `{slide}`, `{slides}` and `{none}`, each with what it shows

#### Scenario: Return to the default
- **WHEN** an author clears the Left field of a Lecture whose Design profile sets a left text
- **THEN** the Lecture has no stored left text, the field shows that a default applies, and the Design profile's value is unchanged

#### Scenario: Set a footer for several Lectures
- **WHEN** an author types "Institute of Signal Processing" into Left in the Design tab of a Design profile
- **THEN** the text is stored on the Design profile, and no Lecture that uses the profile gets a stored value

### Requirement: Keep the controls of a block available
Authoring SHALL add the Lecturer controls to a block that is opened as its own view, as to any other block, and SHALL keep the Logseq window responsive while it does so. Authoring SHALL change the classes of Logseq's own elements only when the change has an effect. When a read that builds the controls of a block does not answer within its time limit, Authoring SHALL NOT keep "no controls" as the answer for that block. It SHALL repeat the read a bounded number of times, with a growing delay. An error that is not a timeout SHALL be reported and SHALL NOT be repeated automatically.

#### Scenario: Open a Slide as its own view
- **GIVEN** a Slide whose Lecturer fields without a value are hidden, so that Logseq shows the chip "Show hidden properties" for it
- **WHEN** an author opens the Slide as its own view
- **THEN** the Slide shows its Lecturer controls, the window answers input, and no further attribute change is made to the Slide once the controls are shown.

#### Scenario: Logseq is busy loading a long page
- **GIVEN** a block of a Slide whose controls depend on a read of its parent
- **WHEN** the read of the parent does not answer within its time limit because Logseq is loading a long page, and answers again later
- **THEN** the block shows no controls at first, and shows its controls after a later repetition of the read without any change to the graph or to a setting.

#### Scenario: Logseq stays busy
- **GIVEN** a block whose reads keep running into their time limit
- **WHEN** the repetitions are used up
- **THEN** Authoring stops repeating, shows the message "Inline controls paused" with the reason once, and reads the block again, with new repetitions, at the next change of the graph or a setting.

#### Scenario: A read is refused
- **WHEN** a read that builds the controls fails with an error other than a timeout
- **THEN** Authoring reports the error once and does not repeat the read automatically.

### Requirement: Decorate a long page without reading its text
The tag styles SHALL read, for each block with a Lecturer tag, only its UUID, its tags and its Lecturer fields, and not its title, content or other attributes. The values read this way SHALL equal the values of a read of every attribute. On a Lecture page with 700 blocks with Lecturer tags, every block in the window SHALL show its Lecturer controls within 20 seconds after Logseq loads the page and within 10 seconds after the page is opened again.

#### Scenario: Refresh the styles
- **WHEN** the tag styles refresh in a graph with Lecturer tags
- **THEN** they ask Logseq for the attributes `block/uuid`, `block/tags` and the Lecturer fields of the tagged blocks, and for no other attribute.

#### Scenario: Compare the narrow read with a full read
- **GIVEN** a long Lecture page in Logseq 2.0.2 with Slides that have a layout and Blocks that have a Visibility
- **WHEN** the tagged blocks are read once with only these attributes and once with every attribute
- **THEN** both reads return the same blocks with the same tags and the same value of every Lecturer field, and the narrow read is smaller.

#### Scenario: Open a long page
- **GIVEN** a Lecture page with 50 Slides of 13 Blocks each in Logseq 2.0.2, outline mode Automatic
- **WHEN** Logseq loads the page, and when the author opens another page and then this page again
- **THEN** every block in the window shows its Lecturer controls within 20 seconds after the load and within 10 seconds after opening the page again.

### Requirement: Split a shared Caption
Authoring SHALL apply the linked setting rules of "Present one value for both outputs until they differ" to Caption. Both split controls SHALL initially show their effective text. Saving an edit SHALL preserve the other output and remove the shared fallback. Reference fields SHALL be available for either Caption. Across document columns SHALL require a Document Caption.

#### Scenario: Keep a handout caption
- **WHEN** an author splits the shared Caption "Six pairs" and clears the Presentation field
- **THEN** reopening shows a blank Presentation field and "Six pairs" for Document, and Join announces that both will have no caption.

#### Scenario: Keep a short title when joining
- **WHEN** an author joins the Presentation Caption "Pairs" and Document Caption "All possible pairs"
- **THEN** the shared Caption reads "Pairs" and both output fields are absent.

### Requirement: Limit background work on ordinary notes

During Edit lecture, Authoring SHALL scope work to affected blocks, their actual containment and dependent views in the current graph. After discovery, a known unrelated edit or move SHALL cause no full property or tag hierarchy scan, graph-wide style read or compilation, unrelated refresh or graph write. With known definitions, opening an unrelated note SHALL NOT enumerate tagged content. Idle surfaces with no pending work SHALL NOT poll for decorations.

#### Scenario: Edit notes in a teaching graph

- **GIVEN** two Lectures elsewhere in the graph and an already classified note with 50 untagged paragraphs and no dependent surfaces
- **WHEN** an author changes the second paragraph, indents it under the first and moves it back
- **THEN** the plugin leaves the remaining 48 paragraphs alone, performs zero catalogue or hierarchy scans and zero style compilations, and mounts no controls on the note.

#### Scenario: Work without installed definitions

- **GIVEN** a successful discovery found no Lecturer definitions
- **WHEN** the author scrolls a 300-block note and edits ordinary text
- **THEN** no edit or scroll causes a new property catalogue read or a tagged-block query, and no content is written by the plugin.
- **AND** after Install schema and adding a Slide tag, the Slide controls appear without reloading the plugin.

### Requirement: Update affected controls without disrupting native editing

Authoring SHALL preserve native focus, selection, text input and movement during passive refresh. It SHALL NOT capture indentation commands, replay text, commit native drafts, change structure or write a stale model. It SHALL avoid graph-wide restyling for plain edits with unchanged style inputs, update only affected surfaces across views, discard results whose graph, scope or dependencies have changed and recheck incomplete evidence before granting eligibility or committing changes.

#### Scenario: Type within a long Lecture

- **GIVEN** 30 Slides with nine paragraphs each and stable definitions and styles
- **WHEN** an author corrects a spelling mistake in plain text without changing its formatting eligibility or references
- **THEN** the plugin performs no graph-wide style read or compilation and keeps the controls of the other Slides mounted while their hosts remain in view.

#### Scenario: Move content across a Slide boundary

- **GIVEN** a nested code block has no Lecturer tag and no formatting entry outside a Slide
- **WHEN** the author moves its parent under a Slide visible in a sidebar and later moves it back out
- **THEN** the code formatting entry appears and disappears in the affected views without adding a tag or disturbing the native editor on a different note.

#### Scenario: Change a tag while an older read is pending

- **WHEN** an ordinary block becomes a Slide and the earlier ordinary result completes last
- **THEN** the Slide retains its controls, and removing the tag removes controls that no longer apply.

#### Scenario: Continue typing after indenting a paragraph

- **WHEN** Logseq accepts an indent and a typed suffix while a passive refresh completes
- **THEN** Lecturer issues no native text or move command, makes no focus or selection change to the editor and does not restore an earlier string.

#### Scenario: Switch graphs during discovery

- **WHEN** a result for a tagged block in graph A arrives after graph B opens a note with the same numeric block ID
- **THEN** no control, cached eligibility or decoration from A is applied to B.
