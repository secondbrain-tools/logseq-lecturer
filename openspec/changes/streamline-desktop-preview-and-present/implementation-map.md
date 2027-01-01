# Publishing implementation map changes

Integrate the following bindings into the [owned map](../../specs/suite-foundation/architecture/implementation-map.md) after reconciliation. Retain the delivery, storage and session bindings already recorded there.

## Follow preview row

Add the desktop driver `app.gui.PresentationApp.preview_selected_presentation_window`. It calls `app.ui.live_server_ui.LiveServerUI.preview_presentation` after the selected output is ready. The desktop uses `app.application.desktop_slides.preview_action` for window reuse.

## Preview delivery

The desktop reads the destination from `AppState.preview_destination`. Browser delegates the authorized URL to `webbrowser.open`. Single Window uses one `app.presentation.preview_window.PreviewWindow` per desktop. Its private Chromium pipe identifies the owned page, restores it and requests focus. `NativePreviewService.prepare_opening` verifies the entrypoint and computes permissions. `opening_active` checks the bound live delivery before reuse. Navigation uses `issue_opening` and confirms the document and ticket redemption through the page loader and `opening_received`. Quit releases the private profile.

Publish maps `desktop_slides.presentation_actions` to controls through `app.ui.publish_readiness.readiness`. `PresentationApp.start_generate_and_present` calls `UiCalls.generate_incremental` for slides and checks `desktop_slides.presentation_outcome`. A successful run, explicit existing slides and `ArtifactsPage.present` converge at `PresentationApp.present_identity`. They use `app.presentation.opening.open_detached_presentation` independently of the Preview window.

The native tests in `test_desktop_slides.py`, `test_preview_window.py`, `test_publish_page.py`, `test_tray_window.py` and `test_artifacts_page.py` cover these bindings. The desktop CI step supplies a display, window manager and Chromium. `scripts/architecture.py` verifies the application boundary.
