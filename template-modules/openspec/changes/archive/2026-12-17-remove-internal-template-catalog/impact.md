# Impact of removing the app-internal template catalog

## Reviewed baseline

- **Decisions:**
  - [ADR-suite-003](../../specs/suite-distribution/architecture/ADR-suite-003.md): release-owned built-ins and the reviewed public inventory; designs excluded by review are used through an external catalog.
  - ADR-suite-012 (proposed in the active change `treat-proof-logs-as-development-output`): `removedPrefixes` in the migration declaration, which `scripts/migration_check.py` already implements.
- **Code:** `TemplateCatalog.discover_native` in `apps/lecturer-app/app/template_architecture/catalog.py`.
- **Requirements:** `interactive-app-components`, `suite-distribution` ("Resolve unavailable legacy template default", "Distribute the reviewed public catalog"), `neutral-default-theme` ("Provide an editable Suite Default reference").
- **Measurement:** recorded in the [proposal](proposal.md). An experiment in a disposable worktree of `HEAD` (2026-12-12) pointed the app folder at the root catalog: 960 app tests passed and 13 failed, because they needed private Apps, Presets or Themes or asserted the private catalog.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `interactive-app-components` | Owns App Component behavior and the local LLM/ANN Preset obligation. | Contract delta (REMOVED requirement). | The product no longer contains those Apps or Presets. Generic placement, fallback and large-resource requirements stay. Their example IDs remain valid for an external catalog. |
| `suite-distribution` | Owns the public catalog and the legacy-default fallback. | Unchanged. | The public catalog already lives at the repository root, and the legacy fallback concerns user settings, not this folder. |
| `neutral-default-theme` | Owns the editable Suite Default reference at the repository root. | Unchanged. | Unaffected by the app folder. |
| `suite-foundation` | Owns the migration check and development tooling. | Implementation only. | Applies ADR-suite-012's removed-prefix mechanism. |

## Boundary assessment

- **Product code:** the only change is in the Publishing adapter `TemplateCatalog.discover_native`. The removed branch applied only when a caller passed the deleted folder as a root, in a checkout where the root catalog exists. Installed packages never took it. No port, use case or composition binding changes.
- **Release qualification:** `scripts/proof_content_fit.py`, `release_native_worker.py` and `production_pipeline_probe.py` run in it. Their checkout-mode catalog paths move to the root catalog or the shipped built-ins.
- **Test-only consumers:** the test fixtures (`tests/native/app_component_fixture.py`, `test_target_snapshot.py`) and the development scripts.

## Model, architecture, and documentation effects

No domain concept changes. App, Preset, Theme and App Component keep their meaning; only the repository stops containing specific instances.

- **ADRs:** ADR-suite-003 is reused. The change also uses the removed-prefix mechanism proposed by ADR-suite-012 and already implemented in `scripts/migration_check.py`.
- **Implementation map:** `implementation-map.md` does not name the removed folder.
- **Developer documentation:**
  - `apps/lecturer-app/docs/modular-templates.md` quotes private manifests as "real" repository files and says the repository ships the App Component scaffolds.
  - `semantic-block-system.md` and `outline-table-images.md` describe the `standard-vscode` template of the separate catalog; see the design's documentation plan.
- **Migration declaration:** `docs/migration/destination-changes.json`.

## arc42 impact

None. `deployment.md` already describes built-ins from the installed package and user-owned catalogs selected in Settings.

## User documentation impact

| Audience / task | Existing unit | Action |
| --- | --- | --- |
| Authors and users selecting catalogs | `user-doc/README.md`, `user-doc/releases.md` "Review the public catalog" | Unchanged. They already describe the root public catalog and custom catalogs. |
| Developers working with artifacts | `apps/lecturer-app/docs/modular-templates.md` | Update: say where the public catalog is and that the quoted private manifests and scaffolds belong to a separate catalog. |
