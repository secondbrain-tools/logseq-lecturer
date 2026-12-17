# Delta: suite-distribution

## ADDED Requirements

### Requirement: Render desktop text with the packaged typefaces

Started from the AppImage or a development environment created with the project's tooling, the desktop application SHALL render interface text anti-aliased in the packaged DejaVu Sans and fixed-width text in DejaVu Sans Mono, with real bold faces. It SHALL NOT copy font files into the user's home directory or rebuild the user's font cache. Installed qualification SHALL reject an AppImage whose embedded Tk cannot render anti-aliased fonts.

#### Scenario: Start the AppImage on a host without DejaVu

- **GIVEN** a Linux host whose font configuration contains no DejaVu family and whose user font directory is empty
- **WHEN** the operator starts the mounted AppImage
- **THEN** the main window's labels and buttons are drawn anti-aliased in DejaVu Sans and the Log tab uses DejaVu Sans Mono
- **AND** the user font directory is still empty after the application closes

#### Scenario: Reject an AppImage with a bitmap-only Tk

- **WHEN** installed qualification runs an AppImage whose embedded Tk uses the X11 core font system
- **THEN** qualification fails, names the font system it found, and writes no passing receipt

### Requirement: Present desktop windows in one visual style

The main window, the Artifacts view, the Problems tab, the Settings dialog and the other dialogs of the desktop application SHALL use the application's own Tk theme. Equivalent controls, such as buttons, check boxes, lists, group frames and status indicators, SHALL have the same appearance and behavior in every window. A status indicator SHALL state its current state in its text and SHALL NOT rely on colour alone.

#### Scenario: Open Settings from the main window

- **WHEN** the user opens Settings from the main window
- **THEN** the Save and Cancel buttons and the check boxes of the Settings dialog look the same as the buttons and check boxes of the main window

#### Scenario: Read the preview server state without colour

- **GIVEN** the preview server is stopped
- **WHEN** the user opens Preview for a Presentation from the main window
- **THEN** the text of the preview server indicator changes from a stopped state to a running state, in addition to any change of colour

### Requirement: Explain why a desktop action is unavailable

The main window SHALL disable Generate, Preview and Present while they cannot start and SHALL show the reason next to them. Generate needs a connection to Logseq and at least one selected item. Preview and Present need exactly one selected Presentation. Enabled actions SHALL keep their current behavior.

#### Scenario: Select two Presentations

- **GIVEN** the Lecturer app is connected and the user selects two Presentations
- **WHEN** the user looks at the action area
- **THEN** Generate is enabled, Preview and Present are disabled, and the action area states that Preview and Present need exactly one Presentation

#### Scenario: Start without a Logseq connection

- **WHEN** the main window opens while Logseq's HTTP API is unreachable
- **THEN** Generate, Preview and Present are disabled, the action area states that Logseq is not connected, and the publication list explains how to connect instead of appearing empty

### Requirement: Report the outcome of a desktop generation

After Generate completes or fails, the main window SHALL state the outcome, the completion time and the number of reported problems without opening a modal dialog. The Problems tab label SHALL show the number of problems of the latest run. The Log SHALL keep earlier runs, separated by a timestamped heading.

#### Scenario: Generate with warnings

- **WHEN** a Generate run for one Presentation completes with two warnings
- **THEN** the main window states that the run completed, its time and "2 problems", the Problems tab is labelled "Problems (2)", and the Log still contains the messages of the previous run above the new run's heading

### Requirement: Operate the main window from the keyboard

The main window SHALL offer keyboard shortcuts for Generate, Refresh from Logseq, Settings and the publication search, SHALL show them in its menus, and SHALL move keyboard focus in the visual order of its controls. Every control that opens a menu or dialog, including the status indicators, SHALL accept keyboard focus.

#### Scenario: Generate without the mouse

- **GIVEN** the main window has just opened and is connected
- **WHEN** the user types part of a Presentation title, selects it with the arrow and space keys, and presses the Generate shortcut
- **THEN** Generate starts for that Presentation without any mouse action

### Requirement: Keep the chosen output folder when saving Settings

The output folder chosen in the main window SHALL remain selected when the user saves Settings. The Settings value SHALL act as the default output folder, used when the main window has no chosen folder.

#### Scenario: Save another Settings change

- **GIVEN** the default output folder is `builds` and the user chose `~/lectures/out` in the main window
- **WHEN** the user changes the Logseq token in Settings and saves
- **THEN** the main window still shows `~/lectures/out` and the next Generate writes there

### Requirement: Explain desktop controls in tooltips

When the pointer rests on a main-window control whose label alone does not explain its effect, the desktop application SHALL show a short tooltip that states the effect and, where one exists, the keyboard shortcut. The tooltip of a disabled Generate, Preview, Present or Open PDF action SHALL state why the action is unavailable. Tooltips SHALL NOT be the only place for information that the user needs to proceed.

#### Scenario: Rest on a disabled Preview

- **GIVEN** the Lecturer app is connected and the user selects two Presentations
- **WHEN** the pointer rests on the disabled Preview button
- **THEN** a tooltip reads "Preview and Present need exactly one Presentation." and disappears when the pointer leaves the button

#### Scenario: Rest on the Auto-generate switch

- **WHEN** the pointer rests on the switch "Auto-generate on change"
- **THEN** a tooltip states that the selected Publications are generated again when they change in Logseq and that the switch is remembered for the next start

### Requirement: Remember the Auto-generate switch

The desktop application SHALL remember whether the user turned the Auto-generate switch on or off and SHALL restore that choice in the next session. A remembered "on" SHALL take effect once Generate is ready, so that no automatic generation starts without a connection, a selection and an output folder. Closing the application SHALL NOT change the remembered choice.

#### Scenario: Restart with Auto-generate on

- **GIVEN** the user turned on "Auto-generate on change" for a selected Presentation and closed the Lecturer app
- **WHEN** the user starts the Lecturer app again and the connection to Logseq and the selection are restored
- **THEN** the switch is on and its status reads "Watching for changes"

#### Scenario: Restart with Auto-generate off

- **GIVEN** the user turned the switch off before closing the Lecturer app
- **WHEN** the user starts the Lecturer app again
- **THEN** the switch stays off after the connection and the selection are restored

