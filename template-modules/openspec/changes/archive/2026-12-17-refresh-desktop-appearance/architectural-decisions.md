# Architectural decisions: refresh-desktop-appearance

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Keep Tk/ttk and embed an Xft-capable Tk from python-build-standalone `20261208` | New ADR | ADR-suite-013, Accepted by the user on 2026-12-10, not yet published. The framework choice is a durable, consequential decision of the user, and the interpreter change amends the pin of ADR-suite-002. |
| ADR-suite-002, Embedded CPython AppImage and coordinated versions | Reuse existing, amended in one statement | Accepted 2026-11-18. The AppDir, subprocess and version-coordination decisions stay. ADR-suite-013 replaces only the stated interpreter version. |
| Shared desktop theme module and named ttk styles | No ADR required | A reversible adapter-internal design choice; recorded in design. |
| Visual direction of the main window | No ADR required | The user chose a project-owned theme on `clam` on 2026-12-10. It adds no dependency and is recorded in design and, after Apply, in `apps/lecturer-app/DESIGN.md`. |

## Records and publication mapping

| Existing record / inspected basis | Change-local record | Maintained target / supersession |
| --- | --- | --- |
| `openspec/specs/suite-distribution/architecture/ADR-suite-002.md` | `architectural-decisions/ADR-suite-013.md` | New `openspec/specs/suite-distribution/architecture/ADR-suite-013.md` and `openspec/system-architecture/adr-suite-013.md` include page; index entry in `openspec/system-architecture/architectural-decisions.md`; a note "Interpreter version amended by ADR-suite-013" added to ADR-suite-002 at integration. |

## Consistency and unresolved decisions

ADR-suite-013 was accepted on 2026-12-10, so the interpreter pin may change in Apply. Acceptance is not publication; the record stays change-local until integration. ADR numbers 006, 008, 011 and 012 are taken by active changes; 013 is the next free number on 2026-12-10 and must be rechecked at integration.
