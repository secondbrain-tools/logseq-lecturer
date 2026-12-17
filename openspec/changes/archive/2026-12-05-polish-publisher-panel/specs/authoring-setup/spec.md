## ADDED Requirements

### Requirement: Show maintenance outcomes at their action

Setup SHALL show the outcome of Verify stored schema, the hide-empty-only operation, the removal blocker check, Uninstall unused schema and the exact visibility conversion in one or two sentences next to the action that started it. A failure SHALL be shown at the same place with its cause. The full details SHALL remain in the operation report.

Uninstall unused schema SHALL be enabled only while the typed confirmation matches exactly. The exact visibility conversion SHALL be enabled only after a preview in the current graph and while the backup acknowledgment is selected. After a conversion, the acknowledgment SHALL be cleared. After a successful removal, Setup SHALL collapse the removal section and show the result. In a review summary, the backup reminder SHALL precede the confirmation action.

#### Scenario: Check what blocks removal

- **WHEN** the author opens "Remove Publisher from this graph" and chooses "Check what blocks removal" in a graph whose Publisher tags are unused
- **THEN** a sentence next to the button states that no uses were found, how many definitions can be removed and that nothing was deleted

#### Scenario: Guard the removal

- **WHEN** the confirmation field is empty or contains "uninstall"
- **THEN** "Remove unused Publisher tags and fields" is disabled, and typing "UNINSTALL" enables it

#### Scenario: Remove unused definitions

- **WHEN** the author types "UNINSTALL" and removes the unused definitions
- **THEN** the removal section collapses, Setup shows that the unused definitions were removed and that the extension remains installed, and the confirmation field is empty

#### Scenario: Convert legacy values only after a preview

- **WHEN** no visibility preview has run in the current graph
- **THEN** "Apply exact conversions" is disabled even if the backup acknowledgment is selected

### Requirement: Keep the operation report collapsed with a current summary

The panel SHALL show the operation report collapsed by default. The collapsed report SHALL show its title, the latest entry that is not a routine start-up message, and the Copy report and Save report actions. Expanding it SHALL show the history and Clear history. When an operation fails, the panel SHALL expand the report. Routine start-up messages SHALL be shown for the current session but SHALL NOT be added to the persisted history.

#### Scenario: Open the panel

- **WHEN** the author opens the panel after the plugin loaded
- **THEN** the report is collapsed, its summary does not show "Start-value tracking ready", and Copy report and Save report are available

#### Scenario: An operation fails

- **WHEN** applying an invalid style configuration fails
- **THEN** the error is shown under the style editor and the operation report is expanded

#### Scenario: Reload the plugin

- **WHEN** the plugin is loaded twice in the same installation
- **THEN** the persisted history contains no start-up "Ready." entries from either load

### Requirement: Recover from appearance edits

Appearance SHALL group its controls under the headings "In the outline", "Editor styles" and "Style configuration". After Restore shipped styles replaces an edited style configuration, Appearance SHALL offer Undo for the rest of the panel session. Validation errors SHALL be shown under the style editor, with the line and column when the JSON cannot be parsed. Pressing Escape while a text field, text area or select has focus SHALL NOT close the panel.

#### Scenario: Undo a restore

- **WHEN** the author applied a custom style configuration and chooses "Restore shipped styles"
- **THEN** the shipped styles apply, an Undo action is shown, and choosing Undo restores and applies the previous configuration

#### Scenario: Escape in the style editor

- **WHEN** the style editor has focus and the author presses Escape
- **THEN** the panel stays open

#### Scenario: Invalid JSON

- **WHEN** the author applies style text with a missing comma on line 4
- **THEN** a message under the editor names line 4 and the stored styles are unchanged
