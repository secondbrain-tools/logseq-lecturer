# Architectural decisions: add-inverse-slide-variant

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Add the inverse colours as Template-declared Theme tokens (ADR-suite-018) | Reuse existing | The record decides this for every new appearance value. Accepted by the lecturer on 2026-12-14; not yet published (`declare-theme-tokens`). |
| Add the Slide's variant as an authoring field (ADR-suite-018, ADR-suite-011) | Reuse existing | ADR-suite-018 admits a field when authors need the value in Logseq; which Slide is inverse is decided per Slide by the author. The field is added by an additive contract revision. Both accepted. |
| Let the Template declare the variants it supports (ADR-suite-003) | Reuse existing | Follows the composition of Themes against what a Template declares, as `title-slide-styles` does. Accepted on 2026-11-24. |
| Report an unsupported variant as a notice instead of failing | No ADR required | A local rule of one requirement, recorded in the proposal with its reason and its difference from the Title Slide style. |
| Decide in the app whether a Slide is dark and pass a mark to the Template | No ADR required | A small addition to the values a Template receives, reversible, recorded in design. |
| A default variant on Publication and Design profile, and a Chapter-start variant | No ADR required | Uses the existing resolution of a field through Publication and Design profile, as the transition and the Chapter-start settings do. Decided by the lecturer on 2026-12-14 and recorded in the proposal. |

## Records and publication mapping

None. No record is added, changed or superseded.

## Consistency and unresolved decisions

- The change depends on ADR-suite-018 and on the token mechanism of `declare-theme-tokens`. If that change is altered before it is applied, the three tokens here are re-read against it.
- No architectural decision is open.
