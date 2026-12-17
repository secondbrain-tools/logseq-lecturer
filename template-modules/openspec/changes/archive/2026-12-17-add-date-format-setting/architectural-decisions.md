# Architectural decisions: add-date-format-setting

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Add the date format as an authoring field, not as a Theme token (ADR-suite-018) | Reuse existing | The record admits a field when authors need the value in Logseq; the lecturer asked for it on the Publication and the Design profile. ADR-suite-018 accepted by the lecturer on 2026-12-14; not yet published (`declare-theme-tokens`). |
| Publish the field through an additive, versioned contract revision (ADR-suite-011) | Reuse existing | One field is added; nothing existing changes. Accepted. |
| Format the date in Publishing instead of in each Template | No ADR required | A local rule of the metadata, reversible, recorded in design. It removes a duplicated formatting from Suite Default. |
| A fixed list of formats instead of a free pattern | No ADR required | A scope choice decided by the lecturer on 2026-12-14 and recorded in the proposal; a later revision can add choices. |

## Records and publication mapping

None. No record is added, changed or superseded.

## Consistency and unresolved decisions

- `fill-slide-footer-from-publication` drops its Template block for the date's form and uses this change's formatted date; its artifacts are aligned in the same planning step.
- No decision is open.
