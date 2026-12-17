## MODIFIED Requirements

### Requirement: Match the control form to the kind of value

Authoring SHALL present a ribbon or header choice in a form that shows its options and its state without opening a list:

- a yes/no field as a toggle, using a symbol where a common pictogram exists and a short text chip otherwise;
- a field with two to five choices as a segmented control;
- a number field that allows at most five integer values as a segmented control of those values;
- the layout of direct children as a gallery of pictograms, with the current value shown as a word;
- horizontal and vertical placement together as one alignment grid of nine positions, with a separate stretch option per axis;
- Tone as two rows of coloured SVG buttons in the order of the two groups in block-tones, without visible group titles or individual captions. The control SHALL show the current Tone as a word, provide each button's accessible name and tooltip, distinguish hover, focus and local selection, and support arrow navigation within and between rows and Tab to leave. Both rows SHALL remain reachable at narrow widths without covering adjacent controls in either editor. Light, dark and forced-colour modes SHALL preserve the symbols and local state without relying on hue.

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

#### Scenario: Choose and clear a teaching Tone
- **WHEN** an author opens an unset Tone in the inspector and activates the pencil in the second row
- **THEN** the caption reads Exercise, the pencil shows a local selection and activating it again clears only that Tone.

#### Scenario: Navigate by shape and name
- **WHEN** an author uses the keyboard in the narrow outline in forced colours to move from Info to the second row and focus Solution
- **THEN** the key is visible with a focus outline, its accessible name identifies Solution, the saved value is unchanged and Tab leaves the control.
