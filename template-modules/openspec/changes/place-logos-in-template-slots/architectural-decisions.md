# Architectural decisions: place-logos-in-template-slots

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Make a logo slot a Template-declared Theme token (ADR-suite-018) | Reuse existing | A slot is a named appearance value that the Template declares and the Theme sets. The record covers it; the type `image` is a further value type. Accepted by the lecturer on 2026-12-14; not yet published (`declare-theme-tokens`). |
| Capture a Theme's files with the generation (ADR-suite-003) | Reuse existing | The file of an image token is a declared file of the Theme and is captured like a resource role. Accepted on 2026-11-24. |
| Add the Logo block type and its fields by an additive contract revision (ADR-suite-011) | Reuse existing | One type and two fields are added; nothing existing changes. Accepted. |
| Set an image from the graph only through a block that holds it, never through a text field (ADR-suite-019) | Reuse existing | The record decides this for every image setting; the Logo block is its first new case. Accepted by the lecturer on 2026-12-14; not yet published (`retire-image-text-fields`). |
| Read the Logo blocks under the Design profile during Capture snapshot | No ADR required | Uses the existing repository adapter and the snapshot's existing notion of support rows, assets and dependencies. Recorded in design. |
| Keep the Theme resource `presentation-logo` as a fallback instead of converting it | No ADR required | A compatibility choice inside one rule (`logo_for`), reversible. |

## Records and publication mapping

None. No record is added, changed or superseded.

## Consistency and unresolved decisions

- The change depends on ADR-suite-018 and on the token mechanism of `declare-theme-tokens`, and on the dark mark of `add-inverse-slide-variant`. If either change is altered before it is applied, this change is re-read against it.
- The rule "no text field for an image" is ADR-suite-019 in the change `retire-image-text-fields`. This change follows the record and does not depend on that change's code.
- No architectural decision of this change is open.
