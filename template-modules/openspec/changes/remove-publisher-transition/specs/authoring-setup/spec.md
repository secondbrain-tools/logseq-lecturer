# Delta: authoring-setup

## MODIFIED Requirements

### Requirement: Keep options and maintenance secondary

Setup SHALL group the reset of renamed tags and the hide-empty preference under Options. It SHALL group Verify stored schema, Rename the tag prefix, the hide-empty-only operation, the legacy visibility conversion and Uninstall unused schema under Maintenance. Both groups SHALL be collapsed by default. Options SHALL indicate on its collapsed entry when a value differs from its default. Options SHALL offer its own action that starts Preview changes with the current option values, so that changed options can be applied in every Setup status, including Up to date. Uninstall unused schema SHALL be visually distinguished as destructive and SHALL retain its existing blocker check and typed confirmation. The legacy visibility conversion SHALL retain its existing preview, backup acknowledgment and exact-conversion behavior.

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

#### Scenario: Open Setup in a graph that still contains Publisher definitions

- **WHEN** the author opens Setup and runs Preview changes in a graph whose nodes carry tags and values of the namespace `logseq-publisher`
- **THEN** Maintenance lists Verify stored schema, Rename the tag prefix, the hide-empty-only operation, the legacy visibility conversion and Uninstall unused schema, and Setup shows no Publisher notice and no Publisher action

## REMOVED Requirements

### Requirement: Detect Publisher data

**Reason**: Migrate from Publisher was a temporary transition feature of the rename to Logseq Lecturer. The user confirmed on 2026-12-07 that the user's graphs are migrated and on 2026-12-08 asked to remove the transition.
**Migration**: None in this release. A graph that still needs the migration must be migrated with Lecturer 0.10.0 before it is opened with a later release.

### Requirement: Review a migration from Publisher

**Reason**: Part of the removed transition feature Migrate from Publisher (see "Detect Publisher data").
**Migration**: None in this release; Lecturer 0.10.0 provides the review.

### Requirement: Choose the prefix and find conflicts in a migration review

**Reason**: Part of the removed transition feature Migrate from Publisher (see "Detect Publisher data").
**Migration**: None in this release; Lecturer 0.10.0 provides the prefix choice and conflict report.

### Requirement: Migrate from Publisher

**Reason**: Part of the removed transition feature Migrate from Publisher (see "Detect Publisher data").
**Migration**: None in this release; Lecturer 0.10.0 performs the migration. Publisher definitions that remain in a graph are left unchanged by every remaining Lecturer process.

### Requirement: Verify a migration before removing Publisher definitions

**Reason**: Part of the removed transition feature Migrate from Publisher, including Remove Publisher definitions (see "Detect Publisher data").
**Migration**: None in this release. An author who wants to delete remaining Publisher definitions uses Lecturer 0.10.0 or deletes them in Logseq.
