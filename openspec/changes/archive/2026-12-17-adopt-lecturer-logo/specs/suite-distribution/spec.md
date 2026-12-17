## ADDED Requirements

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
