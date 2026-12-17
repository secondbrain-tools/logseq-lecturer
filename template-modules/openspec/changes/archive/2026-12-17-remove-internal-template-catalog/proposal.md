# Remove the app-internal template catalog

## Why and outcome

The Lecturer app kept a second artifact catalog at `apps/lecturer-app/template-modules/` (471 tracked files). It contained the user's own designs:

- **Apps:** `llm-explainer`, `ann-demonstrator`.
- **Presets:** `hs-esslingen`, `hs-esslingen-llm`, `standard`, `standard-ann`.
- **Themes:** the Esslingen, Zukunftsspender and `standard*` themes.
- **Runtimes:** `marimo`, `remote-notes-client`, `remote-notes-server`.
- **Plugins:** `notes-client`, `slot-mounter`.
- **Scaffolds:** the App Component scaffolds.

On 2026-12-11 the user moved these artifacts to a separately maintained catalog (`lecturer-template-modules`) and deleted the folder in the working tree. The public catalog in the repository-root `template-modules/` holds exactly the built-ins that the app ships in `app/builtin_artifacts`.

After the deletion, the app test suite reported 51 failures and 18 errors, and `npm run migration:check` rejected the undeclared removal.

The outcome is a repository without private designs:

- **Tests:** they use the public catalog plus a minimal test-only catalog.
- **Scripts:** development and qualification scripts read the public catalog.
- **Migration check:** the declaration covers the removal.
- **Documentation:** the developer docs no longer present private artifacts as part of the repository.

## Scope and acceptance

- **App tests:** pass without `apps/lecturer-app/template-modules/`. Generic behavior that needed a private App, Preset or Theme is exercised with stand-ins in `apps/lecturer-app/tests/fixtures/catalog/`.
- **Removed test:** the one test that asserted the presence of private Themes is removed, because it tested the private catalog itself.
- **Scripts:** the development, end-to-end and release scripts read the repository-root catalog, the shipped built-ins or the test catalog. The release's native qualification no longer names the removed folder.
- **Catalog code:** the checkout-only workaround in `TemplateCatalog.discover_native`, which silently added the public root whenever the removed folder was a root, is removed.
- **Migration check:** `npm run migration:check` passes with a declared removed prefix (ADR-suite-012).
- **Requirement:** the obligation to supply the local LLM and ANN App Presets is removed from `interactive-app-components`, because those Apps are no longer part of this product.

Non-goals:

- The private artifacts themselves are not changed; they live in the user's catalog.
- The repository-root public catalog, the shipped built-ins and their reviewed inventory are unchanged.
- The legacy-default handling for a saved relative `template-modules` root stays, as required by `suite-distribution`.
- Two historical migration proof scripts (`proof_template_regressions.py`, `proof_generated_templates.py`) compile `templates/` that the removed folder did not contain. They were already not runnable before this change and stay unchanged.

## Owning contexts and architecture

Publishing owns catalog discovery (`TemplateCatalog`) and App Component behavior. The suite foundation owns the migration check and the development scripts. ADR-suite-003 already decides that designs excluded from the public catalog are used through an external catalog with their existing IDs.

## Capabilities

### Modified Capabilities

- `interactive-app-components` loses the requirement "Supply native components for the local LLM and ANN App Presets".

## Decisions and risks

The other `interactive-app-components` scenarios use `llm-explainer` as an example App ID. They describe generic behavior and stay valid for an App of that ID in an external catalog; the tests exercise the same behavior with `fixture-explainer`.

Users who selected the moved artifacts must add the separate catalog under **Settings**. ADR-suite-003 describes exactly this path, and existing IDs are kept.
