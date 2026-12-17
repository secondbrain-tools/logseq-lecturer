# Architectural decisions: Native App Components

## Assessment

| Choice or existing ADR | Disposition | Reason and actual status |
| --- | --- | --- |
| ADR-suite-001 and the independent Authoring and Publishing packages | Reuse existing | Share an owned data contract. Keep native schema and browser implementation in their respective deployments. |
| Ownership of interactive placement and Reveal lifecycle | New ADR | The boundary becomes a compatibility commitment for app authors. The change-local decision is proposed. |

## Records and publication mapping

| Inspected basis | Change-local record | Maintained target |
| --- | --- | --- |
| Captured manifest client injection, legacy slot registries, and the native Reveal runtime | [ADR-interactive-app-components-001](architectural-decisions/ADR-interactive-app-components-001.md) | `openspec/specs/interactive-app-components/architecture/ADR-interactive-app-components-001.md`. Add a navigable entry to `openspec/system-architecture/architectural-decisions.md` after explicit publication. |

## Consistency and unresolved decisions

The proposal uses typed placement and one Publisher-owned Reveal deck. The
contract keeps the app implementation independent of the Logseq schema and
Theme. No existing record is superseded. Confirm the record's identity and
decision authority at integration. Model resource availability is an app
qualification condition described in the design.

The artifact editing refinement reuses the native data format and existing
guarded save boundary. No additional ADR is required.

The Document fallback cue uses existing outline and inspector rendering and the
existing Visibility field. No additional ADR is required.

The title hierarchy reuses the existing display boundary. No additional ADR
is required.

Large app resources reuse the immutable resource cache and the existing
generation collection lease. The in-memory versus disk representation is
private to Publishing and requires no additional ADR.
