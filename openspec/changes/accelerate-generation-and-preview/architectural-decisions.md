# Architectural decisions for faster generation and preview

## Assessment

| Choice or existing ADR | Disposition | Reason and status |
| --- | --- | --- |
| ADR-suite-001 and ADR-interactive-app-components-001 | Reuse existing | Accepted suite and App Component ownership remain the basis for the new delivery path. |
| Incremental stable build in ADR-suite-004 | Reuse the accepted decision | This proposal improves verification reuse around the existing writer and keeps the accepted publication guarantees. |
| ADR-suite-010 | Reuse the accepted decision | Direct Output selects a completed revision. Generation History retains the pin and lease rules. |
| Desktop watcher ownership | Apply the existing local publication coordination model | A nonblocking lock scopes background monitoring to a Publication at one artifact root. Generation ordering, manual export behavior and durable publication formats are unchanged. |
| Optional paired observations | Apply existing Publishing boundaries | The desktop retains selection, reconciliation and publication authority. The loopback protocol and temporary pairing key are replaceable adapter details documented in the design. |
| Separate live, HTML revision and resource addressing | New ADR | Cacheable relative URLs across revisions change how delivery proves ownership, retention and version consistency. ADR-suite-008 is proposed. |

## Records and publication mapping

| Existing basis | Change-local record | Maintained target |
| --- | --- | --- |
| Completed output selection and native preview delivery | [ADR-suite-008](architectural-decisions/ADR-suite-008.md) | `openspec/specs/suite-foundation/architecture/ADR-suite-008.md` |
| Handbook inclusions and decision navigation | Link the maintained record after publication. | `openspec/system-architecture/adr-suite-008.md`, `architectural-decisions.md` and `SUMMARY.md` |

## Consistency and unresolved decisions

The proposed decision retains generation identity, authored app interfaces and static file layout. ADR-suite-008 is available in the reviewed catalog. Recheck availability and record the actual disposition during integration. File-version cache details and scheduling intervals remain in the design and requirement delta.
