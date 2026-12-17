# Architectural decisions: Simplify the Setup panel

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Derive Setup status from the plugin-local checkpoint without graph reads on open | No ADR required | This applies the existing design rule that Setup does not read the schema on open (`src/main.js`) and the existing plugin-local checkpoint. It is reversible and documented in [design.md](design.md#approach-and-decisions). |
| New pure presentation module `setup-status.js` | No ADR required | It follows the existing pure presentation classification and negative controls in the suite foundation implementation map. |
| Panel navigation reduced to task tabs | No ADR required | A user-interface organization choice with no architectural consequence. It is governed by the `authoring-setup` requirement. |
| ADR-suite-001, ADR-suite-002, ADR-suite-003, adr-interactive-app-components-001 | Reuse existing | Not affected. Authoring and Publishing boundaries, contracts and distribution are unchanged. |

## Records and publication mapping

No new or superseding records.

## Consistency and unresolved decisions

The model assessment, the `authoring-setup` delta and the design use the same five Setup status values and the same operation-to-label mapping. The user decided on 2026-12-01 that the backup confirmation is a reminder sentence without a checkbox. This decision does not affect architecture. No open decision blocks Apply.
