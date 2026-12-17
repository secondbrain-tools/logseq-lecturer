# Delta: suite-distribution

## MODIFIED Requirements

### Requirement: Name the Logseq Lecturer components

The combined product SHALL be named Logseq Lecturer. The plugin SHALL display Lecturer, with plugin ID `logseq-lecturer` and package `logseq-plugin-lecturer`. The desktop application SHALL display Logseq Lecturer in its window title and desktop entry and SHALL install as the Python distribution and command `logseq-lecturer`.

Current user-facing text, including the plugin, the desktop application, generated presentations and the current user guide, SHALL NOT name the earlier product Publisher. Historical records keep their wording.

#### Scenario: Find the authoring plugin in Logseq

- **WHEN** the installed plugin is listed or its panel is opened
- **THEN** its display name is Lecturer, its ID is `logseq-lecturer`, and the toolbar button's accessible label is "Lecturer"

#### Scenario: Start the installed desktop application

- **WHEN** the operator runs `logseq-lecturer` or starts the AppImage from the desktop entry "Logseq Lecturer"
- **THEN** the main window title is "Logseq Lecturer" and the version shown is the installed `logseq-lecturer` distribution version

#### Scenario: Check current text for the earlier product name

- **WHEN** the maintainer runs `python3 scripts/rename/check_names.py` on a release candidate
- **THEN** it reports no Publisher product name outside history and the kept domain terms, and it offers no allowance for transition features

## REMOVED Requirements

### Requirement: Carry machine-local settings across the rename

**Reason**: Settings adoption was a temporary transition feature. The user's settings were adopted by Lecturer 0.10.0, and the user asked on 2026-12-08 to remove the transition.
**Migration**: An operator who still has only `~/.config/logseq-publisher` starts Lecturer 0.10.0 once, or copies `config.yaml`, `state.json` and `artifacts` to `~/.config/logseq-lecturer`. Without that, the application starts with default settings and leaves the Publisher directory unchanged.

### Requirement: Keep existing output ownership across the rename

**Reason**: The fallback to `.publisher-owner.json` and the lease protection under `.publisher-preview` and `.publisher-sessions` were temporary transition features. Lecturer 0.10.0 added a `.lecturer-owner.json` next to each recognized Publisher record when it exported into the folder, so each folder it exported again carries its own record.
**Migration**: A folder that carries only a `.publisher-owner.json` is a folder without a verified owner under the output-location rules of `suite-foundation`: a new allocation preserves it and uses the next free name, and an export into an already assigned folder of this kind reports `OUTPUT_LOCATION_CONFLICT` and preserves its contents. Exporting into the folder once with Lecturer 0.10.0 avoids both.

### Requirement: Keep the Publisher presentation runtime names as aliases

**Reason**: The aliases `PublisherDeck`, `PublisherSession` and `PublisherContentFit`, the `data-publisher-*` attribute mirroring, the `publisher-*` events and the base template name `publisher/base.html` were temporary transition features for templates written for Publisher.
**Migration**: Templates and App Components use `LecturerDeck`, `LecturerSession`, `LecturerContentFit`, `data-lecturer-*` attributes, `lecturer-*` events and `lecturer/base.html`. The built-in templates already do.
