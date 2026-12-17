# Architectural decisions: ship-fonts-with-themes

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Add the heading font as a Theme token, not as an authoring field (ADR-suite-018) | Reuse existing | The record decides this for every new appearance value. Accepted by the lecturer on 2026-12-14; not yet published (`declare-theme-tokens`). |
| Compose a Theme's resources against a Template and capture them with the generation (ADR-suite-003) | Reuse existing | Font files are declared resources of a Template or Theme and are captured like a cover or a stylesheet. Accepted on 2026-11-24. |
| Make only shipped and bundled families available; ignore the fonts of the machine | No ADR required | Applies the baseline requirement "Ship a captured and compatible resource closure" and keeps the compiler's existing setting `ignore_system_fonts`. No new rule is introduced. |
| Read family, weight and style of a file with the font reader of the Typst binding, for both outputs | No ADR required | A choice inside the existing compiler boundary, reversible by replacing one function. Recorded in design with its reason: both outputs agree on a file, and no weight is written by hand. |
| Keep an unavailable family a notice with a fallback, and make a wrong declaration a failure | No ADR required | Keeps today's behaviour for the field and applies the existing rule for a missing declared asset. Recorded in the proposal. |

## Records and publication mapping

None. No record is added, changed or superseded.

## Consistency and unresolved decisions

- The change depends on ADR-suite-018 and on the token mechanism of `declare-theme-tokens`. If that change is altered before it is applied, the token type `font` and the token `font-heading` here are re-read against it.
- No architectural decision is open. Open and not architectural: whether the copies under `resources/theme-fonts/` are needed (`design.md`, "Remaining choices").
