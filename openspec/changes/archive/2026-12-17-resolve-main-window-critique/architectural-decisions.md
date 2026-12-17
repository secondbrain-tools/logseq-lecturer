# Architectural decisions: resolve-main-window-critique

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| ADR-suite-013, keep Tk/ttk with an Xft-capable Tk (change `refresh-desktop-appearance`, Accepted 2026-12-10, not yet published) | Reuse existing | The change stays inside the Tk adapter and the shared theme. |
| Watcher reports run outcomes through a callback | No ADR required | Extends the generator's existing callback pattern (`status_change_callback`); reversible and module-internal. Recorded in design. |
| Read-only Look resolution through `UiCalls` | Not applicable | Removed during Apply on 2026-12-10 by the user's decision (proposal, "Decisions and risks"); no code was added. |
| Generate and Present as a combined desktop action | No ADR required | A user-facing action that composes two existing processes; decided by the user on 2026-12-10 and recorded in proposal and design. |

## Records and publication mapping

None.

## Consistency and unresolved decisions

No open decision. The change depends on the integration of `refresh-desktop-appearance` for ADR-suite-013 and for the requirements it modifies.
