# Architectural decisions: add-tray-icon

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| ADR-suite-013, keep Tk/ttk with an Xft-capable Tk (change `refresh-desktop-appearance`, Accepted 2026-12-10, not yet published) | Reuse existing | The window, the menu and the fallback tray icon (`tk systray`) stay Tk. |
| Show the tray icon as a StatusNotifierItem over D-Bus with `jeepney` | New ADR | [ADR-suite-015](architectural-decisions/ADR-suite-015.md), Accepted by the user on 2026-12-11, not yet published. Changed in Apply: planning chose `tk systray` without a new dependency ("No ADR required"); on KDE Plasma its icon received no clicks (`verification.md`, task 2.3), and the user chose the D-Bus adapter with a new runtime dependency, a durable and consequential choice. |
| One badge chosen by priority | No ADR required | A presentation choice inside the desktop composition; recorded in design. |

## Records and publication mapping

| Basis | Record | Publication target |
| --- | --- | --- |
| Design, "Tray adapter"; `app/ui/status_notifier.py` | [ADR-suite-015](architectural-decisions/ADR-suite-015.md) | `openspec/specs/suite-distribution/architecture/ADR-suite-015.md`; handbook include page `openspec/system-architecture/adr-suite-015.md`, its entry in `architectural-decisions.md` and `SUMMARY.md`. Supersedes nothing. |

## Consistency and unresolved decisions

No open decision. The change depends on the integration of `refresh-desktop-appearance` for ADR-suite-013. Check the number ADR-suite-015 against active changes again at integration: ADR-suite-014 is proposed by `add-command-line-automation`.
