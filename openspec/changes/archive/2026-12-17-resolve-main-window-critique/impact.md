# Impact: resolve-main-window-critique

## Reviewed baseline

- Revision `36b55be` on branch `refine-content-ribbons`, plus the uncommitted working tree of `refresh-desktop-appearance` (tasks 4.9 to 5.3).
- `openspec/specs/suite-distribution/spec.md` and the unsynced delta `openspec/changes/refresh-desktop-appearance/specs/suite-distribution/spec.md`. The delta's requirements are the following:
  - "Explain why a desktop action is unavailable";
  - "Report the outcome of a desktop generation";
  - "Operate the main window from the keyboard";
  - "Keep the chosen output folder when saving Settings";
  - "Explain desktop controls in tooltips";
  - "Remember the Auto-generate switch".
- `openspec/specs/suite-distribution/spec.md`, "Recover GUI startup from configuration errors".
- `openspec/specs/suite-foundation/spec.md`, "Publish generation" and "Follow direct output in Preview", and the unsynced delta of the latter in `refresh-desktop-appearance`.
- `openspec/specs/suite-foundation/architecture/implementation-map.md`, "Local design and desktop composition".
- Code:
  - `apps/lecturer-app/app/gui.py`;
  - `app/ui/publish_page.py`, `publish_readiness.py`, `check_list.py`, `theme.py`, `tooltip.py`, `log_view.py`, `problem_list.py`, `configuration_banner.py`, `auto_generate_ui.py`, `ui_calls.py`;
  - `app/watcher/auto_generator.py`;
  - `app/artifacts/ui.py`, `app/artifacts/models.py`;
  - `app/presentation/opening.py`;
  - `app/template_architecture/resolver.py`.
- Review evidence: `evidence/impeccable-critique-2026-12-10-second.md`.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `suite-distribution` | Owner | Contract delta | Modifies four requirements added by `refresh-desktop-appearance`: "Explain why a desktop action is unavailable" (Present needs generated slides, not the Outputs choice), "Report the outcome of a desktop generation" (failure sentence, next step, Problems after a failure, outcome in the Log), "Operate the main window from the keyboard" (more shortcuts, Help › Keyboard shortcuts, visible focus, range selection) and "Explain desktop controls in tooltips" (also on keyboard focus). Adds six: "Report automatic generations", "Present the generated slides", "Generate and present one Presentation", "Commit the output folder deliberately", "Keep the configuration banner current" and "Show the state of each Publication". "Name the resolved Look" was removed during Apply (proposal, "Decisions and risks"). |
| `suite-foundation` | Owner of "Publish generation" and "Follow direct output in Preview" | Unchanged | The change reads the recorded generation state and resolves the Look without changing generation or Preview. "Generate and Present" composes the existing generation and Present processes. |
| `presentation-selection` | Consumer of the Publication list | Unchanged | Selection semantics stay. Range selection adds a way to select; the set of selected Publications means the same. |
| `interactive-app-components` | Consumer of composition overrides | Unchanged | Theme and App preset overrides keep their meaning; only their display changes. |

## Boundary assessment

- **Select and generate a publication (Publishing delivery).**
  - Driving adapter: `PresentationApp`; application boundary: `UiCalls`.
  - Change, adapter only: readiness inputs (slides exist), the run feedback, the commit of the Output folder, the combined Generate and Present action, and the per-row state.
- **Automatic generation (watcher).**
  - Entry point: `AutoGenerator._run`.
  - Change: it reports the progress, outcome and diagnostics of each run through a callback that the Tk adapter schedules on the main thread. The generator stays free of `tkinter`.
- **Present a Presentation (Presentation delivery).**
  - Entry point: `app.presentation.opening.open_detached_presentation`; driving adapters: the Publish footer and `ArtifactsPage.present`.
  - Change: both driving adapters call one window-level command.
  - Reuse: `committed_generation` and its target status for "slides exist" and "out of date".
- **Browse artifacts (Publishing delivery).** `ArtifactStore` and `ArtifactEntry.target_states` are reused read-only for the Type column and the per-row state.
- **Configuration recovery (desktop composition).** The configuration banner re-validates after Settings are saved, using the existing validation that creates the startup issues.

No cross-context contract, port or shared kernel changes. The watcher gains a reporting callback inside its own module; it already exposes `status_change_callback`.

## Model, architecture, and documentation effects

- Domain model, glossary and process definitions: not affected; see `domain-model-changes.md`.
- `openspec/specs/suite-distribution/spec.md`: four modified and six added requirements, merged during integration after the deltas of `refresh-desktop-appearance`.
- Implementation map: not affected. The sentence planned for the Look resolution was dropped with the requirement (proposal, "Decisions and risks").
- Configuration: no YAML key or default changes. `state.json` is unchanged.

## arc42 impact

None. The views describe no main-window layout or desktop interaction. The building-block view already names the Tk adapter and the watcher.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Desktop user who generates, previews and presents | `user-doc/README.md`, sections "First export" and "Preview and troubleshooting" | Update for Generate and Present, Present availability and the out-of-date notice, the per-row state, the Output folder commit, the renamed header items, and Help › Keyboard shortcuts in place of the hint line. |
| Desktop user who edits with Auto-generate on | `user-doc/README.md`, "Preview and troubleshooting" | State where automatic failures and problems appear. |
| Desktop user who resolves problems and configuration issues | `user-doc/README.md`, "Read and resolve export problems" and "Configuration recovery" | Update for the Problems state after a failure, the banner's per-issue links and its dismissal. |
| Desktop user choosing a Look | `user-doc/themes.md`, "Choose a Theme in the Lecturer app" | State that the boxes name the theme Logseq resolves for one selected Publication. |
