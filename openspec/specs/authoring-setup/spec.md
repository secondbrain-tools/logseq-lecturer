# authoring-setup Specification

## Purpose

Authoring presents the entry point to Install schema and the Lecturer panel navigation in the Logseq extension. This capability governs what an author sees and can start in Setup and the panel. The process behavior of Install schema, Preview changes, Verify stored schema and Show Install schema progress remains owned by `suite-foundation`. Setup status and installed schema fingerprint are defined in the Authoring domain model.

## Requirements

### Requirement: Show the Setup status with one recommended action

When Setup opens or the current graph changes, Authoring SHALL derive the Setup status of the current graph from its plugin-local installation checkpoint and the current plugin schema fingerprint. Deriving the status SHALL NOT issue a graph query or write. Setup SHALL show the status before any option or maintenance control, together with one sentence of context. For a completed installation or verification, that sentence includes the recorded date and time.

Setup SHALL offer at most one primary action for the status. The primary action SHALL be Preview changes for Not checked on this device, Update available and Installation stopped. It SHALL be Verify stored schema for Check needed, with Preview changes as a secondary action. Up to date SHALL offer no primary action and SHALL provide Verify stored schema as a secondary action. When Verify stored schema reports problems for the current graph, Setup SHALL keep the status, state that the last check found problems and offer Preview changes as the primary action until a later check or installation succeeds. Not checked on this device SHALL state that the graph may already contain Lecturer definitions from another device and SHALL NOT state that the graph is empty.

While Install / update runs, the status area SHALL show the progress defined by Show Install schema progress in `suite-foundation`. Installation stopped SHALL show the last recorded step.

#### Scenario: Open Setup in an up-to-date graph

- **WHEN** the checkpoint of the current graph records a completed installation with the current schema fingerprint at 2026-12-01 09:14 and the author opens Setup
- **THEN** Setup shows "Up to date" with that date and time, shows no primary action, offers "Check installation" as a secondary action, and the gateway records no query

#### Scenario: Open Setup after a plugin update

- **WHEN** the checkpoint records a completed installation whose fingerprint differs from the current plugin schema
- **THEN** Setup shows "Update available" and exactly one primary action, "Review and update", and no other Setup control is styled as primary

#### Scenario: Open Setup on a device without a checkpoint

- **WHEN** the graph was installed on another device and this plugin installation has no checkpoint for it
- **THEN** Setup shows "Not checked on this device", explains that Lecturer definitions may already exist, and offers "Review and install", which runs Preview changes without writing

#### Scenario: Open Setup with a checkpoint from an earlier plugin version

- **WHEN** the checkpoint records a completed installation without a schema fingerprint
- **THEN** Setup shows "Check needed", offers "Check installation" as its primary action and "Review and update" as a secondary action, and after a successful Verify stored schema the status becomes "Up to date" without an install write

#### Scenario: A check finds missing fields

- **WHEN** the status is "Up to date" and "Check installation" reports two missing tag-field links
- **THEN** Setup still shows "Up to date", adds that the last check found problems, and offers "Review changes" as its primary action

#### Scenario: Return after an interrupted installation

- **WHEN** the checkpoint records phase failed with last step "Attach fields" and the author opens Setup
- **THEN** Setup shows "Installation stopped", names "Attach fields", and offers "Review changes" as its primary action

### Requirement: Confirm Install / update from a reviewed preview

Setup SHALL start Install / update only through an explicit confirmation that follows a successful Preview changes for the current graph and the current option values. The preview result SHALL be summarized in plain language as counts by change kind, such as new tags, new fields, renamed tags, renamed fields and display-setting updates. The summary SHALL show only kinds with a non-zero count, one line per kind, and SHALL use the author's terms (tags, fields, choices, display settings) rather than identifiers, UUIDs, types or cardinalities. Non-blocking notes, such as preserved custom tag titles, SHALL be condensed into one line with their count. The summary SHALL include the statement that existing content is not modified. The full report SHALL remain available on request but collapsed. A one-sentence backup reminder SHALL appear next to the confirmation action.

A preview with blocking conflicts SHALL list them and SHALL NOT offer confirmation. Each conflict SHALL be stated in one sentence that names the affected tag or field by its visible title and says what the author can do, such as renaming the conflicting tag or choosing another prefix. A preview without changes SHALL report that nothing needs to change and SHALL offer no confirmation.

While Preview changes runs, Setup SHALL show that the review is in progress. After eight seconds without a result it SHALL indicate that it is still waiting for Logseq. If Preview changes fails, for example because a database query exceeds its deadline, Setup SHALL state in one sentence that the review could not be completed. It SHALL leave the Setup status unchanged, offer to review again and offer no confirmation. The full report keeps the technical cause. If Install / update stops after a query deadline, the status SHALL become Installation stopped with the last step, as defined in Show the Setup status with one recommended action. Changing the tag prefix or another installation option, switching graphs, or starting another schema operation SHALL invalidate the preview. Confirmation SHALL then require a new preview. Cancelling SHALL return to the status view without a graph write.

#### Scenario: Review and confirm an update

- **WHEN** the author chooses "Review and update" and Preview changes finds 12 tags and 3 fields to create
- **THEN** Setup shows exactly two change lines, "12 new tags" and "3 new fields", states that existing content is not modified, offers "Update now" with a backup reminder, keeps the full report collapsed, and has issued no write

#### Scenario: Preview with preserved custom titles

- **WHEN** Preview changes finds 2 new fields and 4 tags whose custom titles will be preserved
- **THEN** the summary shows "2 new fields" and one line "4 custom tag titles are kept", and contains no UUID, type or cardinality

#### Scenario: Preview finds a blocking conflict

- **WHEN** Preview changes reports that the tag title "ll.Slide" already belongs to a different tag
- **THEN** Setup states in one sentence that "ll.Slide" is already used by another tag and suggests renaming that tag or choosing another prefix, offers no "Update now" action, and keeps the full report available

#### Scenario: Change an option after the preview

- **WHEN** the author previews with prefix "ll." and then changes the prefix to "pub."
- **THEN** the confirmation action disappears and Setup asks the author to review the changes again before any write

#### Scenario: Review times out

- **WHEN** the author chooses "Review and update" and a schema query of Preview changes is still pending after 30 seconds
- **THEN** Setup shows "Still waiting for Logseq" after eight seconds, then states that the review could not be completed, offers "Review again" and no "Update now", the status remains "Update available", and no write occurred

#### Scenario: Update stops on a slow query

- **WHEN** the author confirms "Update now" and a field read-back exceeds its deadline during Install / update
- **THEN** Setup shows "Installation stopped" with the field's step, offers "Review changes", and reopening Setup later shows the same status until an installation completes

#### Scenario: Cancel a reviewed preview

- **WHEN** the author chooses "Cancel" in the preview summary
- **THEN** Setup returns to the status view, the status is unchanged and no write occurred

### Requirement: Keep options and maintenance secondary

Setup SHALL group the reset of renamed tags and the hide-empty preference under Options. It SHALL group Verify stored schema, Rename the tag prefix, the hide-empty-only operation, the legacy visibility conversion, Migrate from Publisher and Uninstall unused schema under Maintenance. Both groups SHALL be collapsed by default. Options SHALL indicate on its collapsed entry when a value differs from its default. Options SHALL offer its own action that starts Preview changes with the current option values, so that changed options can be applied in every Setup status, including Up to date. Uninstall unused schema SHALL be visually distinguished as destructive and SHALL retain its existing blocker check and typed confirmation. The legacy visibility conversion SHALL retain its existing preview, backup acknowledgment and exact-conversion behavior.

Setup SHALL NOT scan graph content for legacy visibility values when it opens. When a read-only check in the current graph has found legacy values, Setup SHALL show a notice above the status that names their count and links to the conversion.

Explanatory text in Setup SHALL be limited to one sentence per control or status. Necessary warnings SHALL stay at the action they concern. Release notes and background explanations SHALL NOT appear in Setup. Help or the user guide SHALL provide them.

#### Scenario: Open Setup with default options

- **WHEN** the author opens Setup with prefix "ll." and the default hide-empty preference
- **THEN** Options and Maintenance are collapsed, the remove action is not visible, and no paragraph describes release contents

#### Scenario: Apply a changed option while up to date

- **WHEN** the status is "Up to date" and the author clears "Hide empty Lecturer fields in Logseq" under Options
- **THEN** the collapsed Options entry indicates a changed value, and "Review and apply" in Options starts Preview changes whose confirmation applies the option

#### Scenario: Legacy values were found

- **WHEN** a Preview visibility migration in the current graph found 38 nodes with legacy values
- **THEN** Setup shows a notice naming 38 legacy values with a route to the conversion, and the notice is absent in another graph without such a result

### Requirement: Organize the Lecturer panel by author task

The Lecturer panel SHALL offer Setup, Start values, Appearance and Help as navigation tabs. Help SHALL contain the tag catalogue and an entry to Diagnostics. The plugin version and an entry to Diagnostics SHALL appear in an unobtrusive panel footer, not in the header. The Selected node editor SHALL appear as a navigation tab only after the panel was opened for a node through the block context menu, the slash command or the "Lecturer: edit selected node" command. The "Lecturer: diagnostics" command SHALL open Diagnostics directly. Each entry point SHALL keep its existing graph-read behavior: opening Setup, Help, Appearance or Diagnostics SHALL NOT read the whole schema, and the tag catalogue SHALL load only when it is shown.

#### Scenario: Open the panel from the toolbar

- **WHEN** the author opens Lecturer from the toolbar button
- **THEN** the panel shows the tabs Setup, Start values, Appearance and Help with Setup selected, and no Selected node or Diagnostics tab

#### Scenario: Open a node's editor

- **WHEN** the author chooses "Lecturer: type and properties" in a block context menu
- **THEN** the panel shows the Selected node editor for that block, and the task tabs remain reachable

#### Scenario: Open Diagnostics by command

- **WHEN** the author runs "Lecturer: diagnostics" from the command palette
- **THEN** the Diagnostics view opens, and returning to the tabs leaves Setup unchanged

### Requirement: Rename the tag prefix

Maintenance SHALL show the current tag prefix and SHALL accept a new prefix. Review rename SHALL start Preview changes with the new prefix and the current options. It SHALL be rejected before any graph read, with a one-sentence error at the input, when the new prefix is invalid or equal to the current prefix. The review summary SHALL count the renamed tags and SHALL give one example of an old and a new title. Tags whose titles the author renamed by hand SHALL be reported as kept unless the reset option is selected. A title conflict SHALL block the rename as defined in Confirm Install / update from a reviewed preview. When the review contains only tag renames, the confirmation action SHALL read "Rename now". The rename SHALL be performed by Install / update with the new prefix, so it SHALL keep tag identities and existing tag assignments, and it SHALL follow the same progress, deadline and stopped-status behavior. After a successful rename, Setup SHALL show the new prefix as current and SHALL use it for later reviews.

Setup SHALL state next to the rename action that tag assignments and links follow the rename, while text that only mentions an old tag title does not.

#### Scenario: Review and confirm a prefix rename

- **WHEN** the schema is installed with prefix "ll.", the author enters "pub." under Rename tag prefix and chooses "Review rename"
- **THEN** the summary shows a line such as "24 renamed tags, for example ll.Slide → pub.Slide", the confirmation reads "Rename now", no write has occurred, and after confirmation the tag formerly titled "ll.Slide" has the title "pub.Slide" with its previous UUID and the current prefix shows "pub."

#### Scenario: Reject an unchanged or invalid prefix

- **WHEN** the current prefix is "ll." and the author enters "ll." or an invalid prefix and chooses "Review rename"
- **THEN** an error appears at the input, no review starts and no graph query is issued for it

#### Scenario: Rename collides with an existing tag

- **WHEN** a tag that Lecturer does not own titled "pub.Slide" exists and the author reviews a rename to "pub."
- **THEN** the review states that "pub.Slide" is already used by another tag and offers no confirmation

### Requirement: Show maintenance outcomes at their action

Setup SHALL show the outcome of Verify stored schema, the hide-empty-only operation, the removal blocker check, Uninstall unused schema and the exact visibility conversion in one or two sentences next to the action that started it. A failure SHALL be shown at the same place with its cause. The full details SHALL remain in the operation report.

Uninstall unused schema SHALL be enabled only while the typed confirmation matches exactly. The exact visibility conversion SHALL be enabled only after a preview in the current graph and while the backup acknowledgment is selected. After a conversion, the acknowledgment SHALL be cleared. After a successful removal, Setup SHALL collapse the removal section and show the result. In a review summary, the backup reminder SHALL precede the confirmation action.

#### Scenario: Check what blocks removal

- **WHEN** the author opens "Remove Lecturer from this graph" and chooses "Check what blocks removal" in a graph whose Lecturer tags are unused
- **THEN** a sentence next to the button states that no uses were found, how many definitions can be removed and that nothing was deleted

#### Scenario: Guard the removal

- **WHEN** the confirmation field is empty or contains "uninstall"
- **THEN** "Remove unused Lecturer tags and fields" is disabled, and typing "UNINSTALL" enables it

#### Scenario: Remove unused definitions

- **WHEN** the author types "UNINSTALL" and removes the unused definitions
- **THEN** the removal section collapses, Setup shows that the unused definitions were removed and that the extension remains installed, and the confirmation field is empty

#### Scenario: Convert legacy values only after a preview

- **WHEN** no visibility preview has run in the current graph
- **THEN** "Apply exact conversions" is disabled even if the backup acknowledgment is selected

### Requirement: Keep the operation report collapsed with a current summary

The panel SHALL show the operation report collapsed by default. The collapsed report SHALL show its title, the latest entry that is not a routine start-up message, and the Copy report and Save report actions. Expanding it SHALL show the history and Clear history. When an operation fails, the panel SHALL expand the report. Routine start-up messages SHALL be shown for the current session but SHALL NOT be added to the persisted history.

#### Scenario: Open the panel

- **WHEN** the author opens the panel after the plugin loaded
- **THEN** the report is collapsed, its summary does not show "Start-value tracking ready", and Copy report and Save report are available

#### Scenario: An operation fails

- **WHEN** applying an invalid style configuration fails
- **THEN** the error is shown under the style editor and the operation report is expanded

#### Scenario: Reload the plugin

- **WHEN** the plugin is loaded twice in the same installation
- **THEN** the persisted history contains no start-up "Ready." entries from either load

### Requirement: Recover from appearance edits

Appearance SHALL group its controls under the headings "In the outline", "Editor styles" and "Style configuration". After Restore shipped styles replaces an edited style configuration, Appearance SHALL offer Undo for the rest of the panel session. Validation errors SHALL be shown under the style editor, with the line and column when the JSON cannot be parsed. Pressing Escape while a text field, text area or select has focus SHALL NOT close the panel.

#### Scenario: Undo a restore

- **WHEN** the author applied a custom style configuration and chooses "Restore shipped styles"
- **THEN** the shipped styles apply, an Undo action is shown, and choosing Undo restores and applies the previous configuration

#### Scenario: Escape in the style editor

- **WHEN** the style editor has focus and the author presses Escape
- **THEN** the panel stays open

#### Scenario: Invalid JSON

- **WHEN** the author applies style text with a missing comma on line 4
- **THEN** a message under the editor names line 4 and the stored styles are unchanged

### Requirement: Detect Publisher data

Setup SHALL detect Publisher native definitions (namespace `logseq-publisher`) only through a read-only check that the author starts or that runs as part of Preview changes; opening Setup SHALL NOT scan graph content. When such a check in the current graph has found Publisher definitions with uses, Setup SHALL show a notice above the status that names the number of nodes and links to Migrate from Publisher.

#### Scenario: Notice in an unmigrated graph

- **WHEN** Preview changes in a graph with 40 nodes tagged "lp.Slide" or "lp.Publication" finds Publisher definitions
- **THEN** Setup shows a notice "Publisher data found in 40 nodes" with a link to Migrate from Publisher, and no graph write has occurred

#### Scenario: No notice without a check

- **WHEN** the author opens Setup in that graph before any check has run on this device
- **THEN** no notice is shown and no graph query is issued for detection

### Requirement: Review a migration from Publisher

Review migration SHALL be offered in Maintenance only after Install schema has completed for Lecturer in the current graph. It SHALL write nothing. Its summary SHALL count nodes, tag assignments and values to copy, SHALL state the target tag prefix and SHALL list conflicts, which block confirmation. The backup reminder SHALL precede "Migrate now".

#### Scenario: Review a migration

- **WHEN** Lecturer is installed in the graph with 40 Publisher-tagged nodes and the author chooses "Review migration"
- **THEN** the summary shows 40 nodes, the number of tag assignments and values, the target prefix "ll." and the backup reminder before "Migrate now", and no write has occurred

#### Scenario: Migration before installation

- **WHEN** Lecturer definitions are not installed in the current graph
- **THEN** "Review migration" is not offered and Setup states that Install schema comes first

### Requirement: Choose the prefix and find conflicts in a migration review

The migration review SHALL keep a custom Publisher tag prefix and SHALL replace the prefix "lp." with "ll.". It SHALL report as a conflict every node whose Lecturer value differs from its Publisher value and every migrated tag title that already belongs to a tag Lecturer does not own.

#### Scenario: Keep a custom prefix

- **WHEN** the Publisher tags use the prefix "pub." and the author reviews the migration
- **THEN** the summary states that migrated tags will be titled with "pub.", for example "pub.Slide"

#### Scenario: A conflicting value blocks the migration

- **WHEN** a node has the Publisher Slide layout "Two columns" and the Lecturer Slide layout "Title only"
- **THEN** the review names that node and field, offers no "Migrate now", and nothing is written

### Requirement: Migrate from Publisher

Migrate now SHALL give every node with a Publisher tag the mapped Lecturer tag and copy each Publisher value to the mapped Lecturer field (native identity mapping, Authoring domain model), preserving type, cardinality, choices and references. It SHALL NOT change or delete Publisher definitions, assignments or values. A repeated run SHALL skip equal values and create no duplicates.

Migrate now SHALL follow the progress, deadline and stopped-status behavior of Install / update.

#### Scenario: Confirm a migration

- **WHEN** the author confirms "Migrate now" for the 40 reviewed nodes
- **THEN** each node carries the corresponding "ll." tag and Lecturer values, and its Publisher tags and values are still present

#### Scenario: Repeat an interrupted migration

- **WHEN** a migration stopped after 25 of 40 nodes and the author reviews and confirms it again
- **THEN** the review counts only the 15 remaining nodes, the run writes no duplicate tag or value, and the result reads Completed

### Requirement: Verify a migration before removing Publisher definitions

After writing, Migrate from Publisher SHALL verify every mapped node and value. It SHALL report Completed only when no difference remains, and Stopped with the first differences and the step reached otherwise. After Completed, Setup SHALL offer "Remove Publisher definitions" as a separate destructive action with the blocker check and typed confirmation of Uninstall unused schema. The action SHALL NOT be offered before a migration in the current graph has completed.

#### Scenario: Complete a migration

- **WHEN** the verification after "Migrate now" finds every mapped value equal
- **THEN** the result reads Completed with zero differences and "Remove Publisher definitions" becomes available

#### Scenario: Remove old definitions only after migration

- **WHEN** no migration has completed in the current graph
- **THEN** "Remove Publisher definitions" is not offered

### Requirement: Install the schema with few reads and writes
Install / update SHALL read the graph in batches where it checks many entities of one kind, SHALL NOT read an entity again when nothing was written to it since its last read, and SHALL ask Logseq for the current graph again only when it has called Logseq since the last answer. It SHALL link the missing fields of a Tag with one write of the Tag's field relation that keeps the fields already linked; every other write SHALL stay as before. It SHALL keep the check of the current graph before and after each write and the read-back of each written entity.

#### Scenario: Install into an empty graph
- **GIVEN** an empty DB graph and the complete schema (24 tags, 240 fields, 435 choices)
- **WHEN** the author confirms Install / update
- **THEN** the stored schema passes its verification, Setup creates every tag, field and choice once, it writes the fields of each Tag in one write, it makes at most 2.5 reads per write, and it asks for the current graph at most once per write, where before it made 12,704 reads for 2,127 writes, 6,305 of them for the current graph, and one write per field link.

#### Scenario: Link the fields of a Tag in one write
- **GIVEN** a Tag made by Setup and the 109 fields of a Slide in Logseq 2.0.2
- **WHEN** the fields are linked with one write of the Tag's field relation, and to a second Tag with one write per field
- **THEN** both Tags store the same fields and the same other attributes, no field definition changes, and the one write takes less time than the writes per field.

#### Scenario: The host loses a field link
- **GIVEN** a Tag with one linked field
- **WHEN** Setup links two more fields and the host stores only one of them, or loses the field that was linked before
- **THEN** Setup stops with an error that names the Tag and the missing field, or reports that unrelated links changed, and does not record the schema as installed.

#### Scenario: Install again without changes
- **GIVEN** a graph in which the same schema is installed
- **WHEN** the author confirms Install / update again
- **THEN** Setup writes nothing and the stored schema passes its verification.

### Requirement: Rename managed Lecture tags in place

Install schema SHALL use Lecture and LectureGroup with the configured prefix and existing tag identities. Setup SHALL preview the rename of the corresponding shipped Publication and PublicationGroup names even without a checkpoint, preserve custom names by default and block conflicting tag titles.

#### Scenario: An existing graph has no local checkpoint

- **WHEN** an author reviews and applies changes with prefix ll. on a page tagged ll.Publication and a group tagged ll.PublicationGroup
- **THEN** the same tag entities read ll.Lecture and ll.LectureGroup, the page keeps its title and tag reference, and the next preview proposes no rename

#### Scenario: The target name is taken

- **WHEN** another tag already has the name ll.Lecture
- **THEN** Setup reports a conflict before writing to the graph
