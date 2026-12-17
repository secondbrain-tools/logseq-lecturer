# Architectural decisions: fill-slide-footer-from-publication

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Add the footer texts as authoring fields, not as Theme tokens (ADR-suite-018) | Reuse existing | The record admits a field when authors need the value in Logseq. A footer text is content of one Publication. Accepted by the lecturer on 2026-12-14; not yet published (`declare-theme-tokens`). |
| Publish the fields through an additive, versioned contract revision (ADR-suite-011) | Reuse existing | Three fields are added; no identity, scope or choice changes. Accepted. |
| Keep the footer's number apart from the Slide reference (ADR-suite-005) | Reuse existing | `{slide}` is the position in the generated Presentation. The plugin does not compute or preview it. Accepted. |
| Replace placeholders in Publishing, not in the plugin | No ADR required | Applies ADR-suite-005: the extension does not evaluate effective settings or generated Slides. |
| Take the date's form from the Date format of `add-date-format-setting` | No ADR required | Reuses the formatted date of the Publication; decided by the lecturer on 2026-12-14. |
| No footer default in a Theme | No ADR required | Keeps the existing limit of a Theme's defaults to its appearance fields (ADR-suite-003). Lifting it is a decision for a later change if a branded Theme needs it. |

## Records and publication mapping

None. No record is added, changed or superseded.

## Consistency and unresolved decisions

- The change relies on ADR-suite-018, which is published with `declare-theme-tokens`. This change does not depend on that change's code.
- No decision is open. The lecturer accepted the name `{none}` on 2026-12-14 (`proposal.md`).
