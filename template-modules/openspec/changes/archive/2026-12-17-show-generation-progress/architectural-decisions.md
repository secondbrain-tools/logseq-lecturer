# Architectural decisions: show-generation-progress

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| ADR-suite-013, keep Tk/ttk (change `refresh-desktop-appearance`, Accepted 2026-12-10, not yet published) | Reuse existing | The bar stays a `ttk.Progressbar` in determinate mode. |
| Recognise steps by the export's `timed_step` labels, weighted by typical durations | No ADR required | A presentation choice inside the desktop composition, guarded by a contract test against a real export; recorded in design. |

## Records and publication mapping

None.

## Consistency and unresolved decisions

No open decision.
