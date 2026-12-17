# Architectural decisions: add-dark-colour-scheme

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| ADR-suite-013, keep Tk/ttk with an Xft-capable Tk (change `refresh-desktop-appearance`, Accepted 2026-12-10, not yet published) | Reuse existing | Both colour schemes are tokens of the same ttk theme on `clam`. |
| Read the system preference from the XDG Desktop Portal through the `gdbus` tool | No ADR required | An optional host read behind one module, with a fallback to Light; reversible without effect on other code. A D-Bus library would add a dependency for one value. Recorded in design. |
| Recolour open windows instead of rebuilding them | No ADR required | Internal to the Tk adapter; recorded in design. |

## Records and publication mapping

None.

## Consistency and unresolved decisions

No open decision. The change depends on the integration of `refresh-desktop-appearance` for ADR-suite-013.
