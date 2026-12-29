# ADR-suite-021: Store arrangement choices and derive structure in Plan output

Status: Proposed  
Date: 2026-12-20  
Scope: Authoring and Publishing

## Context

The plugin can preview a selection before saving. Only Publishing has the captured occurrences, output exclusions and resolved settings for an actual export. A cell can contain a whole outline, and a branch can be a Tree in one output and plain content in the other. The HTML and Typst adapters need to agree on which source belongs in each cell.

## Decision

Propose storing the author's choice and options on the owner. Derive the target's interpretation from the snapshot in Publishing and pass the same logical structure to either renderer. Authoring computes an advisory preview from loaded data. Use shared input and expected-result fixtures across the separately deployed runtimes to detect drift.

## Alternatives considered

Persisting derived row assignments on the children would make changes to headings, order or visibility require graph repair. Deriving axes separately in each renderer would allow a PDF to associate a value with a different heading from the Slide. Making the app a live dependency of the editor would couple ordinary editing to a running Publishing session.

## Consequences

The saved representation stays small and output planning remains reproducible from the snapshot. Preview and export implementations need parity checks. A preview cannot promise final visibility or fit. An intentional Group remains a native outline edit visible to other consumers.

## References

[Contract ownership](../../../../contracts/README.md), [foundation map](../../../specs/suite-foundation/architecture/implementation-map.md) and [Arrange requirements](../specs/arrange-outline/spec.md). Rebase the links when publishing this record.
