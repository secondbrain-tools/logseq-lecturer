# Architectural decisions for stable build artifacts

## Assessment

| Choice or existing ADR | Disposition | Reason and status |
| --- | --- | --- |
| ADR-suite-001 | Reuse existing | Publishing retains its deployment boundary and ownership of the export lifecycle. Accepted. |
| Incremental filesystem publication | New ADR | Reusing stable build files changes the consistency and recovery guarantees for direct filesystem readers. Proposed in ADR-suite-004. |

## Records and publication mapping

| Existing basis | Change-local record | Maintained target |
| --- | --- | --- |
| GenerationPublisher pointer protocol and the foundation Publish generation requirement | [ADR-suite-004](architectural-decisions/ADR-suite-004.md) | `openspec/specs/suite-foundation/architecture/ADR-suite-004.md` |
| Handbook ADR index, wrappers and summary | Link ADR-suite-004 through the existing inclusion convention at integration. | `openspec/system-architecture/architectural-decisions.md`, `adr-suite-004.md` and `SUMMARY.md` |

## Consistency and unresolved decisions

The proposed decision implements incremental build publication and interruption recovery in the requirement delta. The runtime generation schemas retain their meaning independently of the build layout. Confirm the identifier and actual decision status at integration.
