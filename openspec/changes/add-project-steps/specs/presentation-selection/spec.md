# Parent page commands

## MODIFIED Requirements

### Requirement: Select presentations by parent page

<!-- ANCHOR: select-presentations -->
Select presentations begins when an operator opens the desktop presentation picker or requests a Lecture listing or Lecture selection from the command line. It provides eligible presentations to browse and completes a selection action when the picker records the graph/Lecture keys chosen by the operator, or when the command line has listed the Lectures or resolved the requested selection to graph/Lecture keys.
<!-- ANCHOR_END: select-presentations -->

Logseq Lecturer SHALL offer an optional **Group by parent page** view. It SHALL show the flat view until the operator turns the grouped view on, and SHALL restore the operator's last choice in the next session.

The grouped view SHALL show eligible page-based presentations under their Logseq ancestor pages, and block-based presentations under their containing page and its ancestors. It SHALL use page identity for each collapsible group, include untagged ancestors, and place top-level page-based presentations in **Ungrouped**. Group rows SHALL support navigation and contextual Workspace commands. They SHALL remain ineligible as Lecture selections. Assigning a parent page to a Workspace SHALL leave all checked Lecture keys and the active Workspace unchanged. Logseq Lecturer SHALL support choosing one or more presentations and preserve selected keys when switching views, collapsing groups, or refreshing after a move, as long as those presentations remain eligible in the same graph. In the grouped view, search SHALL match a presentation's label or ancestor page titles and make matching presentations visible in their branches. Grouping SHALL use the same presentation eligibility as the flat view and leave curated Lecture groups available through the existing mode.

In the grouped view a group SHALL be shown closed unless the operator opened it. Logseq Lecturer SHALL remember the groups the operator opened, by their path of page identities, and SHALL show them open after a refresh and in the next session. While a search is active, the branches of matching presentations SHALL be open without changing the remembered groups. While the grouped view is on, Logseq Lecturer SHALL offer an "Open all groups" and a "Close all groups" control; they SHALL act on the groups shown and, outside a search, SHALL become the remembered state.

The command-line listing grouped by parent page and the command-line selection by parent-page path SHALL use the same grouping, eligibility, **Ungrouped** placement and unresolved-ancestry distinction as the grouped desktop view.

If discovery succeeds but a presentation's page ancestry cannot be resolved, Logseq Lecturer SHALL identify the affected presentation in the grouped view, keep it selectable, and distinguish it from a top-level presentation.

The built-in Logseq Library is the root of the page hierarchy. Logseq Lecturer SHALL treat pages directly under it as top-level pages.

#### Scenario: Browse a hierarchy with untagged pages
- **WHEN** the operator groups presentations and Intro is a presentation page under Courses › Software Design, Quiz is a presentation block within Software Design, and Welcome is a top-level presentation page
- **THEN** Intro and Quiz appear in the same nested group, even if both ancestor pages are untagged, and Welcome appears under Ungrouped

#### Scenario: Search and choose from same-title parent pages
- **WHEN** two distinct pages named Lab each contain a presentation, one under Physics and one under Chemistry, and the operator searches for Lab in grouped view
- **THEN** both matching presentation rows are visible under separate Lab branches, and selecting one presentation records only that Lecture's key

#### Scenario: Preserve a multi-selection after a move
- **WHEN** the operator selects Intro and Quiz, collapses their group, moves Intro to Courses › Architecture in Logseq, refreshes Logseq Lecturer, and switches to the flat view
- **THEN** Intro appears under Architecture before the view switch, and both presentations are selected in the flat view

#### Scenario: Retain the presentation target filter
- **WHEN** a parent page contains one presentation-enabled Lecture and one document-only Lecture, and the operator switches from flat to grouped presentation selection
- **THEN** both views offer the presentation-enabled Lecture, while the document-only Lecture remains available through Document mode

#### Scenario: Report an unresolved parent
- **WHEN** a discovered presentation has a parent reference that cannot be resolved
- **THEN** it remains selectable with a hierarchy diagnostic in grouped view and does not appear under Ungrouped

#### Scenario: List the same hierarchy on the command line
- **WHEN** the graph contains Intro under Courses › Software Design, Quiz as a block within Software Design and Welcome as a top-level page, and the operator lists presentations grouped by parent page from the command line
- **THEN** the listing shows Intro and Quiz under Courses › Software Design and Welcome under Ungrouped, as the grouped desktop view does
- **AND** selecting the parent path Courses/Software Design for generation resolves to exactly the keys of Intro and Quiz

#### Scenario: Restart in the grouped view

- **GIVEN** the operator turned on Group by parent page, opened Courses and Courses › Software Design, and closed the Lecturer app
- **WHEN** the operator starts the Lecturer app again
- **THEN** Group by parent page is on, Courses and Software Design are open, every other group is closed, and the selected presentations are still selected

#### Scenario: Groups start closed

- **WHEN** the operator turns on Group by parent page for the first time
- **THEN** every group, including Ungrouped, is shown closed, and the "Open all groups" and "Close all groups" controls appear beside Group by parent page

#### Scenario: Open and close all groups

- **WHEN** the operator chooses "Open all groups", then refreshes the Lecturer app
- **THEN** every group is open after the refresh; after "Close all groups" every group is closed, and turning the grouped view off hides both controls

#### Scenario: A search does not change the remembered groups

- **GIVEN** only Courses is open
- **WHEN** the operator searches for Quiz, which lies in the closed group Software Design, and then clears the search
- **THEN** Software Design is open while the search lasts and closed again after it, and Courses stays open

#### Scenario: Assign a parent page without selecting its Lectures

- **GIVEN** Intro is checked and Quiz is unchecked under Software Design
- **WHEN** the operator uses the Software Design row to assign that parent page to an inactive training Workspace
- **THEN** the training Workspace contains the parent page, Intro remains checked, Quiz remains unchecked and the active Workspace is unchanged.
