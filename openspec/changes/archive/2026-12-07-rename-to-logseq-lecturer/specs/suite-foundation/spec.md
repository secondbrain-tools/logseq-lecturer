# Delta: suite-foundation

## MODIFIED Requirements

### Requirement: Install schema

The Authoring installation process SHALL preserve existing owned identities and values when applying additive native definitions. Owned definitions SHALL be those in the plugin namespace `logseq-lecturer`. Install schema SHALL NOT create, change or remove definitions of the Publisher namespace `logseq-publisher`; transfer from that namespace is owned by Migrate from Publisher in `authoring-setup`. Reload alone SHALL NOT migrate graph content.

Install / update, Preview changes and Verify stored schema SHALL allow up to 30 seconds per DataScript query and report a pending query after eight seconds. The immediate read-back after a new property write SHALL name the property in the wait message. The operations SHALL continue on the same query and require normal stored schema verification before reporting installation success. If a query expires during Install / update, the installer SHALL stop, report the last installer step and underlying query failure, and direct the operator to preview changes before retrying. It SHALL NOT automatically reissue the read, repeat the write or roll back completed writes. Other operations and non-DataScript reads retain their existing deadlines.

#### Scenario: Reload the plugin

- **WHEN** an existing installation is reloaded without applying Setup
- **THEN** authored graph content is not migrated

#### Scenario: Install next to existing Publisher definitions

- **WHEN** Install / update runs in a graph that contains Publisher tags and fields with values
- **THEN** the Lecturer tags and fields are created with titles under the prefix "ll.", and every Publisher definition, tag assignment and value is unchanged afterwards

#### Scenario: Update continues after a slow property read-back

- **WHEN** an update adds a property and the host returns its definition 12 seconds after the read-back query begins
- **THEN** the report shows the pending property while the query runs, the update issues one property write and one immediate read-back for it, and the installer continues to stored schema verification

#### Scenario: The property read-back never responds

- **WHEN** the host acknowledges the property write but the immediate DataScript query remains pending at 30 seconds
- **THEN** the installation report identifies the unverified property and directs the operator to Preview changes, with no further schema steps or automatic retry

#### Scenario: Update continues after a slow tag identity check

- **WHEN** Install / update reaches a new field attachment and its native tag identity query returns a matching tag after 12 seconds
- **THEN** the operation report records that the query is pending before any attachment write and the installer attaches and verifies the field when that same query returns

## ADDED Requirements

### Requirement: Report an unmigrated Publisher graph

Capture snapshot SHALL read only definitions of the namespace `logseq-lecturer`. When a requested publication carries no Lecturer publication type but carries the Publisher publication type, Publishing SHALL report the diagnostic `PUBLISHER_GRAPH_NOT_MIGRATED` for that node, naming Migrate from Publisher in the Lecturer plugin as the remedy, and SHALL produce no output for it.

#### Scenario: Export from a graph that was not migrated

- **WHEN** the author selects a page that is tagged only with the Publisher publication tag and starts an export
- **THEN** Logseq Lecturer reports `PUBLISHER_GRAPH_NOT_MIGRATED` with the page as source location and the hint to run Migrate from Publisher, and writes no output files

#### Scenario: Export after migration

- **WHEN** the same page carries both the Publisher and the Lecturer publication tag after Migrate from Publisher
- **THEN** the export reads the Lecturer values only and writes the output to the location used before the migration
