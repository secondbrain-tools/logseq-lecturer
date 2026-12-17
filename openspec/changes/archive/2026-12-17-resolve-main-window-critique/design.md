# Design: resolve-main-window-critique

## Approach and decisions

- **Starting point.** Apply starts from the committed state of `refresh-desktop-appearance`: theme `lecturer`, `publish_readiness`, `ActionTooltips`, the opening state of task 4.12, and the layout tests at 800 px. Every slice reuses these modules instead of adding parallel ones.
- **Readiness stays the single source.** Present availability, Generate and Present, and the tooltips of disabled actions all come from `app/ui/publish_readiness.py::readiness`, which stays a pure function without Tk.
- **Generate and Present composes existing processes.** It runs the existing incremental generation (`UiCalls.generate_incremental` through the run machinery of `PresentationApp`) and then the existing Present. It is not a new generation mode.
- **Row state is recorded state.** The list reads the target status of the latest committed generation; it does not detect Logseq edits made after that generation (proposal, Not in scope).
- **Findings without a requirement.** Slices E and F (wording, help and layout) and parts of C and D change presentation only. Their acceptance is by tests named in the verification strategy, not by spec scenarios.

## Hexagonal realization

### Publish from the main window (Publishing delivery)

- **Driving adapter:** `PresentationApp` in `app/gui.py`, `PublishPage` in `app/ui/publish_page.py`.
- **Application boundary:** `UiCalls` in `app/ui/ui_calls.py`, unchanged except for the two read methods below.
- **Readiness (pure):** `readiness(connected, publish_type, selected, outputs, has_pdf)` becomes `readiness(connected, publish_type, selected, has_slides, has_pdf)`.
  - `outputs` no longer affects Present, so the parameter is dropped.
  - A new action `generate_present` is enabled for exactly one Presentation.
  - `PRESENT_NEEDS_SLIDES` is replaced by `NO_SLIDES = "No slides yet. Use Generate and Present."`.
- **Slides exist and out of date:**
  - `PresentationApp._slides_action()` asks `ArtifactStore.action(identity, "presentation")`, as `_pdf_action` does for the PDF. It returns an action only when the slides target is `fresh` or `stale`. The store reads local manifests and is reloaded when a run commits.
  - The Present worker reads the target status through `committed_generation` (`_slides_out_of_date`) to decide on the out-of-date notice.
  - Changed in Apply, task 2.1: the planned per-identity cache was not needed.
- **Generate and Present:**
  - `PresentationApp.start_generate_and_present()` validates as `start_generation` does.
  - It starts the run with `_begin_run(then_present=identity)`, and the worker calls `self.uiCalls.generate_incremental` with a state copy restricted to that identity.
  - `_finish_run` calls `present_identity(identity, export_dir)` only when the run completed without errors and was not cancelled.
  - The footer button "Generate and Present" is a secondary button next to Present; Generate keeps `Accent.TButton`. The Publish menu gains the entry "Generate and Present".
  - With the new button the footer requested 878 px, so Open PDF left the footer already in task 2.3 (planned for task 6.2). It stays in the Publish menu and the Artifacts tab.
- **One Present command:**
  - `PresentationApp.present_identity(identity, export_dir)` holds the body of today's `start_open_selected_presentation`: the opening state, the Log heading "Present", the worker and the status.
  - `start_open_selected_presentation` and `ArtifactsPage.present` (through a new `present` keyword argument, like `open_settings`) call it.
  - When `_slides_state()` is `"stale"`, the success status reads "Presentation opened. Its slides are out of date." with a Generate and Present action in the status line.
- **Run outcome:**
  - The exception path of `generate()` calls `_show_problems([], finished_at, failed=True)`.
  - `ProblemList.show(..., failed=True)` shows "The run at T failed before problems were reported. See the Log.".
  - The status line gains an action link (a `ttk.Button` with style `Link.TButton`) that reads "Show problems" or "Show Log".
  - `app/ui/failure_text.py` (new, pure) maps exceptions to sentences in interface words:
    - native error codes, from an exception's `code` or a message that is only a code, through the diagnostic catalogue (`app.authoring.diagnostic_text.message_spec`): its summary and action;
    - codes without a catalogue entry that reach the window as exceptions (`PRESENTATION_UNAVAILABLE`, `NO_NATIVE_PUBLICATIONS_SELECTED` and two more) through the module's own table;
    - `typst` errors anywhere in the exception chain, and "typst exited" messages;
    - `PermissionError` and `FileNotFoundError`.
    An uncatalogued code gives "See the Log for technical details." and never reaches the status line. Any other error keeps its first line, followed by "Details are in the Log." `failure(action, error)` prefixes the action name; Preview, Present and Auto-generate use it, and Generate uses `describe` after "Failed at HH:MM:SS.".
    Changed in Apply, task 3.1: the planned fixed sentence for unknown errors would have hidden useful messages such as "port busy".
  - `LogText.outcome(text)` writes the closing line of a run section.
- **Output folder:**
  - The trace in `AutoGenerateUI.watch_export_directory` is removed.
  - Changed in Apply, task 4.1: the entry edits a separate variable, `PresentationApp.output_text`. `export_dir` holds only the committed folder; its own trace keeps `AppState.export_directory` and the displayed text in step, so every existing reader of `export_dir` already reads the committed folder.
  - `PublishPage` binds `<Return>` and `<FocusOut>` on the folder entry to `PresentationApp.commit_output_folder()`, and Change… calls it as well.
  - It expands `~` and makes the path absolute. A folder that does not exist is created only after `messagebox.askyesno`; when the user declines, the field shows the previous value again.
  - It then sets `AppState.export_directory` and calls `auto_generate_ui.on_selection_changed()`.
  - The entry displays `display_path(path)`, which replaces the home directory with `~`.
  - All readers of the folder (`generate`, Preview, Present, readiness) use `AppState.export_directory`, not the entry's text.
- **Log Clear undo:** `LogView.clear` keeps the removed text and its tags, and the hint line offers "Undo clear" until the next write to the Log.
- **Double-click guard:** `on_generate_button` ignores a Cancel click within 500 ms of `_begin_run`; `_run_started_at` stores `time.monotonic()`.
- **Reset to Logseq:** enabled only when `AppState` holds a theme or App preset override, the choices that Reset to Logseq clears (the template overrides live under Advanced and are not reset by it; changed in Apply, task 4.2). `PublishPage` gains `has_overrides(state)`, computed from the same `AppState` fields that `_look_changed` writes.

### Automatic generation (watcher)

- **Core of the change:** `AutoGenerator` in `app/watcher/auto_generator.py`.
- **Reporting callback:** a new attribute `run_callback`, called as `run_callback(event, payload)` from the worker thread. The events are:
  - `("started", None)`;
  - `("progress", message)`, passed through as the progress callback instead of the discarding lambda;
  - `("completed", results)`;
  - `("failed", error)`.
  A cancelled run reports nothing. The generator imports no Tk.
- **Tk side:** `AutoGenerateUI._on_run_event` schedules on the main thread through `app.after`:
  - a Log section "Auto-generate";
  - `PresentationApp._show_problems` with the run's diagnostics;
  - on failure, `_last_failure = time`, and the switch status text "Last update failed at HH:MM" with a "Show Log" link button.
  A later completed run or turning the switch off clears `_last_failure`.
- **Failure text:** auto-generate failures use `failure_text.describe`.

### Present a Presentation (Presentation delivery)

- **Entry point:** `open_detached_presentation`, reused unchanged.
- **Driving adapters:** both reach it through `PresentationApp.present_identity`.
- **Type column:** `ArtifactsPage` derives the type from the entry's targets instead of from an existing HTML file: "Presentation" when the `presentation` target is not `disabled`, so a PDF-only Presentation whose slides target is `not-generated` still reads "Presentation". Planning found no Publication-type field in the manifest (`app/artifacts/lifecycle.py` records target states and fingerprints). If a Document can also carry a non-disabled presentation target, Apply records the case and uses the selection's Publication type from `UiCalls.selection_label` instead.

### Show the state of each Publication (Publishing delivery)

- **Row state:** the Publication list's `CheckList` (`states=True`) gains a second column `state` with the row's text. The group list has no such column.
  - Changed in Apply, task 7.1: a `ttk.Treeview` tag colours a whole row, not one cell, so the state text uses the list's text colour.
  - `PresentationApp._row_states(store, keys, problems)` reads `ArtifactStore.get` once per identity and builds the text with `row_state` from `app/artifacts/status.py` (pure), which also holds `FRESHNESS`, `TARGET_LABEL` and `status_text`; `app/artifacts/ui.py` re-exports them.
  - The states are computed on a worker after each list load, folder commit and run, then applied with `after`.
- **Problem counts:** problems per Publication come from the latest run's diagnostics grouped by Publication. `_problem_groups` already groups them.

### Name the resolved Look (removed during Apply)

The requirement "Name the resolved Look" was removed on 2026-12-10 by the user's decision (proposal, "Decisions and risks"). The Apply finding behind it: the export path has no step that turns the raw read into `publication` and `profile` on its own. `TargetSnapshotBuilder.prepare` (`app/logseq/target_snapshot.py`) builds them as `build_publication(capture_once(...))` and `NativeAdapter(snapshot).node(snapshot.profile)`, and the capture (`SnapshotAcquirer._capture_data`) reads the schema, the page outline, the slide references and the design profile. `get_publication_raw` returns one raw node without that context. Naming the Look would therefore need a snapshot capture per selection. No `UiCalls.resolved_look` or Look naming was added.

### Configuration recovery (desktop composition)

- **Structured issues:** `YamlConfig` records structured issues, `ConfigurationIssue(key, message, page)` in `app/config.py`, next to `startup_issues`, which stays a list of strings for the Log. `message` uses interface words and the session value, e.g. "The default output folder `5` is not a folder name; this session uses `output`.".
- **Revalidation:** `YamlConfig.revalidate()` runs the same checks on the saved file without replacing the loaded configuration.
- **Banner:**
  - `ConfigurationBanner` lists up to three issues, each with a link "Open <Page> settings" to `issue.page`, plus "Show in Log" and "Dismiss"; further issues are counted ("2 more in the Log.").
  - `settings_page_for` moved from `app/ui/configuration_banner.py` to `app/config.py`, so that `ConfigurationIssue.page` has one mapping; the banner module re-exports it. `YamlConfig.add_issue(key, log_text, message)` records both forms; the window's two startup issues (output state, output storage) use it too.
  - Changed in Apply, task 4.3: the links name the page, because one generic "Open Settings" per issue repeated the same words.
  - `edit_config.save_callback` calls `self.update_configuration_banner()`, which revalidates and updates, hides or removes the banner.
  - Dismissing hides the banner for the session; the Log keeps the issues.

### Keyboard, contrast and focus (Tk adapter)

- **Theme (`app/ui/theme.py`):**
  - `Treeview` gets a focus ring (`bordercolor` on `focus`). The cursor row of a focused list is drawn like a native active selection: `accent` background with `on_accent` text, 5.9:1 against `field`; without focus the selection stays `accent_soft`.
    Changed in Apply, task 5.1: the planned `row-focus` image would have shared the tree column with the check marks and missed the Problems and Artifacts tables; the state map covers every `Treeview`.
  - `Segment.TRadiobutton` selected: `accent` background with `on_accent` text.
  - The scrollbar thumb becomes `control`.
  - Disabled `Accent.TButton`: `surface` background with `disabled` text.
  - The new pairs go into `CONTROL_PAIRS` and `TEXT_PAIRS`.
- **Tooltips:** `Tooltip` also binds `<FocusIn>` and `<FocusOut>`.
- **Log:** `LogText` gives the details toggle a keyboard path. The Log toolbar gains a check box "Technical details" that expands or collapses all details.
- **Connection details dialog:** rebuilt with ttk widgets, Escape to close, and Copy, Settings › Connection and Try again.
- **Range selection:** `CheckList._click` handles Shift for range checking from the last clicked row. Select all and Select none both act on the visible rows.
- **Shortcuts:**
  - `<Control-P>` checks `event.state & 0x1` (Shift) before Present; otherwise it runs Preview.
  - Ctrl+O opens the PDF.
  - Ctrl+Shift+Enter runs Generate and Present.
  - Help › Keyboard shortcuts opens a dialog listing `SHORTCUTS`, which moves to `app/ui/shortcuts.py`. The hint line under the footer is removed.
  - The Log hint reads "Runs stay until you clear them. …": with the new "Technical details" check box the Log toolbar requested 804 px (Apply, task 5.3).

### Wording and layout (Tk adapter)

- **Header items:** "Preview server: idle" / "Preview server: running" and "Presenting: no" / "Presenting: <title>" ("Presenting: running" when the window did not start the presentation). The `StatusItem` labels are "Preview server" and "Presenting".
  - Changed in Apply, task 6.1: "idle (starts with Preview)" made the header request 922 px; the tooltip carries "starts with the first Preview".
- **Tooltips and help:**
  - The Preview tooltip and the Help text state that Preview follows edits for checking, and Present shows the generated slides for class.
  - The tooltips of Presentation runtimes and App preset explain the terms in one sentence each.
- **Disconnected empty state:**
  - The list explains that the app connects automatically once Logseq's HTTP API server runs, names the endpoint, and offers "How to connect…" (the Help dialog) and "Settings › Connection".
  - F5 while disconnected runs a connection check at once and writes its result to the status line.
- **Text fixes:**
  - The Log hint reads "…until you clear them or quit the app".
  - The Help dialog's step 3 omits the URL sentence when no URL is configured.
- **Footer (N27):** Outputs moves into the configuration area below Look as "Outputs", together with the Auto-generate switch and its status. The footer keeps the status line with its link, Preview, Present, Generate and Present, and Generate. Open PDF moves to the Publish menu and the Artifacts tab only.
- **One left edge:** all section headings and their controls start at the same x. Look, Outputs and Output folder are plain sections (`PublishPage._section`: a `Section.TLabel` heading above the controls, `SECTION_GAP` above) instead of `Group.TLabelframe` boxes, whose inset and invisible borders caused N29 (changed in Apply, task 6.2).
- **List height:** the list's height is a whole number of rows: `_scrolled` sets the `Treeview` height in rows from the space its frame receives, on `<Configure>`.
- **Problems and Artifacts tables:**
  - Problems headings anchor west.
  - Problems has an empty-state frame with "Go to Publish" until a run happened, a scrollbar on the detail text, and a severity mark at the row start: the theme images `severity-error` (a diamond) and `severity-warning` (a triangle), so the shape differs as N37 asks (changed in Apply, task 6.3: the dots differed only in colour).
  - The Artifacts Updated column width is measured from the font for "2026-12-10 15:34", plus `UPDATED_PADDING` (20 px) for the cell padding: the date measures 127 px, and the fixed 130 px cut the time.

## Finding coverage

| Slice | Findings |
| --- | --- |
| A Run feedback | N1, N9, N10, N11, N38, N46 |
| B Present safety | N2, N12, N15, N16, N28; Generate and Present |
| C Keyboard and contrast | N3, N4, N23, N24, N25, N31, N32, N42, N43 |
| D Input safety | N5, N8, N20, N33, N41, N45, N49 |
| E Wording and help | N13, N14, N21, N22, N26, N40, N44, N47, N48 |
| F Layout | N27, N29, N30, N34, N35, N36, N37, N39 |
| G Workbench information | N17 (N18 removed during Apply) |

N19 (banner names no issue) is covered by slice D's structured issues. N6 and N7 were fixed in `refresh-desktop-appearance`.

## Delivery slices and risks

The order follows `tasks.md`. Each slice leaves a working application.
- **Slice order:** B comes before E and F, because the footer layout depends on the new action. C's theme changes come before G's row column, because G uses the focus mark.
- **Compatibility:** no YAML key, default or `state.json` field changes. A typed but uncommitted Output folder is no longer used; this is the intended change.
- **Rollback:** reverting restores the previous window; saved settings and state stay readable.
- **Risk: Auto-generate reporting.** The callback runs on the generator's worker thread. Every Tk effect goes through `after`, as in task 4.1 of `refresh-desktop-appearance`. The thread-safety test wraps Tk calls and runs an automatic generation.
- **Risk: row-state cost.** One `committed_generation` read per listed Publication reads local manifests only. With 200 listed Publications the refresh must finish within 1 s on the development machine; `test_performance.py` gains this check.

## Publication and reconciliation mapping

| Basis | Action | Maintained target | Check |
| --- | --- | --- | --- |
| `specs/suite-distribution/spec.md` (this change) | Merge after the deltas of `refresh-desktop-appearance` | `openspec/specs/suite-distribution/spec.md` | `openspec validate --strict`; archive check finds all MODIFIED headers |

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Present needs slides, not the Outputs choice; Generate and Present availability | `test_publish_readiness.py`: never generated, generated with PDF only, two selected, group | Pure function |
| Generate and Present | `test_publish_page.py` with a stub `UiCalls`: never generated → generate then present; unchanged → present without commit; failure and cancel → no present | Real Tk, stub generation and `open_detached_presentation` |
| One Present command, out-of-date notice | `test_publish_page.py` and `test_artifacts_page.py`: Present from both tabs writes the Log section and the opening state; a `stale` target gives the notice | Real Tk |
| Run outcome and failure | `test_publish_page.py`: failure after a run with problems resets Problems, offers Show Log, ends the Log section; `test_failure_text.py` for the mapping | Real Tk; pure mapping |
| Automatic generation reporting | `test_watcher.py`: events for completed, failed and cancelled runs without Tk; `test_publish_page.py`: failure text next to the switch, Log section, Problems count, Tk calls on the main thread | Watcher monitors faked as in `_fake_watcher` |
| Output folder commit | `test_publish_page.py`: typing does not change `AppState` or invalidate the generator; Return, focus-out and Change… commit; a missing folder asks, and declining restores the field. Negative control: the old trace makes the typing test fail | Real Tk, `askyesno` patched |
| Configuration banner | `test_publish_page.py`: save after fixing removes the banner; dismiss hides it and keeps the Log; per-issue links open the mapped page; `test_legacy_template_startup.py` and a new `test_configuration_issues.py` for structured issues and `revalidate` | Real Tk, temporary config |
| Keyboard and focus | `test_publish_page.py`: Shift range, Ctrl+P with Caps Lock, Ctrl+O, the shortcuts dialog, tooltip on `FocusIn`; `test_desktop_theme.py`: the focus mark, the selected segment, the scrollbar and disabled Accent pairs reach their minimum | Real Tk; contrast is computed |
| Row state | `test_artifact_status.py` for the row texts; `test_publish_page.py`: row texts for up-to-date and not-generated targets and after a run; `test_performance.py`: 200 rows within 1 s | Pure mapping; real Tk; local manifests |
| Layout at 800 px | The existing layout tests with the moved Outputs and the new footer; whole list rows | Real Tk with a window manager |
| Architecture | `npm run test:architecture`; the watcher and `failure_text` must not import `tkinter`. Negative control: a `tkinter` import in `failure_text.py` fails the check | Python graph |
| Visual result | A third Impeccable critique of the main window; its findings are kept, captures are not | Review, not a test |

## arc42 views

No view changes (impact, "arc42 impact").

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Desktop users who generate, preview and present | `user-doc/README.md`, "First export" and "Preview and troubleshooting" | Describe Generate and Present, when Present is available, the out-of-date notice, the row states, the Output folder commit (Return or leaving the field), the renamed header items and Help › Keyboard shortcuts; remove the description of the hint line | Whole-unit review against the delivered window; `docs-check.py --source-only` |
| Desktop users with Auto-generate on | Same page, "Preview and troubleshooting" | State where automatic failures and problems appear | Same |
| Desktop users who resolve problems and configuration issues | `user-doc/README.md`, "Read and resolve export problems" and "Configuration recovery" | Describe the Problems state after a failure, the banner's per-issue links, its update after Save and Dismiss | Same |
| Desktop users who choose a Look | `user-doc/themes.md`, "Choose a Theme in the Lecturer app" | State that the boxes name the resolved theme for one selected Publication | Same |
