# Architectural decisions: Refine the content ribbons

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| ADR-suite-001, Snapshot monorepo with owned deployment boundaries | Reuse existing | Accepted. Authoring and Publishing change within their own deployments. The contract extension is packaged as before. |
| ADR-suite-011, Retire and revise authoring fields through versioned extensions | Reuse existing | Accepted. The ten fields are retired with `reviseFields` in one new extension, as `unify-media-sizing` did. No identity or scope property is revised. |
| Pure presentation model with a separately checked view and save boundary | Reuse existing | Established by the implementation map sections "Task-oriented Edit publication binding" and "Enforced dependencies". The row arrangement and the retired-input disclosure belong to the pure model. |
| Rule-and-gap separation, inline titles and an arrangement per tab | No ADR required | Reversible presentation choices within Authoring. The author chose them on 2026-12-09 from compared mock-ups. They are specified in the `authoring-ribbons` delta. |
| Ribbon labels that differ from native choice labels | No ADR required | Already practised for Visibility. Native labels, search names and stored keys stay. |

## Records and publication mapping

| Existing record / inspected basis | Change-local record | Maintained target / supersession |
| --- | --- | --- |
| `openspec/specs/suite-foundation/architecture/ADR-suite-011.md` | None | Unchanged. No record is created or superseded. |

## Consistency and unresolved decisions

The deltas own the behaviour. `design.md` owns the row arrangement per tab, the field list of the extension and the module placement.

No decision is open. On 2026-12-09 the author accepted the loss of document chapter-local contents lists caused by retiring the chapter overview.
