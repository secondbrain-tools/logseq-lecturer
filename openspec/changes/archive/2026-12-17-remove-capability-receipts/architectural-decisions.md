# Architectural decisions: remove-capability-receipts

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Generate without capability receipts | New ADR | It removes a gate that every future template and renderer change had to serve. `architectural-decisions/ADR-suite-020.md`; accepted by the lecturer on 2026-12-15. |
| Proof logs are development output (ADR-suite-012, not yet published) | Reuse existing | Reports stay below `output/`. Its passage on receipts loses its subject. |

Maintained target: `openspec/specs/suite-foundation/architecture/ADR-suite-020.md`. The number is free in the maintained tree and in the active changes on 2026-12-15.
