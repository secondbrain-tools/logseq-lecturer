# ADR-suite-020: Generate without capability receipts

Status: Accepted
Date: 2026-12-15
Scope: Publishing (Template composition, Publish generation)
Provenance: The lecturer asked on 2026-12-15 whether IDs and receipts are needed at all, and decided to remove the receipts after a comparison of outputs with and without them.

## Context

During the migration to the native renderers, generation was allowed only for features that a proof run had recorded for a template. The records are stored in the package and name the template's ID. The migration is complete. Hash comparison was later made optional, so a record no longer says anything about the files in use. A template copy has no records and cannot be generated. Each change to the renderer or to Suite Default required a new proof run and a new record.

## Decision

Generation does not require a record that a template was proved. Tests prove that Suite Default renders correctly. A template is identified by its ID for selection only.

## Alternatives considered

- **A copy names its original and uses its receipts.** It repairs copies but keeps the upkeep, and a template written from scratch stays excluded.
- **A missing receipt becomes a warning.** The warning would appear for every custom template and would tell its author nothing to act on.

## Consequences

- Copies and templates written from scratch can be generated.
- A renderer or template change needs its tests, and no resealing.
- A fault in a custom template shows in its output or as a generation error, not as a refusal in advance.
