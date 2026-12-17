# Architectural decisions for faster generation and preview

## Assessment

| Choice or existing ADR | Disposition | Reason and status |
| --- | --- | --- |
| ADR-suite-001 and ADR-interactive-app-components-001 | Reuse existing | Accepted suite and App Component ownership remain the basis for the new delivery path. |
| Incremental stable build in ADR-suite-004 | Reuse the accepted decision | This proposal improves verification reuse around the existing writer and keeps the accepted publication guarantees. |
| Separate live, HTML revision and resource addressing | New ADR | Cacheable relative URLs across revisions change how delivery proves ownership, retention and version consistency. ADR-suite-008 is proposed. |

## Records and publication mapping

| Existing basis | Change-local record | Maintained target |
| --- | --- | --- |
| Generation pointer and native preview delivery | [ADR-suite-008](architectural-decisions/ADR-suite-008.md) | `openspec/specs/suite-foundation/architecture/ADR-suite-008.md` |
| Handbook inclusions and decision navigation | Link the maintained record after publication. | `openspec/system-architecture/adr-suite-008.md`, `architectural-decisions.md` and `SUMMARY.md` |

## Consistency and unresolved decisions

The proposed decision retains generation identity, authored app interfaces and static file layout. Confirm ADR identifier availability and actual disposition during integration. File-version cache details and scheduling intervals remain in the design and requirement delta.
