# Review of the Dark colour scheme (2026-12-11)

This record keeps the findings of the review that task 5.2 requires. The findings are review output. They are not tests and do not establish acceptance. The captures were made only for the review and are not kept (evidence rule in `openspec/config.yaml`).

## Method

- **Target:** the main window and Settings in the working tree of 2026-12-11, after tasks 2.1 to 4.2, with `appearance: {colour-scheme: dark}` at 800 × 760 px.
- **Captures:** nine states: disconnected, Publish after a run with problems, Advanced open, a running generation, Artifacts, the Log after a failure, Problems with an error and a warning, Settings › Appearance, and the Preview tooltip. The data was demo data with one injected configuration issue and no real Logseq.
- **Reviewer:** the implementer, reading the captures against `design.md` ("Colour tokens and recolouring") and the light window.

## Findings

| ID | Finding | Disposition |
| --- | --- | --- |
| D1 | With Dark fixed, Settings read "Match system (currently Light)": the app had not read the desktop, so "currently Light" was not known. | Fixed. When no watch runs, `edit_config` reads the preference before Settings opens. The test `test_settings_name_the_desktop_scheme_even_while_a_fixed_scheme_is_set` failed first and passes now. |
| D2 | Surfaces, fields, lists, the Log, the banner, the header status dots, check boxes, switches, severity marks, segments, the primary button, disabled buttons and the focus border keep their roles and stay distinguishable. No light-only colour is visible. | No action. |
| D3 | Window frames and the title bar follow the window manager, which is out of scope (proposal). | No action. |

The captures used staged states (a Log heading without a run, Problems without a count after the failure); these are not findings.
