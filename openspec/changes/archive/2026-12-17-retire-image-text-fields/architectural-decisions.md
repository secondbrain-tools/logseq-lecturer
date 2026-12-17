# Architectural decisions: retire-image-text-fields

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Take an image from the block that holds it, not from a text field | New ADR | The rule decides how every image setting of the authoring contract is built, retires existing fields and already guides `place-logos-in-template-slots`. `architectural-decisions/ADR-suite-019.md`; status: Accepted by the lecturer on 2026-12-14. |
| Retire fields through a versioned contract revision (ADR-suite-011) | Reuse existing | The record allows a revision to retire a field and to change a label. Accepted on 2026-12-05. |
| Retire the image form of the Slide background's value | Covered by the new ADR | ADR-suite-011 names fields and choices, not kinds of a free value. ADR-suite-019 states that such a form is retired in the way a choice is. |
| Keep stored values and report them, without conversion | Reuse existing practice | The same handling as "Retire the chapter overview inputs" and the other retired fields; ADR-suite-019 lists conversion as a rejected alternative. |
| Raise the warning at the authoring boundary | No ADR required | The place where `RETIRED_INPUT` and `RETIRED_CHOICE` are raised today. Recorded in design. |

## Records and publication mapping

| Existing record / inspected basis | Change-local record | Maintained target / supersession |
| --- | --- | --- |
| None; ADR-suite-011 read on 2026-12-14 | `architectural-decisions/ADR-suite-019.md` | `openspec/specs/suite-foundation/architecture/ADR-suite-019.md`; handbook page `openspec/system-architecture/adr-suite-019.md` that includes it; one entry in `openspec/system-architecture/architectural-decisions.md` and in `openspec/system-architecture/SUMMARY.md`. Supersedes nothing. |

The number 019 is free in `openspec/specs/**/architecture/` and in the active changes on 2026-12-14; the highest number in use is 018, in `declare-theme-tokens`. Integration checks the number again.

## Consistency and unresolved decisions

- The lecturer accepted ADR-suite-019 on 2026-12-14. Acceptance is not publication: the record stays in this change until integration.
- `place-logos-in-template-slots` follows the rule and refers to this record; it does not depend on this change's code.
- Decided with the record: stored image addresses stop being rendered at once. The record lists continued rendering as a rejected alternative.
