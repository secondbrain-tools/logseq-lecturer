# Design for removing the app-internal template catalog

## Approach

Keep the user's deletion of `apps/lecturer-app/template-modules/`. Move every consumer to one of three catalogs:

- **Public catalog:** the repository-root `template-modules/`.
- **Shipped built-ins:** `app/builtin_artifacts`, for code that also runs from a copied app in release qualification.
- **Test catalog:** the new `apps/lecturer-app/tests/fixtures/catalog/`, for behavior that needs artifacts the public catalog does not have.

### Test catalog

Six minimal artifacts, with a README that forbids shipping them:

| Artifact | Type | Stands in for | Used by |
| --- | --- | --- | --- |
| `fixture-explainer` | App, components `step-architecture`, `step-tokens`, `step-logits`, entry `app/include.js`, one injected stylesheet | `llm-explainer` | `test_app_components.py` |
| `fixture-simulator` | App, components `Phase`, `Sweep` | `ann-demonstrator` | `test_app_components.py`, `test_performance.py`, `benchmark_publisher.py` |
| `fixture-explainer-preset`, `fixture-simulator-preset` | Presets selecting one App each | `hs-esslingen-llm`, `standard-ann` | the same tests; the second Preset drives the "App not selected" case |
| `fixture-banner` | presentation Theme extending `default`, `title_slide_style: banner` default, own `presentation-stylesheet` | `esslingen-presentation` | `test_neutral_theme.py`, `presentation_contents_fixture.py` and `presentation-templates.spec.mjs` |
| `fixture-document` | document-only Theme extending `default` | `hs-esslingen` | `test_neutral_theme.py` |

`tests/native/catalog_roots.py` defines `PUBLIC_CATALOG` and `FIXTURE_CATALOG` for the native tests. Tests that ran against both old roots now use `[PUBLIC_CATALOG, FIXTURE_CATALOG]` or only `PUBLIC_CATALOG`.

The two large-resource tests create the `models/` folder of their copied App, which the LLM App used to provide.

### Removed test

`test_composition.py::test_local_catalog_composes_the_shared_template_and_document_themes` asserted that the private Themes `standard`, `hs-esslingen`, `zukunftsspender` and `standard-vscode` exist. It tested the private catalog, not product behavior, and is removed.

### Catalog discovery

`TemplateCatalog.discover_native` loses the branch that appended the root catalog when the app-internal folder was among the roots. Discovery now reads exactly the given roots. A missing root still fails with `NATIVE_ARTIFACT_MANIFEST_REQUIRED`, and duplicates fail with `ARTIFACT_ID_DUPLICATE`. No source dependency changes.

### Scripts

- **Path change to the root catalog:**
  - `proof_backgrounds.py`, `presentation_template_fixture.py`, `neutral_theme_fixture.py`, `benchmark_publisher.py`;
  - in `scripts/migration`: `proof_staged_runtime.py`, `production_behavior_probe.py`, `proof_templates.py`, `proof_document_regions.py`, `production_generated_probe.py`, `qualify_native_inputs.py`, `producer_conformance.py`, and the checkout branches of `release_native_worker.py` and `production_pipeline_probe.py`.
- **Root catalog plus test catalog:**
  - `presentation_contents_fixture.py` uses both and `fixture-banner`;
  - `presentation-templates.spec.mjs` expects `themes/fixture-banner/appearance.css`.
- **Test App:** `benchmark_publisher.py` uses `fixture-simulator` and its Preset.
- **Shipped built-ins only:** `proof_content_fit.py`, which runs in native release qualification.
- **Unchanged and not runnable:** `proof_template_regressions.py` and `proof_generated_templates.py` compile private `templates/` that the removed folder never contained. They were already not runnable before this change.

### Migration declaration

Add `apps/publisher/template-modules/` to `removedPrefixes` in `docs/migration/destination-changes.json`. Drop the entries below that prefix from `removedAfterImport` (413) and `changedAfterImport` (32). Record the new hashes of the 23 imported files this change edits, including the guide. Review the recomputed declaration so that it changes nothing else.

### Failure handling and rollback

Reverting the change restores the tests' dependency on the deleted folder; the private artifacts stay available in the user's catalog. The catalog-discovery change only affects callers that name the deleted folder, which then fail visibly instead of reading a different root.

## Verification strategy

| Behavior | Check | Scope |
| --- | --- | --- |
| App suite without the folder | `npm test` (plugin, app, scripts) | Full suites in the working tree with the folder deleted. |
| Generic App Component behavior keeps its evidence | `tests/native/test_app_components.py` (8 tests) against the test catalog, including "App not selected", missing entry, document fallback, large resources and owner checks. | Real export, materializer and preview server. |
| Neutral theme behavior | `test_neutral_theme.py`: banner title default without the field, selection precedence with a Preset that selects an App, combining a custom catalog with public roots. | Real catalog and renderer. |
| Scripts used by end-to-end specs | Run `presentation_contents_fixture.py` (both modes), `presentation_template_fixture.py`, `neutral_theme_fixture.py` and `proof_backgrounds.py`. `node --check` the changed spec; `py_compile` the changed scripts. | Real fixture generation; browser specs not run. |
| Migration declaration | `npm run migration:check`. Review the declaration diff. | Exact files. |
| Repository gates | `npm run check`, `npm run test:architecture`, `npx openspec validate --all --strict`, books and `docs-check.py`, protected snapshot comparison. | Existing gates. |

## Publication and reconciliation mapping

| Basis | Action | Maintained target | Check |
| --- | --- | --- | --- |
| interactive-app-components delta | Remove the requirement during authorized integration. | `openspec/specs/interactive-app-components/spec.md` | Preserve the other requirements; validate strictly. |
| ADR assessment | Reuse ADR-suite-003; no record. | — | — |
| Developer documentation | Apply updates the guide. | `apps/lecturer-app/docs/modular-templates.md` | Review the whole guide for remaining claims about the removed folder. |

## arc42 views

No view changes; see [impact](impact.md).

## User documentation plan

| Audience / need | Basis | Action | Checks |
| --- | --- | --- | --- |
| Developers composing artifacts | `apps/lecturer-app/docs/modular-templates.md`, the public catalog listing | State where the public catalog is and which quoted manifests and scaffolds come from a separate catalog; keep the links to public manifests. | Search the guide for repository claims about private artifacts. |
| Readers of the `standard-vscode` design notes | `semantic-block-system.md`, `outline-table-images.md` | No change: these notes document a Template of the separate catalog throughout. | Recorded in `verification.md`. |
