# Architectural decisions for readable hierarchical output paths

## Assessment

| Choice or existing ADR | Disposition | Reason and actual status |
| --- | --- | --- |
| ADR-suite-004 | Reuse existing | Generation publication remains authoritative. The separately installed Current build remains ordinary files and continues to reconcile incrementally. |
| ADR-suite-008 | Reuse proposed delivery boundary | The active preview change keeps identity-based URLs and leased delivery. The location lookup changes the disk mapping behind that boundary. |
| Metadata-backed location lookup for committed and historical Generations | New ADR | Decoupling identity lookup and retention from the directory structure changes the storage and upgrade protocol. ADR-suite-009 is proposed. |

## Records and publication mapping

| Existing basis | Change-local record | Maintained target |
| --- | --- | --- |
| Fixed path layout in the artifact lifecycle contract | [ADR-suite-009](architectural-decisions/ADR-suite-009.md) | `openspec/specs/suite-foundation/architecture/ADR-suite-009.md` |
| Existing handbook decision navigation | Link the approved record when published | `openspec/system-architecture/adr-suite-009.md`, `architectural-decisions.md` and `SUMMARY.md` |

## Consistency and unresolved decisions

The proposed decision preserves Generation identity and the independent Current build. Verify the decision number and disposition against the integrated baseline before publishing. The naming options and allocation sequence belong to the owning requirement and design.
