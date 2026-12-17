# Tasks: resolve-main-window-critique

Apply starts after `refresh-desktop-appearance` is committed. Its requirements must be synced before this change's MODIFIED requirements can be merged; Apply itself needs only the committed code. Each slice writes its tests first where practical and records results in `verification.md`. The checks of each task are in design, "Verification strategy".

## 1. Foundation

- [x] 1.1 Snapshot the protected paths (`openspec/specs/**`, `openspec/system-architecture/**`, `openspec/catalog.json`) into `evidence/protected-snapshot-before.sha256` before the first Apply write. Record the pre-existing dirty work.
- [x] 1.2 Extend the architecture check so that `app/ui/failure_text.py` and `app/watcher/auto_generator.py` must not import `tkinter`. Prove it with a negative control.

## 2. Present safety (slice B)

- [x] 2.1 Change `publish_readiness.readiness` so that Present needs generated slides and ignores the Outputs choice. Add the action `generate_present`. Prove the scenarios "Select a Presentation that was never generated" and "Present after making handouts".
- [x] 2.2 Move the body of Present into `PresentationApp.present_identity`. Route the Publish footer and `ArtifactsPage.present` through it. Show the out-of-date notice for a `stale` target. Derive the Artifacts Type column from the targets. Prove "Present out-of-date slides" and "Present from the Artifacts tab".
- [x] 2.3 Add Generate and Present with an incremental generation, progress, Cancel and Present on success. Prove its three scenarios.

## 3. Run feedback (slice A)

- [x] 3.1 Add `app/ui/failure_text.py` and use it for Generate, Preview, Present and Auto-generate failures.
- [x] 3.2 Reset Problems after a failed run, add the status-line link (Show problems or Show Log), and close each Log run section with its outcome. Prove "Generate fails after an earlier run with problems".
- [x] 3.3 Add `AutoGenerator.run_callback` and its Tk handling in `AutoGenerateUI`. Prove both scenarios of "Report automatic generations" and that every Tk call of an automatic run happens on the main thread.

## 4. Input safety (slice D)

- [x] 4.1 Commit the Output folder on Return, focus-out and Change… only. Confirm before creating a folder, and display absolute paths with `~`. Prove both scenarios of "Commit the output folder deliberately", with the old trace as negative control.
- [x] 4.2 Add the 500 ms double-click guard on Cancel. Enable Reset to Logseq only with overrides. Add undo for Log Clear.
- [x] 4.3 Add structured configuration issues and `YamlConfig.revalidate`. Rebuild the banner with per-issue links and Dismiss, and update it after Save. Prove both scenarios of "Keep the configuration banner current".

## 5. Keyboard and contrast (slice C)

- [x] 5.1 Update the theme: the focused-row mark, the selected segment, the scrollbar thumb, the disabled Accent button and their contrast pairs.
- [x] 5.2 Add tooltips on keyboard focus, the "Technical details" toggle in the Log, and the ttk connection details dialog.
- [x] 5.3 Add Shift range selection in the Publication list with consistent Select all and Select none. Add the Ctrl+P Shift check, Ctrl+O, Ctrl+Shift+Enter, and Help › Keyboard shortcuts in place of the hint line. Prove "Select a range of Presentations", "Present with Caps Lock on" and "Move focus to the Auto-generate switch".

## 6. Wording and layout (slices E and F)

- [x] 6.1 Rename the header items. Write the Preview and Present wording, the explanations of terms, the disconnected empty state with its actions and the immediate F5 check, and the two text fixes.
- [x] 6.2 Move Outputs into the configuration area, slim the footer, use one left edge and whole list rows. Adapt the 800 px layout tests and keep their negative controls.
- [x] 6.3 Rework the Problems tab (west headings, empty state, detail scrollbar, severity marks) and the Artifacts Updated column width.

## 7. Workbench information (slice G)

- [x] 7.1 Move `status_text` to `app/artifacts/status.py`. Add the per-row state and problem count to the Publication list, computed on a worker. Prove "Rows after a run" and the 200-row timing check.
- 7.2 Removed on 2026-12-10 by the user's decision; not an Apply task. It would have added `UiCalls.resolved_look` and the Look naming, but resolving needs a snapshot capture per selection (design, "Name the resolved Look (removed during Apply)").

## 8. Documentation and evidence

- [x] 8.1 Update the mapped user documentation (design, "User documentation plan") and review the whole affected units against the delivered window.
- [x] 8.2 Run a third Impeccable critique of the main window and record its score and findings in `evidence/`.
- [x] 8.3 Run design's verification strategy and the repository checks (`npm test`, `npm run test:architecture`, `npm run check`, `npm run docs:check`). Record the results and limitations in `verification.md`, compare the protected snapshot, and prepare `integration.json` with pending states.

## Integration handoff - not executed by Apply

Separate authorization is required for these steps:

- After the requirements of `refresh-desktop-appearance` are synced, merge this change's `suite-distribution` delta (four modified, six added requirements).

No model, glossary, ADR or contract companion is pending. Release qualification and deployment remain separate.
