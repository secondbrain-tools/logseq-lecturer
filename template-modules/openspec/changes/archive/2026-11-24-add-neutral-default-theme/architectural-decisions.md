# Architectural decisions: add-neutral-default-theme

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| ADR-suite-001: owned deployment boundaries and runtime independence. | Reuse existing. | The new artifact is packaged inside Publishing; Authoring contracts remain data inputs. The accepted record is unchanged. |
| New template ID, standalone declared resources, local appearance files and fallback value. | No ADR required. | These are reversible adapter/configuration choices using the established catalog, capture and rendering interfaces. No new dependency exception, public native schema or architectural mechanism is proposed. Rationale and risks belong to design.md. |

## Records and publication mapping

No new or superseding ADR, record companion or status change is needed. Retain `openspec/specs/suite-foundation/architecture/ADR-suite-001.md` and the handbook ADR index unchanged. No placeholder record is created.

## Consistency and unresolved decisions

The capability specializes existing Publishing processes, consistent with the no-change model assessment. The user's fallback confirmation is recorded in proposal.md; it is not acceptance of a new architectural decision or authorization to publish protected content. No unresolved architectural choice blocks implementation. Any future proposal for general template inheritance or new native glyph fields needs a fresh assessment rather than being included implicitly.
