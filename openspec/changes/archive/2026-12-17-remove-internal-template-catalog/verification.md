# Verification: Remove the app-internal template catalog

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `interactive-app-components` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `apps/lecturer-app/MODULAR_TEMPLATES.md`
- `openspec/catalog.json`
- `openspec/specs/suite-foundation/architecture/implementation-map.md`

- Reconciled the stale app-local catalog description with the installed public and user-owned catalogs.

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply ran on 2026-12-12 on base `61667f2` (branch `refine-content-ribbons`). The changes are uncommitted, together with the user's deletion of `apps/lecturer-app/template-modules/` (471 files).

With the folder deleted:

- **Tests:** the app suite passes on the public catalog and the new test catalog, the plugin and scripts suites pass, and so do the repository gates.
- **Migration check:** passes with the declared removed prefix.

Not verified here:

- **Browser specs:** the end-to-end specs that consume the changed fixture scripts (`presentation-templates.spec.mjs`, `neutral-theme.spec.mjs`, `backgrounds-browser.mjs`) were not run.
- **Native release qualification:** not run. Its changed scripts were compiled and reviewed, not executed in that harness.

Requirement integration awaits separate authorization (`integration.json`).

## Checked basis

- **Protected paths (task 1.1, 3.2):** 53 files under `openspec/specs/`, `openspec/system-architecture/` and `openspec/catalog.json` are recorded in `evidence/protected-snapshot-before.sha256`; it is identical to the `slim-the-appimage` snapshot, and a fresh snapshot after Apply matches it.
- **Tests (task 2.1):**
  - **Test catalog:** `tests/fixtures/catalog/` holds six artifacts; `tests/native/catalog_roots.py` defines the two roots.
  - **Moved tests:** `test_app_components.py` (8 tests), `test_neutral_theme.py`, `test_performance.py`, `test_presentation_templates.py`, `test_target_snapshot.py`, `test_ui_pipeline.py`, `test_watcher.py`, `test_backgrounds.py`, `test_document_renderer.py` and `app_component_fixture.py`.
  - **Removed test:** `test_composition.py::test_local_catalog_composes_the_shared_template_and_document_themes`.
  - **Behavior kept:** the moved App Component tests still assert the same diagnostics (`APP_COMPONENT_APP_NOT_SELECTED` naming the App and placement, `COMPOSITION_CLIENT_RESOURCE_MISSING`, `COMPOSITION_CLIENT_RESOURCE_OWNER_MISMATCH`), document fallbacks, large-resource capture and preview range responses, now with `fixture-explainer` and `fixture-simulator`.
- **Catalog discovery (task 2.2):** the workaround branch is removed from `TemplateCatalog.discover_native`. No test depended on it.
- **Scripts (task 2.3):**
  - **Compile checks:** `py_compile` passes for every changed script; `node --check` passes for `presentation-templates.spec.mjs`.
  - **Fixture runs:** these ran successfully with output in the session scratchpad or the ignored `output/` folder:
    - `presentation_contents_fixture.py` (with and without `--transitions`): its themed variant links `themes/fixture-banner/appearance.css`, as the spec expects;
    - `presentation_template_fixture.py`;
    - `neutral_theme_fixture.py`;
    - `proof_backgrounds.py`.
- **Migration declaration (task 2.4):**
  - **Prefix:** `apps/publisher/template-modules/` was added to `removedPrefixes`.
  - **Recomputation:** it dropped 413 `removedAfterImport` and 32 `changedAfterImport` entries below that prefix and recorded new hashes for the 23 imported files this change edits. No other entry changed.
  - **Result:** `npm run migration:check` reports 3,872 files verified, 374 reviewed changes, 2 renamed prefixes and 4 removed prefixes.
- **Documentation (task 3.1):**
  - **Guide:** `apps/lecturer-app/docs/modular-templates.md` gained a note on where the public catalog is. The quoted private manifests and the scaffolds are now labeled as coming from a separate catalog, and the Quick Start copies `suite-default`. The three links to public manifests (`revealjs`, `code-server`, `drawio-viewport`) remain.
  - **Search:** a search of the guide finds no remaining claim that the repository contains the removed artifacts.
- **Commands (task 3.2):**
  - `npm test`: plugin 581 passed, 0 failed; app 971 passed, 1 failed. The failure is `test_tray_window.py::test_minimizing_hides_the_window_in_the_tray`; see Limitations.
  - `python3 -m unittest discover -s scripts/tests`: OK.
  - `npm run check`, `npm run migration:check`, `npm run test:architecture`, `npx --no-install openspec validate --all --strict` (31 passed), `sh scripts/book.sh build` and the full `docs-check.py`: exit 0.
  - `python3 scripts/rename/check_names.py`: 1 finding in `apps/lecturer-app/PRODUCT.md:36`, present in `HEAD` and unrelated to this change.

## Limitations

- **Flaky tray test:** `test_minimizing_hides_the_window_in_the_tray` failed once in the full run on the desktop session (`DISPLAY=:0`): the window geometry was `+0+0` instead of `+445+125`. It passed in 3 of 3 isolated reruns. It does not use artifact catalogs.
- **Unrunnable proof scripts:** `scripts/migration/proof_template_regressions.py` and `proof_generated_templates.py` still name `template-modules/templates/` below the app. The removed folder never had that subfolder, so both scripts were already not runnable before this change; they need the separate catalog.
- **Design notes:** `apps/lecturer-app/docs/semantic-block-system.md` and `outline-table-images.md` document the `standard-vscode` Template of the separate catalog throughout and were left unchanged.
- **Benchmark:** `benchmark_publisher.py` now measures with the small `fixture-simulator` App instead of `ann-demonstrator`. Its results are not comparable with earlier ANN measurements, except for runs with an overlaid model file, which dominates them.
- **Spec examples:** the `interactive-app-components` scenarios keep `llm-explainer` as an example App ID; see the proposal.
