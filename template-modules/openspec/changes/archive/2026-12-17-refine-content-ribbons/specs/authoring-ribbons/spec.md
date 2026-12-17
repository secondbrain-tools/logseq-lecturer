# Delta: authoring-ribbons

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Retain output exclusion and Publication compatibility
Authoring SHALL omit Publication's ordinary visibility selector from header, ribbon settings and field search, retaining Outputs as the normal target configuration. It SHALL preserve and disclose any existing non-Always Publication visibility through a read-only notice with an existing inspection/reset recovery route. Publishing SHALL retain its packaged visibility/default contracts, including absence of ordinary ancestor-field inheritance, subtree exclusion, disabled output handling and explicitly configured template/Lecturer defaults. Removing the selector SHALL NOT silently migrate or disregard stored Publication visibility.

Authoring SHALL present Outputs as two toggles, one marked with the presentation pictogram and one with the document pictogram, each named by its output in its accessible name and tooltip, with the current selection shown as a value word. Without a local value, both toggles SHALL show the normal fallback of both outputs in the neutral form, and nothing SHALL be stored. Activating a toggle SHALL store the resulting set of outputs. Authoring SHALL NOT offer No outputs, and it SHALL NOT allow the last output that is on to be turned off. When Outputs stores the existing exclusive value No outputs, Authoring SHALL show neither output as on, SHALL disclose the stored value in a notice with Reset, and SHALL preserve the value until an explicit edit or reset.

#### Scenario: Open a new Publication
- **WHEN** an author opens a Publication without stored visibility
- **THEN** Outputs remains available and no visibility selector or Inherit choice is offered.

#### Scenario: Inspect an existing restricted Publication
- **WHEN** an author opens a Publication whose stored visibility is Hidden
- **THEN** the editor warns that an existing visibility value restricts export and provides its inspection/reset route; opening or dismissing the notice preserves that value.

#### Scenario: A child cannot restore an excluded branch
- **WHEN** a Slide is Hidden and a child has explicit Always, or the requested Publication output is disabled
- **THEN** the existing packaged planning path excludes that branch or output rather than rendering the child because its selector says Always.

#### Scenario: Produce only the presentation
- **WHEN** an author opens a Publication without stored Outputs and activates the Document toggle
- **THEN** both toggles first show the neutral fallback with the value word for both outputs, and the activation stores Outputs as Presentation only; the Presentation toggle then cannot be turned off, and no No outputs choice is offered.

#### Scenario: Open a Publication that stores No outputs
- **WHEN** an author opens a Publication whose Outputs stores No outputs and closes the editor unchanged
- **THEN** neither toggle shows an output as on, a notice names the stored No outputs value and offers Reset, and the value is still stored.

### Requirement: Give settings one discoverable task-oriented home
Authoring SHALL assign every eligible non-header field one primary tab and coherent task group, shared by the outline editor, inspector, field search and local-value indicators. It SHALL remove the separate shortcut row for opening existing settings, while retaining distinct save/discard, search, preset and necessary delegated editing operations. Each of these operations SHALL be offered once per editor. It SHALL group by the author's task. No tab of a Slide, Group or Block SHALL be named after an output; the output that a setting applies to SHALL be shown by the output mark defined in "Present one value for both outputs until they differ". A retired field has no home under "Disclose retired inputs without offering them for editing".

For a Slide, Authoring SHALL offer the tabs Slide, Design, Animation and More in this order. The Slide tab SHALL hold the layout and alignment of the Slide's children and the visible slide elements. For a Group or Block, Authoring SHALL offer Layout, Design, Animation and More in this relative order and SHALL place the element's applicable Table, Image, Video, Code and Diagram tasks before Animation. Design SHALL hold view and tone, a Slide's background and frame, block surface, text treatment and spacing. A figure caption and its reference fields SHALL have their home in the element's media or Table task; on an element without such a task they SHALL have their home in More. More SHALL hold the less common settings of the element: document page flow, a Slide's inclusion in contents lists, source lists on a Slide and a fixed font size.

For a Publication, Authoring SHALL offer the tabs Publication, Design, Document, Contents, Sources and Composition in this order, omitting a tab without applicable fields. The Publication tab SHALL hold Outputs, Structure, Date and the title page metadata. Design SHALL hold the Design profile reference, the font scale, the content and layout defaults and the presentation transition. A DesignProfile SHALL place its content and layout defaults and its presentation transition in Design as well. Neither a Publication nor a DesignProfile SHALL offer a Defaults, Animation or More tab. The reorganization SHALL preserve native field identities, stored values and export meaning.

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

#### Scenario: Open a Publication
- **WHEN** an author opens a Publication that stores a font scale, a default block view and Auto-Animate
- **THEN** the tabs are Publication, Design, Document, Contents, Sources and Composition; Design carries the local-value mark and holds the Design profile, Font scale, the default block view and Auto-Animate; and no Defaults, Animation or More tab is offered.

### Requirement: Match the control form to the kind of value

Authoring SHALL present a ribbon or header choice in a form that shows its options and its state without opening a list:

- a yes/no field as a toggle, using a symbol where a common pictogram exists and a short text chip otherwise;
- a field with two to five choices as a segmented control;
- a number field that allows at most five integer values as a segmented control of those values;
- the layout of direct children as a gallery of pictograms, with the current value shown as a word;
- horizontal and vertical placement together as one alignment grid of nine positions, with a separate stretch option per axis;
- tone as a row of swatches, each named in its accessible name and tooltip, with the current tone shown as a word.

Slide type and Visibility SHALL be segmented controls in the header, with the current Visibility shown as a word. Publication Structure SHALL be a segmented control of two pictograms, flat slides and chapters, with the current value shown as a word. The Publication Date SHALL be a segmented control labelled Auto, Date, Text and None for the existing choices Generated, Custom, Custom label and None, followed on the same line by the date input or the text input that the selected choice requires. A Design profile reference SHALL show the title of the assigned DesignProfile, or None, together with an action named Choose that opens the existing reference editing. Block type, longer choice lists, text, lengths, other numbers, colours and other references SHALL keep list or input controls. Ribbon labels of choices MAY differ from the field's native choice labels; field search and accessible names SHALL retain the native field name.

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
- **WHEN** an author opens the Publication's Design tab without a local Auto-Animate value and activates the Auto-Animate toggle
- **THEN** the toggle first shows an empty state mark with the neutral fallback, and after the activation it shows a filled state mark and a local-value mark while its border style alone does not carry the state.

#### Scenario: Choose a fixed date
- **WHEN** an author activates Date in the Publication's Date control and enters 27.10.2026
- **THEN** the existing date choice Custom is stored, the date input stands on the same line as the segments, and field search still finds the field by its native name.

#### Scenario: Set two document columns
- **WHEN** an author activates 2 in the Columns control of a Slide's page flow
- **THEN** the existing document columns field stores 2, and activating 2 again removes the local value.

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

#### Scenario: Write a long subtitle
- **WHEN** an author enters the 60-character subtitle "Wie Agenten, Werkzeuge und Menschen gemeinsam Software bauen" on a Publication in an editor 900 px wide
- **THEN** the Subtitle field shares its row with Author, grows into the free width of that row and shows the whole text.

#### Scenario: Edit in a narrow nested outline
- **WHEN** indentation leaves 440 px for the Slide tab
- **THEN** the Align column moves below Layout and Show as a whole, its grid and stretch options stay together, the tab bar stays on one line, and no control is clipped, loses focus or is hidden by a fixed-height container.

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
- **WHEN** an author rests the pointer on the Numbers segment of the Publication's citation markers for two seconds
- **THEN** no separate name stage repeats the word Numbers, the help describes numeric citation markers, and neither the Citation markers label, its group title nor the tab bar is covered.
