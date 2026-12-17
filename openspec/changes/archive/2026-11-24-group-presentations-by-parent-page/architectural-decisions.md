# Architectural decision assessment

## Assessment

| Choice or existing ADR | Disposition | Reason and actual status |
| --- | --- | --- |
| ADR-suite-001, independent deployments with owned contracts | Reuse existing | Accepted. Publishing consumes native Logseq data through its existing HTTP adapter and remains deployable independently of the Authoring source. |
| Grouping in the desktop selection projection | No ADR required | It is a reversible picker feature within an existing Publishing boundary. The design and requirement delta cover the presentation behavior. |

## Records and publication mapping

The existing record at `openspec/specs/suite-foundation/architecture/ADR-suite-001.md` remains authoritative. No new record, supersession, dependency exception, or ADR-index update is needed.

## Consistency and unresolved decisions

The design preserves the existing selection-to-generation key contract and public deployment boundaries. Confirming the native representation of hierarchy on the supported host is adapter verification.
