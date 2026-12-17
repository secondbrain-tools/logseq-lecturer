# Architectural decisions: Treat proof logs as development output

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Proof logs are development output, not tracked records | New ADR | It reverses the durable practice of keeping imported and new evidence, which `suite-foundation` required. Proposed in [ADR-suite-012](architectural-decisions/ADR-suite-012.md). |
| ADR-suite-001 (monorepo import, `import-manifest.json` provenance) | Reuse existing | Source provenance stays; the migration check accepts declared removed prefixes. Accepted. |
| ADR-suite-002 (AppImage, coordinated versions, historic receipts) | Reuse existing | Active receipts are still not re-sealed; deleting superseded receipts does not contradict the decision. Accepted. |
| Location of the frozen contract baseline | No ADR required | The design keeps the existing paths. Moving them would be an open design choice, not a new architectural decision. |

## Records and publication mapping

| Existing basis | Change-local record | Maintained target |
| --- | --- | --- |
| `suite-foundation` requirement "Preserve a traceable monorepo snapshot"; the user's decision of 2026-12-09 | [ADR-suite-012](architectural-decisions/ADR-suite-012.md) | `openspec/specs/suite-foundation/architecture/ADR-suite-012.md` |
| Handbook ADR index, wrappers and summary | Link ADR-suite-012 through the existing inclusion convention at integration | `openspec/system-architecture/architectural-decisions.md`, `adr-suite-012.md` and `SUMMARY.md` |

## Consistency and unresolved decisions

The requirement delta owns the rule and the terms; the ADR owns the rationale; the design owns the tools, paths and checks. The status stays Proposed until the user accepts the result. Confirm the identifier at integration; `ADR-suite-012` is the next free number in the repository.
