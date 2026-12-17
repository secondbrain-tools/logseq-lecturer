## MODIFIED Requirements

### Requirement: Explain why a desktop action is unavailable

The main window SHALL disable Generate, Preview, Present and Generate and Present while they cannot start and SHALL show the reason next to them. Generate needs a connection to Logseq and at least one selected item. Preview and Generate and Present need exactly one selected Presentation. Present needs exactly one selected Presentation whose slides were generated in the chosen output folder; the Outputs choice SHALL NOT affect Present. Enabled actions SHALL keep their current behavior.

#### Scenario: Select two Presentations

- **GIVEN** the Lecturer app is connected and the user selects two Presentations
- **WHEN** the user looks at the action area
- **THEN** Generate is enabled, Preview and Present are disabled, and the action area states that Preview and Present need exactly one Presentation

#### Scenario: Start without a Logseq connection

- **WHEN** the main window opens while Logseq's HTTP API is unreachable
- **THEN** Generate, Preview and Present are disabled, the action area states that Logseq is not connected, and the publication list explains how to connect instead of appearing empty

#### Scenario: Select a Presentation that was never generated

- **GIVEN** the Lecturer app is connected and the output folder holds no generation of "Lecture 3"
- **WHEN** the user selects only "Lecture 3"
- **THEN** Present is disabled with the reason "No slides yet. Use Generate and Present.", and Preview and Generate and Present are enabled

#### Scenario: Present after making handouts

- **GIVEN** the slides of "Lecture 3" were generated earlier and the user has since chosen the Outputs option "PDF only"
- **WHEN** the user selects only "Lecture 3"
- **THEN** Present is enabled

### Requirement: Report the outcome of a desktop generation

After Generate completes or fails, the main window SHALL state the outcome, the completion time and the number of reported problems without opening a modal dialog, and SHALL offer the next step: Show problems when problems were reported, Show Log when the run failed. A failure SHALL be stated as a sentence that names the cause in interface words; technical details SHALL stay in the Log. The Problems tab label SHALL show the number of problems of the latest run, and after a run that failed before it reported problems, the Problems tab SHALL say so instead of keeping an earlier run's list. The Log SHALL keep earlier runs, separated by a timestamped heading, and SHALL end each run's section with its outcome.

#### Scenario: Generate with warnings

- **WHEN** a Generate run for one Presentation completes with two warnings
- **THEN** the main window states that the run completed, its time and "2 problems", the Problems tab is labelled "Problems (2)", and the Log still contains the messages of the previous run above the new run's heading

#### Scenario: Generate fails after an earlier run with problems

- **GIVEN** the previous run reported two problems
- **WHEN** the next Generate run fails because the Typst compiler exits with an error
- **THEN** the main window states that generation failed and offers Show Log, the Problems tab is labelled "Problems" and states that the run failed before problems were reported, and the Log section of the run ends with "Failed at" and the time

### Requirement: Operate the main window from the keyboard

The main window SHALL offer keyboard shortcuts for Generate, Preview, Present, Open PDF, Refresh from Logseq, Settings and the publication search, SHALL show them in its menus and in Help › Keyboard shortcuts, and SHALL move keyboard focus in the visual order of its controls. Every control that opens a menu or dialog, including the status indicators, SHALL accept keyboard focus. The focused row of a list and the selected choice of a segmented control SHALL be marked with a contrast of at least 3:1 against their surroundings. The Publication list SHALL support selecting a range of rows with the Shift key.

#### Scenario: Generate without the mouse

- **GIVEN** the main window has just opened and is connected
- **WHEN** the user types part of a Presentation title, selects it with the arrow and space keys, and presses the Generate shortcut
- **THEN** Generate starts for that Presentation without any mouse action

#### Scenario: Select a range of Presentations

- **GIVEN** the Publication list shows eight Presentations and none is checked
- **WHEN** the user checks the second row and then Shift-clicks the fifth row
- **THEN** rows two to five are checked and the count reads "4 of 8 selected"

#### Scenario: Present with Caps Lock on

- **GIVEN** Caps Lock is on and one generated Presentation is selected
- **WHEN** the user presses Ctrl+P
- **THEN** Preview starts and Present does not

### Requirement: Explain desktop controls in tooltips

When the pointer rests on, or keyboard focus moves to, a main-window control whose label alone does not explain its effect, the desktop application SHALL show a short tooltip that states the effect and, where one exists, the keyboard shortcut. The tooltip of a disabled Generate, Preview, Present, Generate and Present or Open PDF action SHALL state why the action is unavailable. Tooltips SHALL NOT be the only place for information that the user needs to proceed.

#### Scenario: Rest on a disabled Preview

- **GIVEN** the Lecturer app is connected and the user selects two Presentations
- **WHEN** the pointer rests on the disabled Preview button
- **THEN** a tooltip reads "Preview and Present need exactly one Presentation." and disappears when the pointer leaves the button

#### Scenario: Rest on the Auto-generate switch

- **WHEN** the pointer rests on the switch "Auto-generate on change"
- **THEN** a tooltip states that the selected Publications are generated again when they change in Logseq and that the switch is remembered for the next start

#### Scenario: Move focus to the Auto-generate switch

- **WHEN** the user moves keyboard focus to the switch "Auto-generate on change" with the Tab key
- **THEN** the same tooltip appears after the usual delay and disappears when focus moves on

## ADDED Requirements

### Requirement: Report automatic generations

After each automatic generation started by "Auto-generate on change", the main window SHALL add a timestamped Log section with the run's steps and outcome and SHALL show the run's problems in the Problems tab with their number. After an automatic generation fails, the main window SHALL state next to the switch that the latest automatic update failed and when, with a way to the Log, until a later automatic generation succeeds or the switch is turned off.

#### Scenario: An automatic generation fails

- **GIVEN** "Auto-generate on change" is on for "Lecture 3"
- **WHEN** the user edits "Lecture 3" in Logseq and the automatic generation fails
- **THEN** the switch status reads "Last update failed at" and the time, a Show Log action is offered, and the Log contains an "Auto-generate" section that ends with the failure

#### Scenario: An automatic generation reports problems

- **GIVEN** "Auto-generate on change" is on for "Lecture 3"
- **WHEN** an automatic generation completes with two warnings
- **THEN** the Problems tab is labelled "Problems (2)" and the switch status reads "Watching for changes"

### Requirement: Present the generated slides

Present SHALL show the slides of the latest generation of the selected Presentation, from the Publish tab and from the Artifacts tab alike, and SHALL report its start, outcome and failures in the status line and the Log in both places. When those slides are recorded as out of date, the main window SHALL say so when presenting and SHALL offer Generate and Present.

#### Scenario: Present out-of-date slides

- **GIVEN** the latest generation of "Lecture 3" records its slides as out of date
- **WHEN** the user presents "Lecture 3"
- **THEN** the slides open and the status line states that the slides are out of date and offers Generate and Present

#### Scenario: Present from the Artifacts tab

- **WHEN** the user presents "Lecture 3" from the Artifacts tab
- **THEN** the status line reads "Opening the presentation…", the Log gains a "Present" section, and the Publish actions stay disabled until the presentation opened

### Requirement: Generate and present one Presentation

The main window SHALL offer Generate and Present for exactly one selected Presentation. It SHALL run an incremental generation of the Presentation's slides, which writes new slides only when the Presentation changed, and SHALL present the result when that generation succeeds. While it runs, it SHALL show its progress and offer Cancel like Generate. When the generation fails, is cancelled or reports errors, it SHALL NOT present and SHALL report the outcome like Generate. Generate SHALL stay the window's primary action.

#### Scenario: Present a never-generated Presentation

- **GIVEN** the output folder holds no generation of "Lecture 3"
- **WHEN** the user selects only "Lecture 3" and chooses Generate and Present
- **THEN** the slides of "Lecture 3" are generated and then presented, and the Log shows the generation followed by the Present section

#### Scenario: Present an unchanged Presentation

- **GIVEN** the slides of "Lecture 3" are up to date and "Lecture 3" did not change in Logseq
- **WHEN** the user chooses Generate and Present
- **THEN** no new generation is committed, the Log states "Publication unchanged", and the slides are presented

#### Scenario: Generation fails before presenting

- **WHEN** the user chooses Generate and Present and the generation fails
- **THEN** no presentation opens and the main window reports the failure as for Generate

### Requirement: Commit the output folder deliberately

Text typed into the main window's Output folder field SHALL take effect only when the user presses Return, leaves the field or chooses a folder with Change…; until then generation, Auto-generate and Preview SHALL use the previous folder. A folder that does not exist SHALL be created only after the user confirms it. The field SHALL show the folder as an absolute path, with the home directory abbreviated as `~`.

#### Scenario: Type a folder while Auto-generate is on

- **GIVEN** "Auto-generate on change" is on and the output folder is `~/lectures/out`
- **WHEN** the user types `~/lectures/new` into the field without pressing Return
- **THEN** no automatic generation uses a partly typed folder, and after Return the next generation writes to `~/lectures/new`

#### Scenario: Commit a folder that does not exist

- **WHEN** the user enters a folder that does not exist and presses Return
- **THEN** the main window asks whether to create it, and declining keeps the previous folder

### Requirement: Keep the configuration banner current

The configuration banner SHALL name each configuration issue in interface words, including the setting and the value used for the session, and SHALL lead from each issue to its Settings page. After the user saves Settings, the main window SHALL validate the configuration again and SHALL update or remove the banner. The user SHALL be able to dismiss the banner for the current session; the issues SHALL stay in the Log.

#### Scenario: Fix the issue in Settings

- **GIVEN** the main window shows the banner for an invalid Output folder setting
- **WHEN** the user corrects the default output folder in Settings and saves
- **THEN** the banner disappears without restarting the application

#### Scenario: Dismiss the banner

- **WHEN** the user dismisses the banner
- **THEN** the banner is hidden until the next start and the Log still lists the issue

### Requirement: Show the state of each Publication

Each row of the main window's Publication list SHALL show the recorded state of the Publication's latest generation in the chosen output folder: "up to date", "out of date" or "not generated" for its slides and PDF. After a run in the current session, the row SHALL also show the number of problems that the run reported for that Publication. The state SHALL be text, not colour alone.

#### Scenario: Rows after a run

- **GIVEN** "Lecture 2" was generated earlier and is up to date, "Lecture 3" was never generated
- **WHEN** the user generates "Lecture 2" and the run reports one warning for it
- **THEN** the row of "Lecture 2" reads "up to date · 1 problem" and the row of "Lecture 3" reads "not generated"
