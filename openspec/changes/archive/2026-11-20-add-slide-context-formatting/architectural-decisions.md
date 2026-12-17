# Architectural decisions: add-slide-context-formatting

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| ADR-suite-001 context ownership and packaged consumer contracts. | Reuse existing. | Authoring owns menu selection and guarded editing; Publishing owns existing interpretation/output. No boundary or storage representation changes. |
| A content-derived field subset and one existing editor for explicitly tagged content. | No ADR required. | This is a reversible application/UI refinement approved by the user on 2026-11-20, using existing field identities and injected host capabilities. It requires no dependency exception or new service. |
| Reuse existing general Figure captions; defer Listings. | No ADR required. | This applies existing semantics and avoids introducing a new architectural/data choice. Separate numbering/listing concepts are outside this change. |

## Records and publication mapping

Create no new or superseding record. Preserve `openspec/specs/suite-foundation/architecture/ADR-suite-001.md`, actual status and handbook index. The implementation-map companion mapped by design.md was refreshed during Apply and published during authorized local integration; verification.md records the reviewed basis.

## Consistency and unresolved decisions

The capability owns the revised field/interaction boundary; domain-model-changes.md records unchanged meanings. Old native-host/HTML results prove the earlier code implementation, not the revised menu or table caption procedure. The task list and current verification conclusion record qualification of the revised scope. If Apply discovers that a producer/consumer schema change is necessary, reassess its exact scope before proceeding; no new model or ADR is presumed now.
