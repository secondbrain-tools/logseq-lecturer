# Architectural decisions: improve-pdf-readability

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Make font, text size and margin of the Document Theme tokens, not authoring fields (ADR-suite-018) | Reuse existing | They belong to a house style, not to one Publication. Accepted by the lecturer on 2026-12-14; not yet published (`declare-theme-tokens`). |
| Ship the font with the Template and capture it with the generation (ADR-suite-003) | Reuse existing | The font files are declared files of the Template, as `ship-fonts-with-themes` designs. Accepted on 2026-11-24. |
| Let **Theme font** win over the Template's Document font | No ADR required | Keeps an existing field's effect; local rule of the renderer, recorded in design. |
| Keep the Document without a Template unchanged | No ADR required | A scope choice, recorded in the proposal. |

## Records and publication mapping

None. No record is added, changed or superseded.

## Consistency and unresolved decisions

- The change depends on `declare-theme-tokens` and `ship-fonts-with-themes`. If either is altered before it is applied, this change is re-read against it.
- No architectural decision is open. The look was settled in the sample review (`design.md`).
