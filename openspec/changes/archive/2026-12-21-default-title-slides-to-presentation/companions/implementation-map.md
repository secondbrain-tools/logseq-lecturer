## Title Slide Visibility bindings

### Plan output

In Publishing, `app.logseq.target_snapshot.TargetSnapshotBuilder.prepare` binds the selected composition's defaults to `app.authoring.resolver.SettingsResolver` and passes it to `app.authoring.boundary.validate_model`. Both this resolver and `app.authoring.planner.BasicSettings` use `app.authoring.visibility.title_slide_fallback` for the native Slide Type. `TargetPlanner.plan` checks the resulting policy before visiting children. Its `external_visible` check decodes Visibility and Slide Type on external Slide ancestors and consults the same policy. The resulting plan drives `required_assets` before capture. `NativeProcessor.export` uses that preparation for each requested output.

`apps/lecturer-app/tests/native/test_title_visibility.py` exercises the native fixture through preparation and combined export, including compiled PDF text, branch assets and external references. The resolver and planner tests cover precedence and references inside the Publication.

### Task-oriented Edit publication binding

In Authoring, `apps/lecturer-plugin/src/ribbon-model.js` supplies `ribbonFallback` to the menu, help and segmented controls. `outline-controls.js` uses the typed display values. In `main.js` the inspector keeps an unset header choice empty in the draft and lets `ribbonChoiceControl` in `ribbon-view.js` display the fallback separately. Save and Reset use the existing guarded writes and native read-back. The compiled `tests/ribbon-ui-smoke.mjs` exercises inspector drafts and reset. The isolated `tests/e2e/specs/ribbon.spec.mjs` checks outline changes against the Logseq database.
