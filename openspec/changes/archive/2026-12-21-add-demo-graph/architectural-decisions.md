# Architectural decisions for adding a Demo graph

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| App-owned, versioned module interface for App Components (ADR-interactive-app-components-001, Accepted) | Reuse existing | `lecturer-demo` implements `initializeApp` and `mountComponent` as decided. Deck-scoped state in the App's module is the case the ADR and the spec allow. |
| Catalog roots and the reviewed public inventory (ADR-suite-003, Accepted) | Reuse existing | The App enters the built-in catalog through the inventory. No root rule changes. |
| Shared application boundary and command contract (ADR-suite-014, Accepted) | Reuse existing | The demo generates through `logseq-lecturer generate` and `check`. |
| Proof captures are development output (ADR-suite-012, change `treat-proof-logs-as-development-output`, not yet published) | Reuse existing | The change stores no capture as evidence. The demo screenshots are content of the Demo graph source, a different purpose; the proposal states this under D3. |
| Keep the Demo graph as reviewed sources and build it through the plugin (D1) | New ADR | [ADR-suite-017](architectural-decisions/ADR-suite-017.md), Proposed. The choice fixes how a product deliverable is stored and built, excludes a binary source of truth, and makes the demo depend on the native harness; it needs durable rationale. |
| Ship the demonstration App as a built-in (D2) | No ADR required | Applies ADR-suite-003. The consequence, five more files in the package, is recorded in the design. |
| YAML outline files and the `yaml` development dependency (D5) | No ADR required | A reversible format choice of a development tool; recorded in the design. |
| Commit screenshots as demo assets (D3) | No ADR required | A content decision with a maintenance cost that the `demo-graph` delta bounds by the manifest rule. |

## Records and publication mapping

| Existing record / inspected basis | Change-local record | Maintained target / supersession |
| --- | --- | --- |
| None for the Demo graph. Numbers in use at `e59e825`: published up to ADR-suite-014; ADR-suite-008, 011, 012, 013, 015 and 016 in active changes. | [architectural-decisions/ADR-suite-017.md](architectural-decisions/ADR-suite-017.md) | `openspec/specs/demo-graph/architecture/ADR-suite-017.md`, with the handbook copy and index entry, at integration. Supersedes nothing. The number is checked for a collision at integration, because `distribute-for-windows-and-macos` was being edited while this plan was written. |

## Consistency and unresolved decisions

- The spec delta, the design and the ADR describe the same build path. The user confirmed the choice of ADR-suite-017 for Apply on 2026-12-12. The record keeps the status Proposed until the integration handoff accepts and publishes it.
- The user confirmed D5 (YAML) and D6 (English content) on 2026-12-12. No decision of this change is open.
- The unknowns U1 to U5 of the proposal are resolved in Apply and can remove entries from the shot list or add exclusions; neither changes a decision above.
