# Desktop Preview and Present design

## Approach and decisions

Keep three footer actions. Leave Generate visually primary and reuse its progress and Cancel behavior. Bind each arrow to a keyboard-accessible Tk menu. Use the existing toolbar style in `artifacts/ui.py` and reduce the horizontal padding for status menus in `ui/theme.py` to fit the 800 px desktop width. Preview chooses a persistent destination. Present offers two commands for one invocation and always defaults to Generate and Present.

```text
[ Preview | ▾ ]    [ Present | ▾ ]             [ Generate ]
  ● Single Window    Generate and Present
  ○ Browser          Present existing slides
```

[Desktop requirements](specs/suite-distribution/spec.md) own the observable behavior. [Language changes](domain-model-changes.md) distinguish label changes from the stable Publishing processes. [Decision assessment](architectural-decisions.md) records the existing constraints. Paths below the Python package are relative to `apps/lecturer-app/app/`.

## Hexagonal realization

### Follow preview in Publishing

**Driving adapter and state.** Compose a per-instance controller in `gui.py::PresentationApp`. Build the controls in `ui/publish_page.py::_build_footer`. Share one radio selection with `PresentationApp.create_menu`. Store `preview_destination` in `state.py::AppState` using `single-window` or `browser`. Normalize missing or invalid values without changing state version 2 or the Lecture selection. Use the existing save path on choice, reporting a save failure. Do not write to presentation frontend settings. Older readers filter unknown fields.

**Application.** Add `application/desktop_slides.py::preview_action` as a pure decision over the requested destination, prepared target and current window observation. Its output selects browser launch, creation, activation, navigation or a retryable failure. Identify a target by graph and Lecture UUIDs, output directory, artifact root and live server instance. Compare the effective opening permissions as well. A new HTML revision alone does not change the live target.

**Prepare and observe.** Keep `PresentationApp.preview_selected_presentation_window` and its Auto Generate wait, first opening check, `UiCalls.generate_for_preview` and output scope guard. Freeze the requested destination on Tk. In `ui/live_server_ui.py::LiveServerUI.preview_presentation`, separate server preparation from display. Extract the existing entrypoint check from `presentation/native_preview.py::NativePreviewService.open_publication` so activation also detects missing or invalid HTML. Release the publisher lock before window I/O. Use a private in-process observation of the matching live opening and service state. A failed, expired or changed grant requires a new opening. This observation confers no authority.

**Display boundary.** Bind the following operations in the desktop composition. Pass plain observations and outcomes to the policy. Keep window handles, browser protocol events, credentials and process cleanup inside the adapters.

| Operation | Proposed binding and result |
| --- | --- |
| Inspect or activate the owned target | `presentation/preview_window.py::PreviewWindow` records the exact Chromium process and top-level page it created. Distinguish absent, closed, healthy and indeterminate. Restore a minimized window and request activation. Acknowledge the request without claiming that the operating system granted foreground focus. |
| Open or replace | Obtain a fresh address from `NativePreviewService.issue_opening` after `prepare_opening` with the existing `service_catalog.opening_options` and enabled runtimes. Navigate only the owned page. Record the new target after a matching top-level document commit and redemption of its opening ticket. Activation alone consumes no ticket. |
| Open in Browser | Use `webbrowser.open` in the desktop adapter. Handle false and exceptions. Report handoff to the browser, which cannot confirm page rendering. |
| Close | Observe page destruction and process exit. On Quit close only the owned Preview instance and release its temporary profile. Hiding to the tray leaves Preview alive. On server replacement invalidate the binding. A late close event from an earlier process cannot clear its successor. |

**Chromium adapter.** Reuse executable discovery in `presentation/frontend_runtime.py`. Honor the configured Chromium executable when that runtime is selected, otherwise use automatic discovery. Keep the existing Present arguments and profile independent. Launch an app window with a fresh private profile, the empty local page at `GET /preview-window` without any credentials and an inherited private Chromium control pipe. Identify the owned page before navigating. Use the browser's page and window operations to observe closure, restore, activate and navigate. Do not expose a listening control port or attach to a user's existing browser. Keep launch tickets out of process arguments for the managed window, state, status and logs. Log the destination and Lecture instead of the current raw Preview URL.

Serialize requests on the opening worker, keep waits bounded and marshal status to Tk. Preserve the current page until the new selection passes generation, validation and authorization preparation. An ambiguous timeout never justifies a second launch. Reconcile ownership before retrying. For an unavailable executable before launch use the visible Browser fallback. For a live but unresponsive window explain how to close it and retry. A closed target can be replaced once its absence is confirmed. Use existing runtime session release and expiry rules for the old opening. Keep any unrelated live or pinned openings intact.

### Generate and present one Presentation in Publishing

Route the main Present button, both shortcuts, the explicit menu item and eligible stale-slide recovery through `PresentationApp.start_generate_and_present`. Replace its widget-state guard with action readiness. Freeze the Lecture and committed output scope, including the artifact root. Use a slides-only copy of state. Retain the current worker, `ui/ui_calls.py::UiCalls.generate_incremental` and `application/generation.py::request_from_state` for incremental publication. Check the completed outcome, diagnostics and cancellation before queuing `present_identity` on Tk. Preserve the busy guard across that handoff. Keep the unchanged result eligible. No automatic fallback follows a failed run.

### Present the generated slides in Publishing

Use `application/desktop_slides.py` for the shared Present action decision, taking selection, availability, run state and completion facts as plain inputs. `ui/publish_readiness.py::readiness` maps the decision to enabled states and reasons for Present and Present existing slides. Bind menu entries by action identity in `gui.py` so adding choices cannot shift the Open PDF binding. Update `ui/shortcuts.py`, tooltips and `ui/failure_text.py` together.

Keep `PresentationApp.start_open_selected_presentation` for the explicit existing-slides choice. `artifacts/ui.py::ArtifactsPage.present` passes the artifact identity and scope directly. Both paths converge with successful incremental generation at `present_identity` and `open_selected_presentation_window`. Reuse `presentation/opening.py::open_detached_presentation`, its authenticated server opening, runtime selection and launch reporting. Do not involve the Preview controller. Bind stale-slide recovery to the opened identity and scope. If it cannot be regenerated in the current graph and selection, explain how to select it in Publish. Never generate the other checked Lecture.

### Dependency direction

Tk and the adapters consume the application decisions. The policy imports no Tk, config, filesystem, server, process or concrete adapter modules. Composition passes existing generation, live opening and detached opening capabilities to the workers. No new cross-context interface, CLI mode, generated import or type-only dependency on a driver is needed. The [existing map](../../specs/suite-foundation/architecture/implementation-map.md#preview-delivery) remains the basis for service and publication wiring.

## Delivery slices and risks

First verify the private pipe against a real installed Chromium with a display and window manager. Validate representative packaged execution before claiming platform support. A launch command alone cannot prove reuse. If a target platform cannot isolate and observe one app window, report the gap and revisit the adapter before marking Single Window complete. Browser fallback covers absent software. It cannot count as window qualification.

Then deliver remembered Preview, the Present choices and the aligned help and procedures. The preference is the only persistent addition. Reverting the desktop changes leaves published output readable and the extra state field ignorable.

## Publication and reconciliation mapping

| Basis | Destination and timing | Content and check |
| --- | --- | --- |
| [Distribution delta](specs/suite-distribution/spec.md) | Integrate into `openspec/specs/suite-distribution/spec.md` under the exact requirement headings. | Merge against the latest baseline. Check progress, stale recovery, keyboard bindings and disabled reasons together. Reconcile the capability entry in `openspec/catalog.json` with concurrent deltas. |
| [Staged implementation map](implementation-map.md) | Integrate into `openspec/specs/suite-foundation/architecture/implementation-map.md`, Preview delivery and the Follow preview row. | Record actual policy, server observation, window and detached launch bindings and tests. Verify symbols, dependency checks and the existing handbook include. |
| [Runtime view](../../system-architecture/runtime.md#following-an-edit-in-preview) | During Apply update `openspec/system-architecture/runtime.md`, Following an edit in Preview. | Explain activation versus new authorized opening and detached Present. Check adjacent service and position descriptions, current map anchor and rendered navigation. |
| [Language assessment](domain-model-changes.md) and [decisions](architectural-decisions.md) | Review `openspec/system-architecture/{glossary,domain-model,architectural-decisions}.md` and the existing configuration and API references at integration. | Retain verified targets and statuses. Check old shortcut meanings in maintained text. No public setting, service API, domain definition or ADR change is proposed. |

## Verification strategy

Run native tests from `apps/lecturer-app/` with `.venv/bin/python -m pytest -q tests/native`. Run npm and book commands from the repository root. Add the named new tests to the regular suite and run the real window check with Xvfb, Openbox and Chromium after Playwright installation in `.github/workflows/ci.yml`. Record skips and qualification limits.

| Check | Evidence to obtain |
| --- | --- |
| A. Application and graph | Add `tests/native/test_desktop_slides.py` for decision tables, invalid state, identity changes, cancellation and uncertain ownership. Extend `scripts/architecture.py` and its negative controls to verify the real module is scanned and reject Tk, concrete window, browser and subprocess dependencies including aliased, re-exported and type-only imports. Run `npm run test:architecture`. |
| B. Real window | Add `tests/native/test_preview_window.py`. Use a disposable profile, local fixture server and headed Chromium. Observe page and window identity, minimize and restore, focus request, navigation, manual close, process loss, cleanup, two instances and isolation from a concurrent presentation. Test absent executable, refused Browser launch, timeout and late events separately. Check real default browser handoff in an isolated desktop. |
| C. Follow preview | Extend `test_preview.py`, `test_presentation_services.py` and `tests/e2e/production-specs/preview-status.spec.mjs`. Verify position and fragments, no second grant on activation, invalid HTML, Auto Generate races, direct and history output, changing folder or server, revocation and retries, no ticket in logs and no service leakage. Headless checks establish deck behavior only. |
| D. Publish and Artifacts | Extend `test_publish_page.py`, `test_publish_readiness.py`, `test_tray_window.py` and `test_artifacts_page.py`. Run the existing `test_gui_async.py` and `test_presentation_opening.py` cases. Exercise the Tk composition at 800 px, tab order, menu arrows, Caps Lock, both shortcuts, restart, progress and cancellation, errors, PDF only, stale recovery for a different artifact and detached launch with a configured frontend. |
| E. Production | Run `npm run check`, `npm test`, `npm run test:e2e` and `npx --no-install openspec validate --all --strict`. Rehearse Preview and both Present paths from the installed desktop with an isolated graph and output directory. Confirm a projector presentation stays independent during Preview switches and desktop shutdown. |
| F. Books | Run `python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py --source-only`, `./scripts/book.sh build` and the checker without `--source-only`. Inspect the configured outputs under `build/books/arc42` and `build/books/user-doc`. Review source meaning and run the procedures independently of rendering. |

## User documentation plan

Use [book-builder.toml](../../../book-builder.toml) and the configured native books. Preserve existing topic anchors and incoming links in `user-doc/SUMMARY.md`. Deliver descriptive sources during Apply. Resolve stale or duplicated instructions and screenshot review findings in the existing topics. No new chapter is needed.

| Reader and basis | Target and action | Procedure and checks |
| --- | --- | --- |
| Author checking the first export | Update `user-doc/first-lecture.md` under Generate both files and Compare the two versions. Review `user-doc/images/generate.png` and recapture the changed footer and caption. | With the practice Lecture, compare the slide and handout, repeat Preview and check the rendered crop. |
| Author and presenter choosing a command | Revise Choose an action and Follow changes in Preview in `user-doc/present.md`. Keep the projector opening in `user-doc/present-live.md` aligned. Explain both arrows, default, remembered preference, shortcuts and intentional use of older slides at the action. | Restart after choosing Browser, switch back, edit on slide 7 and present a changed and an unchanged Lecture. Verify the guide distinguishes speaker view and Browser Panes. |
| Presenter reopening saved output | Update the Artifacts procedure in `user-doc/files.md` and recapture `user-doc/images/artifacts-pdf.png` if the renamed control is visible. | Rehearse Return and double-click with a different Publish selection. Check the existing PDF path and status warning. |
| User recovering from failure | Update Preview is unavailable in `user-doc/troubleshooting.md`. Link to the existing action table for fallback and deliberate reopening. Retain service prerequisites in `user-doc/presentation-services.md`. | Rehearse missing Chromium, closed window and failed generation. Verify instructions distinguish preparing a new Preview from focusing a healthy session. |
