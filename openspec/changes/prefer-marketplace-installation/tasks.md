# Tasks for Marketplace installation guidance

## 1. Establish the installation path

- [x] 1.1 Preserve existing work and snapshot protected paths before Apply, including model definitions, ADRs, the catalog and all of `openspec/specs/`. Recheck the [reviewed baseline](impact.md#reviewed-baseline).
- [x] 1.2 Verify the Marketplace identity, version display, matching release and safe installation and update steps using the [procedure checks](design.md#verification-strategy). Resolve uncertain instructions before describing them.
- [x] 1.3 Add the website navigation and standalone assertions from the verification strategy. Confirm that the current ZIP-first guidance fails the new checks.

## 2. Help authors install and update Lecturer

- [x] 2.1 Deliver the [mapped guide changes](design.md#user-documentation-plan). Make Marketplace installation lead to shared Setup and connection, separate the manual and source alternatives and distinguish the update paths.
- [x] 2.2 Align the website, README files, development guidance and [deployment overview](design.md#publication-and-reconciliation-mapping). Check the complete reader paths, including warnings, links, screenshots and the packaged instructions.

## 3. Verify and prepare the handoff

- [x] 3.1 Run the [verification strategy](design.md#verification-strategy) against the final edits. Resolve review findings and compare protected snapshots, including generated changes, additions and removals.
- [x] 3.2 Record commands, revisions, outcomes, remaining limitations and the verification conclusion in `verification.md`. Prepare `integration.json` with pending integration states and mapping references.

## Integration handoff - not executed by Apply

Separate authorization and acceptance are required to reconcile the latest baseline and merge the [website delta](specs/product-website/spec.md). Follow the [publication mapping](design.md#publication-and-reconciliation-mapping) and recheck supporting sections, links, maps and catalog. Review the [language](domain-model-changes.md) and [ADR](architectural-decisions.md) assessments for any newly required companions, including configuration and API references. Publish required companions explicitly. Unfinished required verification or publication blocks closure. Read the archive guidance and helper README and run the schema closure check before archive. Site deployment, shared writes and release publication remain separate.
