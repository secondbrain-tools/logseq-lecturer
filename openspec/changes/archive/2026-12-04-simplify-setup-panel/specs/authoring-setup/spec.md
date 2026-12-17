# Delta for authoring-setup

## Purpose

Authoring presents the entry point to Install schema and the Publisher panel navigation in the Logseq extension. This capability governs what an author sees and can start in Setup and the panel. The process behavior of Install schema, Preview changes, Verify stored schema and Show Install schema progress remains owned by `suite-foundation`. Setup status and installed schema fingerprint are defined in the Authoring domain model.

## ADDED Requirements

### Requirement: Show the Setup status with one recommended action

When Setup opens or the current graph changes, Authoring SHALL derive the Setup status of the current graph from its plugin-local installation checkpoint and the current plugin schema fingerprint. Deriving the status SHALL NOT issue a graph query or write. Setup SHALL show the status before any option or maintenance control, together with one sentence of context. For a completed installation or verification, that sentence includes the recorded date and time.

Setup SHALL offer at most one primary action for the status. The primary action SHALL be Preview changes for Not checked on this device, Update available and Installation stopped. It SHALL be Verify stored schema for Check needed, with Preview changes as a secondary action. Up to date SHALL offer no primary action and SHALL provide Verify stored schema as a secondary action. When Verify stored schema reports problems for the current graph, Setup SHALL keep the status, state that the last check found problems and offer Preview changes as the primary action until a later check or installation succeeds. Not checked on this device SHALL state that the graph may already contain Publisher definitions from another device and SHALL NOT state that the graph is empty.

While Install / update runs, the status area SHALL show the progress defined by Show Install schema progress in `suite-foundation`. Installation stopped SHALL show the last recorded step.

#### Scenario: Open Setup in an up-to-date graph

- **WHEN** the checkpoint of the current graph records a completed installation with the current schema fingerprint at 2026-12-01 09:14 and the author opens Setup
- **THEN** Setup shows "Up to date" with that date and time, shows no primary action, offers "Check installation" as a secondary action, and the gateway records no query

#### Scenario: Open Setup after a plugin update

- **WHEN** the checkpoint records a completed installation whose fingerprint differs from the current plugin schema
- **THEN** Setup shows "Update available" and exactly one primary action, "Review and update", and no other Setup control is styled as primary

#### Scenario: Open Setup on a device without a checkpoint

- **WHEN** the graph was installed on another device and this plugin installation has no checkpoint for it
- **THEN** Setup shows "Not checked on this device", explains that Publisher definitions may already exist, and offers "Review and install", which runs Preview changes without writing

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

- **WHEN** Preview changes reports that the tag title "lp.Slide" already belongs to a different tag
- **THEN** Setup states in one sentence that "lp.Slide" is already used by another tag and suggests renaming that tag or choosing another prefix, offers no "Update now" action, and keeps the full report available

#### Scenario: Change an option after the preview

- **WHEN** the author previews with prefix "lp." and then changes the prefix to "pub."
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

Setup SHALL group the reset of renamed tags and the hide-empty preference under Options. It SHALL group Verify stored schema, Rename the tag prefix, the hide-empty-only operation, the legacy visibility conversion and Uninstall unused schema under Maintenance. Both groups SHALL be collapsed by default. Options SHALL indicate on its collapsed entry when a value differs from its default. Options SHALL offer its own action that starts Preview changes with the current option values, so that changed options can be applied in every Setup status, including Up to date. Uninstall unused schema SHALL be visually distinguished as destructive and SHALL retain its existing blocker check and typed confirmation. The legacy visibility conversion SHALL retain its existing preview, backup acknowledgment and exact-conversion behavior.

Setup SHALL NOT scan graph content for legacy visibility values when it opens. When a read-only check in the current graph has found legacy values, Setup SHALL show a notice above the status that names their count and links to the conversion.

Explanatory text in Setup SHALL be limited to one sentence per control or status. Necessary warnings SHALL stay at the action they concern. Release notes and background explanations SHALL NOT appear in Setup. Help or the user guide SHALL provide them.

#### Scenario: Open Setup with default options

- **WHEN** the author opens Setup with prefix "lp." and the default hide-empty preference
- **THEN** Options and Maintenance are collapsed, the remove action is not visible, and no paragraph describes release contents

#### Scenario: Apply a changed option while up to date

- **WHEN** the status is "Up to date" and the author clears "Hide empty Publisher fields in Logseq" under Options
- **THEN** the collapsed Options entry indicates a changed value, and "Review and apply" in Options starts Preview changes whose confirmation applies the option

#### Scenario: Legacy values were found

- **WHEN** a Preview visibility migration in the current graph found 38 nodes with legacy values
- **THEN** Setup shows a notice naming 38 legacy values with a route to the conversion, and the notice is absent in another graph without such a result

### Requirement: Organize the Publisher panel by author task

The Publisher panel SHALL offer Setup, Start values, Appearance and Help as navigation tabs. Help SHALL contain the tag catalogue and an entry to Diagnostics. The plugin version and an entry to Diagnostics SHALL appear in an unobtrusive panel footer, not in the header. The Selected node editor SHALL appear as a navigation tab only after the panel was opened for a node through the block context menu, the slash command or the "Publisher: edit selected node" command. The "Publisher: diagnostics" command SHALL open Diagnostics directly. Each entry point SHALL keep its existing graph-read behavior: opening Setup, Help, Appearance or Diagnostics SHALL NOT read the whole schema, and the tag catalogue SHALL load only when it is shown.

#### Scenario: Open the panel from the toolbar

- **WHEN** the author opens Publisher from the toolbar button
- **THEN** the panel shows the tabs Setup, Start values, Appearance and Help with Setup selected, and no Selected node or Diagnostics tab

#### Scenario: Open a node's editor

- **WHEN** the author chooses "Publisher: type and properties" in a block context menu
- **THEN** the panel shows the Selected node editor for that block, and the task tabs remain reachable

#### Scenario: Open Diagnostics by command

- **WHEN** the author runs "Publisher: diagnostics" from the command palette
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

- **WHEN** a non-Publisher tag titled "pub.Slide" exists and the author reviews a rename to "pub."
- **THEN** the review states that "pub.Slide" is already used by another tag and offers no confirmation
