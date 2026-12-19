# Suite distribution

## Purpose

Deliver coordinated, candidate-bound packages and a usable desktop application with recoverable configuration errors. Product acceptance is distinct from per-release platform qualification and publication.

## Requirements

### Requirement: Qualify the exact component pair
Distribution SHALL bind the plugin ZIP, Lecturer wheel, source archive and AppImage to one candidate before installed/native qualification.

#### Scenario: Guard an invalid transition
- **WHEN** An artifact changes after qualification
- **THEN** the release checker rejects stale receipts

### Requirement: Resolve unavailable legacy template default
Logseq Lecturer SHALL use its packaged artifacts when the saved relative template-modules default is unavailable, without modifying user settings or hiding errors for explicit custom roots.

#### Scenario: Launch an installed app from an unrelated directory
- **WHEN** saved settings contain the unavailable legacy default
- **THEN** GUI runtime discovery uses packaged artifacts and startup succeeds

### Requirement: Recover GUI startup from configuration errors
The desktop GUI SHALL open with visible diagnostics and session defaults when saved YAML, endpoint settings or template catalogs are invalid. It SHALL preserve the original settings file until an explicit save.

#### Scenario: Broken saved YAML
- **WHEN** the desktop application starts with malformed YAML
- **THEN** a usable main window appears with an issue notice and details in Log

### Requirement: Distribute the reviewed public catalog

Distribution SHALL ship Suite Default, the `default` Theme and their required dependency closure as built-in artifacts. Additional Templates, Themes, Reveal extensions and other catalog artifacts SHALL be included only through the reviewed public inventory. The inventory SHALL identify the approved artifacts and files in the repository-root `template-modules/` source catalog. The release gate SHALL reject a missing required artifact, a missing declared file, or an unexpected catalog artifact or file in the release source archive, wheel or AppImage. Logseq Lecturer SHALL read the built-ins from the installed package without copying or unpacking them into user settings during startup or upgrades.

#### Scenario: Reject an undeclared release file
- **WHEN** a test release wheel, source archive or AppImage contains an unapproved template file or a removed local design, even if a generated inventory includes it
- **THEN** qualification rejects the candidate against the reviewed public inventory

#### Scenario: Reject an incomplete default composition
- **WHEN** an approved archive omits a Reveal extension required by Suite Default
- **THEN** the candidate fails closure or package verification before promotion

#### Scenario: Start from the read-only installed package
- **WHEN** a mounted AppImage starts from an unrelated working directory with fresh settings
- **THEN** Logseq Lecturer can resolve Suite Default from the installed resources and creates no copy of the built-in catalog in the settings directory

### Requirement: Compose built-in and custom template catalogs explicitly

Logseq Lecturer SHALL compose the installed built-in catalog with every configured custom root, without requiring a platform-dependent built-in path. A user SHALL be able to leave the built-in catalog out by the setting "Use only custom directories" (`templates.only-custom-directories`), which SHALL be off by default and SHALL have no effect without a custom root. The Settings dialog SHALL let the user turn the setting on only while the listed custom roots together contain at least one Template and at least one Theme, and SHALL otherwise say what is missing. A setting that is on SHALL stay on while a listed root cannot be read. The earlier setting `templates.include-builtins` SHALL have no effect. Logseq Lecturer SHALL preserve exact artifact selection and report conflicting artifact IDs or invalid roots using existing catalog error and GUI recovery guarantees. When a selected artifact is not in the composed catalog, the problem report SHALL name its type and ID.

#### Scenario: Resolve built-ins from mixed roots after relocation
- **WHEN** a user lists a valid catalog containing the distinct template ID `my-theme` and starts the AppImage from a new location
- **THEN** the loaded catalog contains `suite-default` and `my-theme` and does not depend on the previous mount path

#### Scenario: Preserve explicit custom-only roots
- **GIVEN** the listed folders contain the Template `campus-template` and the Theme `campus-theme`
- **WHEN** the user turns on "Use only custom directories" and saves
- **THEN** the composed catalog contains only the artifacts of the listed folders

#### Scenario: Report duplicate IDs
- **WHEN** the user lists a custom catalog that also defines a template called `suite-default` and does not use only custom directories
- **THEN** validation reports the duplicate ID with its remedies, and the recovery path preserves the saved YAML until an explicit save

#### Scenario: A folder with Themes only
- **GIVEN** saved settings that list one folder with the Theme `campus` and no Template, and that still hold `include-builtins: false`
- **WHEN** the user generates a Publication with the Theme `campus`
- **THEN** the Template `suite-default` is taken from the built-in catalog, and "Use only custom directories" is not available in Settings because the folder contains no Template

#### Scenario: A missing template is named
- **GIVEN** "Use only custom directories" is on and no listed folder contains `suite-default`
- **WHEN** the user generates a Publication that uses the default Template
- **THEN** the report says that the template "suite-default" was not found and names the setting that can supply it

### Requirement: Name the Logseq Lecturer components

The combined product SHALL be named Logseq Lecturer. The plugin SHALL display Lecturer, with plugin ID `logseq-lecturer` and package `logseq-plugin-lecturer`. The desktop application SHALL display Logseq Lecturer in its window title and desktop entry and SHALL install as the Python distribution and command `logseq-lecturer`.

Current user-facing text SHALL use Publisher only for the earlier product in migration guidance and in Migrate from Publisher.

#### Scenario: Find the authoring plugin in Logseq

- **WHEN** the installed plugin is listed or its panel is opened
- **THEN** its display name is Lecturer, its ID is `logseq-lecturer`, and the toolbar button's accessible label is "Lecturer"

#### Scenario: Start the installed desktop application

- **WHEN** the operator runs `logseq-lecturer` or starts the AppImage from the desktop entry "Logseq Lecturer"
- **THEN** the main window title is "Logseq Lecturer" and the version shown is the installed `logseq-lecturer` distribution version

### Requirement: Name the Lecturer release assets

The four product assets SHALL be named `logseq-lecturer-plugin.zip`, `Logseq-Lecturer-<version>-x86_64.AppImage`, `logseq_lecturer-<version>-py3-none-any.whl` and `logseq_lecturer-<version>.tar.gz`. Distribution SHALL also supply `sbom.cdx.json`, `THIRD-PARTY-NOTICES.html` and `corresponding-source.tar.xz`. The release checker SHALL reject missing, extra or renamed assets. Existing candidate, manifest and checksum metadata remain separate.

#### Scenario: Reject a release with an old asset name

- **WHEN** a release candidate contains `logseq-publisher-plugin.zip`
- **THEN** the release checker rejects the candidate before qualification

#### Scenario: Keep one plugin ZIP
- **WHEN** a release includes a separate launcher ZIP alongside logseq-lecturer-plugin.zip
- **THEN** the checker rejects the second ZIP before qualification

#### Scenario: Reject the retired standalone archive
- **WHEN** a candidate also contains appimage-runtime-source.tar.xz
- **THEN** the checker rejects the unexpected archive before qualification

### Requirement: Carry machine-local settings across the rename

The desktop application SHALL read its settings, state and local artifact catalog from the Logseq Lecturer settings directory. When that directory does not exist and the Logseq Publisher settings directory of the same user exists, the application SHALL copy the Publisher directory to the Lecturer location once, SHALL report the copy in Log and SHALL leave the Publisher directory unchanged.

#### Scenario: First start after upgrading

- **WHEN** `~/.config/logseq-publisher/config.yaml` lists two template roots and `~/.config/logseq-lecturer` does not exist
- **THEN** Logseq Lecturer starts with the same two template roots, Log reports that the Publisher settings were copied, and the Publisher directory still exists unchanged

#### Scenario: Later starts

- **WHEN** both settings directories exist
- **THEN** Logseq Lecturer reads only the Lecturer directory and copies nothing

### Requirement: Keep existing output ownership across the rename

Housekeeping files that the application places next to published output SHALL use Lecturer names for new writes. Existing Publisher-named ownership records SHALL still be recognized, so that existing output locations remain owned by the same publication.

#### Scenario: Republish into an existing output location

- **WHEN** an output folder contains a `.publisher-owner.json` written for the same publication
- **THEN** Logseq Lecturer publishes into the same folder instead of allocating a new one and writes a `.lecturer-owner.json`

### Requirement: Keep the Publisher presentation runtime names as aliases

Generated presentations SHALL expose the browser runtime objects `LecturerDeck`, `LecturerSession` and `LecturerContentFit` and SHALL expose the earlier names `PublisherDeck`, `PublisherSession` and `PublisherContentFit` as aliases of the same objects. Templates and App Components SHALL be able to use either name.

#### Scenario: Use a custom template written for Publisher

- **WHEN** a custom template calls `window.PublisherDeck.slide()` in a presentation generated by Logseq Lecturer
- **THEN** the call returns the same result as `window.LecturerDeck.slide()`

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

### Requirement: Keep the chosen output folder when saving Settings

The output folder chosen in the main window SHALL remain selected when the user saves Settings. The Settings value SHALL act as the default output folder, used when the main window has no chosen folder.

#### Scenario: Save another Settings change

- **GIVEN** the default output folder is `builds` and the user chose `~/lectures/out` in the main window
- **WHEN** the user changes the Logseq token in Settings and saves
- **THEN** the main window still shows `~/lectures/out` and the next Generate writes there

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

### Requirement: Choose the colour scheme of the desktop windows

The desktop application SHALL offer the colour schemes Light and Dark for all its windows, and both SHALL meet the application's contrast minimums: 4.5:1 for text and 3:1 for marks that identify a control or a state. Settings SHALL offer the colour scheme as Match system, Light or Dark; Match system SHALL be the default. With Match system the application SHALL use Dark when the operating system reports a preference for a dark colour scheme, and Light when it reports another preference or the preference cannot be read. A saved change of the colour scheme SHALL apply to every open window without a restart. With Match system, a change of the system preference while the application runs SHALL apply in the same way, where the operating system reports such changes. The first window SHALL open in the colour scheme in use.

#### Scenario: Start with a dark system preference

- **GIVEN** the colour scheme is Match system and the desktop prefers a dark colour scheme
- **WHEN** the user starts the Lecturer app
- **THEN** the main window opens with a dark background and light text

#### Scenario: Choose Dark in Settings

- **GIVEN** the colour scheme is Light and the main window is open
- **WHEN** the user selects Dark in Settings › Appearance and saves
- **THEN** the main window, its lists and its Log turn dark without a restart, and the selection stays as it was

#### Scenario: The system switches while the app runs

- **GIVEN** the colour scheme is Match system and the main window is light
- **WHEN** the user switches the desktop to a dark colour scheme
- **THEN** the main window turns dark

#### Scenario: Light overrides a dark system

- **GIVEN** the desktop prefers a dark colour scheme
- **WHEN** the user selects Light in Settings › Appearance and saves
- **THEN** the windows are light, and a later change of the desktop preference does not change them

#### Scenario: No readable system preference

- **GIVEN** the colour scheme is Match system and the operating system offers no readable colour-scheme preference
- **WHEN** the user starts the Lecturer app
- **THEN** the windows are light

### Requirement: Show the application state in the system tray

While "Show an icon in the system tray" is on and the desktop offers a system tray, the desktop application SHALL show one tray icon. The icon SHALL show the first of these states that applies: Logseq is not connected; a generation is running; the latest generation failed or reported an error; the latest generation reported a warning; "Auto-generate on change" is on; none of these. Each state SHALL have its own symbol, and the symbols SHALL stay distinguishable without colour. The tooltip SHALL name the connection, the auto-generate status and the latest generation's problem counts. A left click on the icon SHALL show the main window when it is hidden or minimized and hide it otherwise. The tray menu SHALL offer Show window or Hide window, Generate, "Auto-generate on change", "Show the window when an automatic update has problems", Settings… and Quit, with the same availability as in the main window. When the setting is off or the desktop offers no system tray, the application SHALL run without a tray icon, and Settings SHALL state when no system tray was found.

#### Scenario: Auto-generate is watching

- **GIVEN** Logseq is connected, "Auto-generate on change" is on for "Lecture 3", and the latest generation reported no problems
- **WHEN** the user looks at the tray
- **THEN** the icon shows the watching symbol, and its tooltip reads "Logseq Lecturer · Connected · Auto-generate: watching for changes · Latest run: no problems"

#### Scenario: An error outranks watching

- **GIVEN** "Auto-generate on change" is on for "Lecture 3"
- **WHEN** an automatic generation completes with one error and one warning
- **THEN** the icon shows the error symbol, and its tooltip contains "Latest run: 1 error, 1 warning"

#### Scenario: A generation is running

- **GIVEN** the latest generation reported one warning
- **WHEN** the user starts Generate for "Lecture 3"
- **THEN** the icon shows the generating symbol until the run ends, and then the symbol for the run's result

#### Scenario: Not connected outranks every other state

- **GIVEN** the latest generation reported an error and "Auto-generate on change" is on
- **WHEN** the Logseq HTTP API server stops
- **THEN** the icon shows the not-connected symbol, and its tooltip contains "Not connected"

#### Scenario: Show and hide from the tray

- **GIVEN** the main window is visible
- **WHEN** the user clicks the tray icon, and then clicks it again
- **THEN** the main window is hidden after the first click and shown again after the second, with the same selection and search text

#### Scenario: No system tray

- **GIVEN** the desktop offers no system tray
- **WHEN** the user starts the Lecturer app and opens Settings › Appearance
- **THEN** the main window works as without the tray, and the "System tray" group states that no system tray was found

### Requirement: Minimize the main window to the tray

While "Minimize to the tray" is on and the tray icon is shown by the desktop, minimizing the main window SHALL hide it from the task bar, and showing it from the tray SHALL restore it with its size, position, selection and running work. Without a tray icon shown by the desktop, minimizing SHALL behave as without the setting. If the tray icon disappears while the main window is hidden, the application SHALL show the main window again.

#### Scenario: Minimize while a tray is present

- **GIVEN** "Minimize to the tray" is on and the tray icon is shown
- **WHEN** the user minimizes the main window
- **THEN** the main window is hidden and not in the task bar, and a left click on the tray icon shows it at its previous size and position

#### Scenario: Minimize without a tray

- **GIVEN** "Minimize to the tray" is on and the desktop offers no system tray
- **WHEN** the user minimizes the main window
- **THEN** the main window is minimized to the task bar as usual

#### Scenario: The tray goes away

- **GIVEN** the main window is hidden in the tray
- **WHEN** the system tray stops
- **THEN** the main window is shown again

### Requirement: Bring the window forward when an automatic update has problems

While "Show the window when an automatic update has problems" is on, the application SHALL show the main window when an automatic generation fails or reports at least one error while the main window is hidden or minimized. After a failure the Log tab SHALL be selected; after an error the Problems tab. Warnings alone and generations the user started SHALL NOT show the window. With the setting off, an automatic generation SHALL change only the tray icon and the reports of "Report automatic generations".

#### Scenario: An automatic update fails while the window is in the tray

- **GIVEN** the setting is on, "Auto-generate on change" is on for "Lecture 3", and the main window is hidden in the tray
- **WHEN** the user edits "Lecture 3" in Logseq and the automatic generation fails
- **THEN** the main window is shown with the Log tab selected, and the Log ends with the failure

#### Scenario: An automatic update reports an error

- **GIVEN** the setting is on and the main window is minimized
- **WHEN** an automatic generation completes with one error
- **THEN** the main window is shown with the Problems tab selected, labelled "Problems (1)"

#### Scenario: Warnings alone keep the window where it is

- **GIVEN** the setting is on and the main window is hidden in the tray
- **WHEN** an automatic generation completes with two warnings
- **THEN** the main window stays hidden, and the tray icon shows the warning symbol

#### Scenario: The setting is off

- **GIVEN** the setting is off and the main window is hidden in the tray
- **WHEN** an automatic generation fails
- **THEN** the main window stays hidden, and the tray icon shows the error symbol

### Requirement: Show the Lecturer logo in both components

The plugin package SHALL declare the Lecturer logo as its listing icon and `logseq-lecturer-plugin.zip` SHALL contain the declared icon file. The plugin's toolbar button SHALL show the single-color Lecturer mark and SHALL keep the accessible label "Lecturer". The desktop application SHALL use the Lecturer logo as its window icon, with the reduced drawing at 16 pixels. The AppImage SHALL use the Lecturer logo as its desktop-entry icon. The release checker SHALL reject a plugin ZIP that lacks the declared icon file. The shipped logo files SHALL be identical to the source drawings in `docs/brand/`.

#### Scenario: Recognize the plugin in Logseq

- **WHEN** the operator extracts `logseq-lecturer-plugin.zip` and loads the extracted folder in Logseq
- **THEN** the plugin list shows the entry "Lecturer" with the outline-on-a-slide logo, and the toolbar shows a button with the same mark in the toolbar text color and the accessible label "Lecturer"

#### Scenario: Reject a plugin ZIP without its icon

- **WHEN** the release checker inspects a candidate whose plugin ZIP declares `./icon.svg` in `package.json` but contains no `icon.svg` entry
- **THEN** the check fails with "Unexpected plugin payload" and no candidate record is written

#### Scenario: Recognize the desktop application

- **WHEN** the operator runs `logseq-lecturer`
- **THEN** the main window and its task-bar entry show the outline-on-a-slide logo instead of the open book with the letters "L" and "P"

#### Scenario: Build the AppImage with the logo

- **WHEN** the maintainer builds the AppImage
- **THEN** the application directory contains `lecturer.svg` with the same bytes as `docs/brand/lecturer-logo.svg`, and `.DirIcon` resolves to that file

#### Scenario: Detect a drifted logo copy

- **WHEN** a contributor edits `docs/brand/lecturer-logo.svg` without regenerating the shipped copies
- **THEN** the script unit tests fail and name the copy that differs from its source drawing

### Requirement: Show the progress of a desktop generation

While Generate, Generate and Present or the generation of a first Preview runs, the main window SHALL show a progress bar and, below it, a step line. Each export step of the chosen outputs SHALL own a share of the bar sized by the step's typical duration. The bar SHALL move to the start of a step's share when the step begins and SHALL keep moving during the step without reaching the end of its share before the next step begins. The bar SHALL never move back and SHALL be full only when the run has finished. The step line SHALL name the current step in interface words, its number, the number of steps and the time since the run started; with several Publications it SHALL also name which Publication of how many is exported. After Cancel the step line SHALL say "Cancelling after the current step…" until the run ends. The technical step messages SHALL stay in the Log.

#### Scenario: One Presentation with slides and PDF

- **GIVEN** the outputs "Slides + PDF" and one selected Presentation
- **WHEN** Generate runs and the export begins preparing the slides, four seconds after the run started
- **THEN** the bar is more than one fifth and less than one half full, the step line reads "Preparing the slides… · step 3 of 8 · 4 s", and the Log contains "Prepare presentation — started"

#### Scenario: A long step keeps moving

- **GIVEN** a run that began compiling the PDF and reports nothing for ten seconds
- **WHEN** the window updates during those ten seconds
- **THEN** the bar moves further than where the compile step began, it stays below where the compile step ends, and the step line's seconds count on

#### Scenario: Slides only

- **WHEN** Generate and Present runs for one Presentation
- **THEN** the steps are reading the publication settings, loading the exporter, preparing the slides, building the slides and writing the output files, and the step line counts "of 5"

#### Scenario: Several Publications

- **GIVEN** three selected Presentations
- **WHEN** the second Presentation's slides are being prepared
- **THEN** the step line starts with "Publication 2 of 3 ·" and the bar is more than one third and less than two thirds full

#### Scenario: A run ends

- **WHEN** the run completes, fails or is cancelled
- **THEN** the bar never showed less than at any earlier moment of the run, and it was full only after the run completed

### Requirement: Ship the AppImage without unused runtime parts

The AppImage build SHALL remove these parts of the embedded runtime, none of which the installed Logseq Lecturer uses:

- the CPython shared runtime library;
- pip and ensurepip;
- IDLE;
- the C headers and build configuration;
- the CPython test extension modules;
- the optional CPython _dbm extension linked to Berkeley DB.

The build SHALL remove symbol tables and debug information from every native file in the AppDir except the embedded Tk libraries, whose symbols the Xft check inspects. Before packaging, the build SHALL verify the result. It SHALL stop and name the offending paths when a removed part is present, when a native file outside the exception keeps a symbol table, or when any native file requires the CPython shared runtime library. Removing and stripping SHALL NOT change any file outside the AppDir.

#### Scenario: Build a slim AppImage
- **WHEN** a maintainer runs `npm run build:appimage` with the pinned toolchain
- **THEN** the AppDir contains no `libpython3.13.so.1.0`, no `pip`, `ensurepip` or `idlelib` directory and no `include` directory, `readelf -S` lists no `.symtab` section for `python/bin/python3.13` or the Typst extension, the embedded Tk passes the Xft check, and the installed smoke test passes on the packaged AppDir

#### Scenario: Reject a native file that keeps its symbols
- **WHEN** a native extension module in the AppDir still has a `.symtab` section at verification time
- **THEN** the build stops before packaging and names that module's path

#### Scenario: Leave the uv cache untouched
- **WHEN** an installed native file is hard-linked to a file in the uv cache and the build strips it
- **THEN** the AppDir file is stripped and the uv cache file keeps its original bytes

#### Scenario: Write a temporary database without Berkeley DB
- **WHEN** the embedded interpreter opens a new temporary database using Python's dbm module
- **THEN** _dbm is unavailable and the SQLite backend returns the stored value after reopening the database

### Requirement: Supply a release inventory

Distribution SHALL generate a schema-valid CycloneDX 1.6 JSON SBOM and searchable offline notices from the same reviewed data. The SBOM SHALL distinguish containment and dependency relationships for each product file, include artifact hashes, component identities, versions or revisions, license choices and provenance, and distinguish prerequisites from bundled bytes.

#### Scenario: Trace a bundled library
- **WHEN** a recipient looks up the AppImage by SHA-256 in the SBOM
- **THEN** the recipient can follow the packaged Requests dependency to the shipped certifi version and its MPL license

### Requirement: Preserve notices with distributed copies

The notices SHALL provide component names, versions, affected packages, project and source links, local license texts, copyright, required attributions, modification statements and source access instructions. Preserve applicable notices with components redistributed independently in packages and generated outputs.

#### Scenario: Obtain the plugin separately
- **WHEN** a recipient opens the plugin ZIP without downloading the app
- **THEN** the ZIP identifies GPL-3.0-only, includes the GPLv3 text and Tabler Icons MIT notice, and points to the matching plugin sources

#### Scenario: Inspect a presentation away from the authoring machine
- **WHEN** an exported presentation containing reveal.js and highlight.js is copied to another machine
- **THEN** the associated MIT and BSD notices remain readable alongside the redistributed scripts

### Requirement: Read license notices offline

Logseq Lecturer SHALL expose the applicable notices from Help without requiring Logseq, network access or a checkout. Only a deliberate user action may open an external link. A missing resource SHALL produce an actionable diagnostic without preventing other desktop work.

#### Scenario: Find the certificate bundle offline
- **WHEN** a user opens Help in a relocated AppImage offline and searches for certifi
- **THEN** the user can read the MPL terms and see how to retrieve the matching source without starting a download

#### Scenario: Distinguish an optional viewer
- **WHEN** PyQt6 is declared as an extra but absent from the AppImage
- **THEN** neither the AppImage inventory nor its notices claim that PyQt6 is bundled

### Requirement: Deliver matching source and redistribution materials

Distribution SHALL supply the corresponding source of the GPL-covered work, build and installation scripts, and required third-party materials with the candidate. The desktop application and Logseq plugin SHALL use GPL-3.0-only. Project-owned template and export resources, including the laserpointer, rectdraw and scalemenu presentation plugins, SHALL use MIT and carry a scoped notice when copied. This grant excludes user content and third-party resources. Preserve upstream licenses and provide the matching source archive alongside both downloads. The archive SHALL place the launcher replacement materials in appimage-runtime/ beside the application build inputs.

#### Scenario: Retrieve the launcher sources
- **WHEN** a recipient unpacks corresponding-source.tar.xz
- **THEN** the root BUILD.md points to appimage-runtime/BUILD.md and the launcher directory contains relink.sh, the LGPL text, type2-runtime with the mount patch and the libfuse and squashfuse sources

#### Scenario: Retrieve the application sources
- **WHEN** a recipient unpacks the corresponding source archive beside the Python sdist
- **THEN** the recipient can locate the matching app revision, packaging scripts and pinned inputs needed to build the covered work

#### Scenario: Reuse the template and presentation plugins
- **WHEN** an author copies Suite Default and shares a presentation using laserpointer, rectdraw and scalemenu
- **THEN** the copied template includes the MIT grant and the Tabler and Reveal notices, and each plugin directory and the renderer resources carry the MIT terms without assigning a license to the author's slides

### Requirement: Supply covered MPL files

For MPL 2.0 files, distribution SHALL retain notices, identify covered files and make matching source including shipped modifications available under the MPL with clear retrieval instructions.

#### Scenario: Retrieve a modified MPL file
- **WHEN** the release includes a locally modified covered certifi file
- **THEN** the stated source location yields that revision with its changes and MPL notice

### Requirement: Package the Python implementation of MarkupSafe

The Linux AppImage SHALL omit the optional MarkupSafe native accelerator and verify template autoescaping with the bundled Python implementation.

#### Scenario: An installer builds the optional module

- **WHEN** the installed package contains a locally compiled MarkupSafe accelerator
- **THEN** the staged AppImage uses markupsafe._native and rendering the value `<a>&` with autoescaping produces `&lt;a&gt;&amp;`

#### Scenario: An unexpected native dependency is added

- **WHEN** a second shared object appears next to the MarkupSafe Python files
- **THEN** the product inspection reports the unexpected file and stops the build

### Requirement: Enable replacement of libfuse in the launcher

For the statically linked LGPL 2.1 libfuse launcher, distribution SHALL provide the license, prominent attribution, exact library sources including changes and sufficient launcher inputs and instructions to relink with a compatible modified library.

#### Scenario: Exercise replacement of the linked library
- **WHEN** a maintainer follows the delivered instructions with a compatible test modification to libfuse
- **THEN** the rebuilt launcher demonstrates the modification and can open the test AppImage payload
