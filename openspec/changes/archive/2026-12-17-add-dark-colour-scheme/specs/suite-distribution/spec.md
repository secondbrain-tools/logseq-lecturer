## ADDED Requirements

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
