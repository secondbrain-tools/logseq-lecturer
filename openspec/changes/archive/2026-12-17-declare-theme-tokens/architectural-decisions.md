# Architectural decisions: declare-theme-tokens

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Compose a Theme against a Template through the appearance interface (ADR-suite-003) | Reuse existing | The change keeps the interface ID, the single parent and the priority of the derived Theme. Accepted on 2026-11-24. |
| Add appearance values as Template-declared Theme tokens before authoring fields | New ADR | The choice decides how every later value of entry A16 is added and where the boundary to the authoring contract lies. `architectural-decisions/ADR-suite-018.md`; status: Accepted by the lecturer on 2026-12-14. |
| Add or revise authoring fields through versioned extensions (ADR-suite-011) | Reuse existing, not applied | No field is added or revised. The record governs the later changes that give a token a field. Accepted on 2026-12-05. |
| Carry a Design profile's token value in the existing field **Theme extensions** | No ADR required | Part of ADR-suite-018; the field, its validation and its scope are unchanged. |
| Write tokens as custom properties `--pub-token-<name>` and as a member of `pub-theme` | No ADR required | A representation inside two existing adapters, reversible by a later change. Recorded in design. |

## Records and publication mapping

| Existing record / inspected basis | Change-local record | Maintained target / supersession |
| --- | --- | --- |
| None; ADR-suite-003 and ADR-suite-011 read on 2026-12-14 | `architectural-decisions/ADR-suite-018.md` | `openspec/specs/suite-foundation/architecture/ADR-suite-018.md`; handbook page `openspec/system-architecture/adr-suite-018.md` that includes it; one entry in `openspec/system-architecture/architectural-decisions.md` and in `openspec/system-architecture/SUMMARY.md`. Supersedes nothing. |

The number 018 is free in `openspec/specs/**/architecture/` and in the active changes on 2026-12-14 (the active changes use 006, 008, 011, 012, 013, 015 and 017). Integration checks the number again.

## Consistency and unresolved decisions

- The lecturer accepted the record on 2026-12-14. Acceptance is not publication: the record stays in this change until integration.
- Model, spec deltas and design use the term Theme token as `domain-model-changes.md` defines it, and the order of resolution as the requirement "Declare and resolve Theme tokens" states it.
- No decision is open. The places and the colour of the second accent were decided by the lecturer on 2026-12-14 (`proposal.md`, "Decisions and risks").
