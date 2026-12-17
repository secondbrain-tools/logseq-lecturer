# Impact: refresh-desktop-appearance

## Reviewed baseline

- Revision `b9797ba` on branch `refine-content-ribbons`, plus that change's uncommitted working tree, which reworks `apps/lecturer-app/app/ui/config_ui.py`.
- `openspec/specs/suite-distribution/spec.md`, in particular "Qualify the exact component pair", "Recover GUI startup from configuration errors" and "Name the Logseq Lecturer components".
- `openspec/specs/suite-distribution/architecture/ADR-suite-002.md` (Accepted, 2026-11-18): AppDir with relocatable CPython 3.13.7.
- `openspec/specs/suite-foundation/architecture/implementation-map.md`, sections "Local design and desktop composition" and "Diagnostics and Slide references" (core modules reject `tkinter` imports).
- `apps/lecturer-app/app/gui.py`, `app/ui/fonts.py`, `app/ui/config_ui.py`, `app/ui/problem_list.py`, `app/ui/tool_console.py`, `scripts/appimage.py`, `scripts/appimage-toolchain.json`, `scripts/installed_smoke.py`, `scripts/release.py`, `.github/workflows/ci.yml`, `.github/workflows/release.yml`.
- External evidence: python-build-standalone pull request 1485 (merged 2026-12-08) and release `20261208`.
- Evidence gap: the Xft-enabled `20261208` interpreter was not downloaded or run during planning.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `suite-distribution` | Owner | Contract delta | Adds eight requirements; tooltips and the remembered Auto-generate switch were added during Apply. The first six are: packaged typefaces, one visual style, reasons for unavailable actions, outcome of a generation, keyboard operation, and keeping the chosen output folder when saving Settings. "Recover GUI startup from configuration errors" keeps its rule; its notice becomes a banner with **Open Settings**. |
| `suite-foundation` | Owner of "Follow direct output in Preview"; consumer (implementation map, architecture checks) | Contract delta (added during Apply) | The first desktop Preview of a Publication in a session generates its Presentation even when one is available (user, 2026-12-10). The theme and font modules are part of the existing Tk adapter; the rule that core modules must not import `tkinter` covers them. |
| `suite-release-ci` | Consumer (CI jobs) | Implementation only | The jobs run the changed installed smoke. "Deliver verified artifacts without publication" is unchanged. |
| `presentation-selection`, `interactive-app-components` | Consumers of desktop widgets | Unchanged | Selection, refresh and composition overrides keep their behavior. Their Tk tests run again because widget classes and layout change. |

## Boundary assessment

- **Start the desktop application (desktop composition).** Driving entry point: `PresentationApp.__init__` in `app/gui.py`, which calls `app.ui.fonts.setup`. Disposition: change. A theme module applies fonts and styles before widgets are built. No outbound port: fonts and styles are local Tk state.
- **Edit settings (desktop composition).** Driving adapter: `app/ui/config_ui.py::ConfigEditor`. Disposition: change its style setup to use the theme module; persistence and YAML keys are reused unchanged.
- **Select and generate a publication (Publishing delivery).** Driving adapter: `PresentationApp` with `UiCalls` as application boundary. Disposition: change layout and widgets only. `UiCalls`, `AppState`, `NativeProcessor` and the watcher are reused unchanged.
- **Browse artifacts (Publishing delivery).** Driving adapter: `app/artifacts/ui.py::ArtifactsPage`. Disposition: change the widgets and labels; `ArtifactStore` and `app.artifacts.models` are reused unchanged. The runtime choice moves to Settings.
- **Build and qualify the AppImage (distribution tooling).** Entry points: `main` in `scripts/appimage.py`, `installed_smoke.py`, `release.py`. Disposition: change the interpreter pin, the version assertion and the smoke check.

No cross-context contract, port or shared kernel changes.

## Model, architecture, and documentation effects

- Domain model, glossary and process definitions: not affected.
- `openspec/specs/suite-distribution/spec.md`: two added requirements, merged during integration.
- `openspec/specs/suite-distribution/architecture/ADR-suite-002.md`: its interpreter pin is amended by the proposed ADR-suite-013.
- Implementation map: reused. Integration decides whether the section "Local design and desktop composition" names the theme module; see `design.md`.
- Configuration: no YAML key or default changes. Saving Settings no longer replaces the output folder chosen in the main window. `state.json` gains the optional fields `window_geometry` and `auto_generate`, which earlier versions ignore.
- `openspec/specs/suite-foundation/spec.md`: "Follow direct output in Preview" is modified (first Preview of a session generates), merged during integration.

## arc42 impact

- `openspec/system-architecture/architectural-decisions.md`: index entry for ADR-suite-013 after its publication.
- `openspec/system-architecture/constraints.md` names "Python 3.13" without a patch version and stays valid.
- Other views (context, building blocks, runtime, deployment) describe no desktop styling or interpreter build and stay unchanged.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Maintainer who builds and releases the AppImage | `user-doc/releases.md`, paragraph "AppImage embeds CPython 3.13.7, Tcl/Tk, …" | Update the interpreter version and state that the embedded Tk renders through Xft. |
| Desktop user who generates and previews publications | `user-doc/README.md` and `apps/lecturer-app/README.md`, passages that name main window controls and the path "Settings → Edit Configuration" | Update labels and paths that the main window rework changes. The exact list follows the design. `refine-content-ribbons` already renames the Settings pages; this change reuses its wording. |
| Desktop user who recovers from configuration errors | `user-doc/README.md`, paragraph "The desktop window opens even when saved YAML …" | Update the Settings path if the menu changes. |

## Slide reference impact

- `.github/workflows/ci.yml` no-impact — The workflow gains `UV_PYTHON_DOWNLOADS_JSON_URL` so that uv installs the Xft-enabled interpreter, and keeps the pull-request package for three days. The Slide reference impact check and the vector tests keep running unchanged, and presentation eligibility and Slide references are not affected.
