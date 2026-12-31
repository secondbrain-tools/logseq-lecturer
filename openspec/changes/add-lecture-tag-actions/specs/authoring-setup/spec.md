## MODIFIED Requirements

### Requirement: Organize the Lecturer panel by author task

The toolbar button SHALL open a menu with Settings. On an eligible current page, Set page as Lecture SHALL precede Settings and use the structural tag assignment in authoring-ribbons. Settings SHALL open Setup. The Lecturer panel SHALL offer Setup, Start values, Appearance and Help as navigation tabs. Help SHALL contain the tag catalogue and an entry to Diagnostics. The plugin version and an entry to Diagnostics SHALL appear in an unobtrusive panel footer, not in the header. The Selected node editor SHALL appear as a navigation tab only after the panel was opened for a node through the block context menu, the slash command or the "Lecturer: edit selected node" command. The "Lecturer: diagnostics" command SHALL open Diagnostics directly. Each entry point SHALL keep its existing graph-read behavior: opening Setup, Help, Appearance or Diagnostics SHALL NOT read the whole schema, and the tag catalogue SHALL load only when it is shown.

#### Scenario: Open the panel from the toolbar

- **WHEN** the author chooses Settings from the Lecturer toolbar menu
- **THEN** the panel shows the tabs Setup, Start values, Appearance and Help with Setup selected, and no Selected node or Diagnostics tab

#### Scenario: Open a node's editor

- **WHEN** the author chooses "Lecturer: type and properties" in a block context menu
- **THEN** the panel shows the Selected node editor for that block, and the task tabs remain reachable

#### Scenario: Open Diagnostics by command

- **WHEN** the author runs "Lecturer: diagnostics" from the command palette
- **THEN** the Diagnostics view opens, and returning to the tabs leaves Setup unchanged
