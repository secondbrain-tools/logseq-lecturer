## ADDED Requirements

### Requirement: Group desktop slide actions in Publish

The Publish footer SHALL show Preview and Present as split buttons, followed by Generate as the primary action. Each main part SHALL run its default command. Each arrow SHALL open its own menu without starting a command. The Publish menu SHALL provide the same actions and choices, including Open PDF as before. Generate and Present SHALL remain available through the Present menu without a separate footer button.

#### Scenario: Inspect choices before class

- **WHEN** a presenter opens the arrow next to Present
- **THEN** the menu offers Generate and Present and Present existing slides, and neither a generation nor a presentation has started

### Requirement: Choose where Preview opens

Preview SHALL offer Single Window and Browser as mutually exclusive choices and indicate the active preference. Changing the preference SHALL affect subsequent Preview requests without opening, closing or navigating a window. The desktop SHALL remember the choice across restarts and use Single Window when no valid preference exists. Browser SHALL delegate the live address to the default browser. When no usable Chromium is available before launch, Single Window SHALL use Browser for that opening, report the fallback and retain the preference. A rejected browser launch SHALL report a failure.

Both choices SHALL follow the suite foundation requirements Follow preview and Follow direct output in Preview. Neither choice SHALL change the configured presentation frontend or Auto-generate setting.

#### Scenario: Change destination while editing

- **GIVEN** a new desktop profile and a running Preview in Single Window
- **WHEN** the author selects Browser from the Preview arrow
- **THEN** Browser is checked and the existing window stays on its current slide without opening a browser tab
- **AND** after restarting Lecturer, Ctrl+P sends the selected Lecture's live address to the default browser

#### Scenario: Work without Chromium

- **GIVEN** the preference is Single Window and no usable Chromium is installed
- **WHEN** the author requests Preview and the default browser accepts the address
- **THEN** the status explains why Preview opened in Browser and the arrow menu still shows Single Window checked

#### Scenario: Browser rejects the request

- **WHEN** the default browser refuses the Preview address
- **THEN** the desktop reports an opening failure, restores Preview and does not report a successful opening

### Requirement: Reuse the desktop Preview window

In Single Window, each running desktop instance SHALL own at most one dedicated Preview window without browser tabs or an address bar. For the same live target with a valid session, Preview SHALL restore and request foreground focus for that window without reloading the deck, resetting the current slide or fragment, or restarting services. A changed Lecture, output scope, server or invalid session SHALL require a fresh authorized opening before reusing the window. Selecting a different row alone SHALL NOT redirect the window. A failed preparation SHALL leave the previous valid target displayed while it remains available.

The desktop SHALL recognize a closed window and create a replacement on the next request. If ownership or activation cannot be confirmed, it SHALL report the problem and allow retry without opening a duplicate or taking over an unrelated window. Quitting the desktop SHALL release its dedicated Preview window. Preview actions and cleanup SHALL leave detached presentations, speaker windows owned by those presentations, other desktop instances and ordinary browser windows alone.

#### Scenario: Return to the current step

- **GIVEN** a minimized Preview on slide 7 at its second reveal step and a separate presentation on the projector
- **WHEN** the author presses Ctrl+P for the same Lecture
- **THEN** the Preview window is restored at the same step, the desktop requests focus once and the projector still shows its original presentation

#### Scenario: Switch Lectures after a failed export

- **GIVEN** Lecture A is visible and the author checks only Lecture B
- **WHEN** the first Preview of B fails during generation
- **THEN** A remains visible and the desktop reports the failure
- **AND** after correction and a successful retry the same window displays B with B's authorized session and no service binding inherited from A

#### Scenario: Follow an automatic publication

- **GIVEN** the dedicated window shows slide 7
- **WHEN** Auto Generate publishes a changed Presentation with only five slides
- **THEN** the same window shows slide 5 without an additional opening

#### Scenario: Close and reopen

- **GIVEN** the author closed the dedicated window while Lecturer and a detached presentation stayed open
- **WHEN** the author requests Preview twice for the same available Presentation
- **THEN** exactly one replacement window exists and the detached presentation remains open

## MODIFIED Requirements

### Requirement: Explain why a desktop action is unavailable

The main window SHALL disable unavailable commands and show the reason in the action area or beside the unavailable menu choice. Generate needs a Logseq connection and at least one selected item. In Publish, Preview and both Present choices need a connection and exactly one selected Presentation. Preview retains its suite foundation eligibility checks. Only Present existing slides additionally requires already generated slides in the chosen output folder. The Outputs choice SHALL NOT affect the availability of either Present choice. The Present arrow SHALL remain operable when only the existing slides choice is unavailable. The same readiness and busy checks SHALL apply to equivalent menu and keyboard invocations.

#### Scenario: Select two Presentations

- **GIVEN** the Lecturer app is connected and the user selects two Presentations
- **WHEN** the user looks at the action area
- **THEN** Generate is enabled, Preview and Present are disabled, and the action area states that Preview and Present need exactly one Presentation

#### Scenario: Start without a Logseq connection

- **WHEN** the main window opens while Logseq's HTTP API is unreachable
- **THEN** Generate, Preview and Present are disabled, the action area states that Logseq is not connected, and the Lecture list explains how to connect instead of appearing empty

#### Scenario: Select a Presentation that was never generated

- **GIVEN** the Lecturer app is connected and the output folder holds no generation of "Lecture 3"
- **WHEN** the user selects only "Lecture 3"
- **THEN** Preview and Present are enabled and the Present menu disables only Present existing slides with the reason "No slides yet. Use Present."

#### Scenario: Present after making handouts

- **GIVEN** the slides of "Lecture 3" were generated earlier and the user has since chosen the Outputs option "PDF only"
- **WHEN** the user selects only "Lecture 3"
- **THEN** both Present choices are enabled

### Requirement: Operate the main window from the keyboard

The main window SHALL offer keyboard shortcuts for Generate, Preview, Present, Open PDF, Refresh from Logseq, Settings and the Lecture search, SHALL show them in its menus and in Help › Keyboard shortcuts, and SHALL move keyboard focus in the visual order of its controls. Every control that opens a menu or dialog, including the status indicators and both split button arrows, SHALL accept keyboard focus. Users SHALL be able to open, navigate, select and dismiss both menus by keyboard. The focused row of a list and the selected choice of a segmented control SHALL be marked with a contrast of at least 3:1 against their surroundings. The Lecture list SHALL support selecting a range of rows with the Shift key.

Ctrl+P SHALL invoke Preview with the remembered destination. Ctrl+Shift+P and Ctrl+Shift+Enter SHALL invoke the default Present command exactly once. Ctrl+Enter SHALL continue to invoke Generate.

#### Scenario: Generate without the mouse

- **GIVEN** the main window has just opened and is connected
- **WHEN** the user types part of a Presentation title, selects it with the arrow and space keys, and presses the Generate shortcut
- **THEN** Generate starts for that Presentation without any mouse action

#### Scenario: Select a range of Presentations

- **GIVEN** the Lecture list shows eight Presentations and none is checked
- **WHEN** the user checks the second row and then Shift-clicks the fifth row
- **THEN** rows two to five are checked and the count reads "4 of 8 selected"

#### Scenario: Present with Caps Lock on

- **GIVEN** Caps Lock is on and one generated Presentation is selected
- **WHEN** the user presses Ctrl+P
- **THEN** Preview starts and Present does not

#### Scenario: Select a destination without a mouse

- **WHEN** an author tabs to the Preview arrow, opens the menu, selects Browser with the arrow keys and confirms with Enter
- **THEN** the menu closes with Browser checked and no export starts until the author invokes Preview or Generate

#### Scenario: Use either presentation shortcut

- **GIVEN** one changed Presentation is checked
- **WHEN** a presenter uses either Ctrl+Shift+P or Ctrl+Shift+Enter
- **THEN** the Log shows one incremental slide check followed by one Present opening after success

### Requirement: Explain desktop controls in tooltips

When the pointer rests on, or keyboard focus moves to, a main-window control whose label alone does not explain its effect, the desktop application SHALL show a short tooltip that states the effect and, where one exists, the keyboard shortcut. The tooltip of a disabled Generate, Preview, Present, Generate and Present or Open PDF control SHALL state why the action is unavailable. The Preview tooltip SHALL identify the selected destination. The Present tooltip SHALL explain the incremental update before opening. Each arrow SHALL describe its own choices. Tooltips SHALL NOT be the only place for information that the user needs to proceed.

#### Scenario: Rest on a disabled Preview

- **GIVEN** the Lecturer app is connected and the user selects two Presentations
- **WHEN** the pointer rests on the disabled Preview button
- **THEN** a tooltip reads "Preview and Present need exactly one Presentation." and disappears when the pointer leaves the button

#### Scenario: Rest on the Auto-generate switch

- **WHEN** the pointer rests on the switch "Auto-generate on change"
- **THEN** a tooltip states that the selected Lectures are generated again when they change in Logseq and that the switch is remembered for the next start

#### Scenario: Move focus to the Auto-generate switch

- **WHEN** the user moves keyboard focus to the switch "Auto-generate on change" with the Tab key
- **THEN** the same tooltip appears after the usual delay and disappears when focus moves on

#### Scenario: Check what Present will do

- **WHEN** the user focuses the enabled Present main button
- **THEN** the tooltip explains that the slides are updated if necessary before opening and shows Ctrl+Shift+P

### Requirement: Present the generated slides

Present existing slides SHALL open the latest completed slides for the selected Presentation without generation. The Publish menu choice SHALL use the checked Presentation and committed output folder. The Artifacts button, Return and double-click on a row with slides SHALL use that artifact's identity and output scope independently of the Publish selection. Both paths SHALL report start, outcome and failures in the status line and Log. For slides recorded as out of date, the desktop SHALL warn and offer Generate and Present for that same Presentation, explaining when it cannot run.

#### Scenario: Present out-of-date slides

- **GIVEN** the latest generation of "Lecture 3" records its slides as out of date
- **WHEN** the user chooses Present existing slides for "Lecture 3"
- **THEN** the slides open and the status line states that the slides are out of date and offers Generate and Present

#### Scenario: Present from the Artifacts tab

- **GIVEN** Publish has "Lecture 4" checked
- **WHEN** the user activates "Lecture 3" with Return in Artifacts
- **THEN** the status line reads "Opening the presentation…", the Log gains a "Present" section, and the Publish actions stay disabled until opening finishes
- **AND** the app opens "Lecture 3" without generating either Lecture and any stale-slide recovery refers to "Lecture 3"

### Requirement: Generate and present one Presentation

The main window SHALL make Generate and Present the default Present command in Publish for exactly one selected Presentation. It SHALL run an incremental generation of that Presentation's slides only, writing new slides only when the Presentation changed, and SHALL open the result through the presentation frontend on success. It SHALL keep the requested Lecture and output scope fixed throughout the operation and leave the user's Outputs selection unchanged. While generating, it SHALL show progress and offer Cancel like Generate. When generation fails, is cancelled or reports errors, it SHALL NOT present and SHALL report the outcome like Generate. Any available previous slides SHALL remain accessible by explicit choice. Generate SHALL stay the window's primary action.

#### Scenario: Present a never-generated Presentation

- **GIVEN** the output folder holds no generation of "Lecture 3"
- **WHEN** the user selects only "Lecture 3" and presses the main Present button
- **THEN** the slides of "Lecture 3" are generated and then presented, and the Log shows the generation followed by the Present section

#### Scenario: Present an unchanged Presentation

- **GIVEN** the slides of "Lecture 3" are up to date and "Lecture 3" did not change in Logseq
- **WHEN** the user chooses Generate and Present
- **THEN** no new generation is committed, the Log states "Lecture unchanged", and the slides are presented

#### Scenario: Generation fails before presenting

- **WHEN** the user chooses Generate and Present and the generation fails
- **THEN** no presentation opens and the main window reports the failure as for Generate

#### Scenario: Recover without silently presenting old slides

- **GIVEN** a previous successful export of "Lecture 3" and Outputs set to PDF only
- **WHEN** the presenter presses Present and cancels the slides update before publication
- **THEN** no presentation opens and Outputs still reads PDF only
- **AND** choosing Present existing slides opens the earlier slides without another generation
