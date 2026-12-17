# Delta: authoring-setup

## ADDED Requirements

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

## RENAMED Requirements

- FROM: `### Requirement: Organize the Publisher panel by author task`
- TO: `### Requirement: Organize the Lecturer panel by author task`

## MODIFIED Requirements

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

- **WHEN** the schema is installed with prefix "lp.", the author enters "pub." under Rename tag prefix and chooses "Review rename"
- **THEN** the summary shows a line such as "24 renamed tags, for example lp.Slide → pub.Slide", the confirmation reads "Rename now", no write has occurred, and after confirmation the tag formerly titled "lp.Slide" has the title "pub.Slide" with its previous UUID and the current prefix shows "pub."

#### Scenario: Reject an unchanged or invalid prefix

- **WHEN** the current prefix is "lp." and the author enters "lp." or an invalid prefix and chooses "Review rename"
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
