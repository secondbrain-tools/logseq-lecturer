## ADDED Requirements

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
