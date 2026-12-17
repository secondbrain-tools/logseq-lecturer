# Tasks for removing the app-internal template catalog

## 1. Prepare

- [x] 1.1 Snapshot protected paths in `evidence/protected-snapshot-before.sha256` and preserve existing work: the uncommitted `slim-the-appimage` change and the untracked `add-command-line-automation` change.

## 2. Move consumers off the removed catalog

- [x] 2.1 Add the test catalog and `tests/native/catalog_roots.py`. Move the native tests to the public and test catalogs, and remove the private-catalog test.
- [x] 2.2 Remove the checkout-only root workaround from `TemplateCatalog.discover_native`.
- [x] 2.3 Point the development, end-to-end and release scripts at the root catalog, the shipped built-ins or the test catalog, and run the fixture scripts.
- [x] 2.4 Declare the removal and the reviewed file changes in `docs/migration/destination-changes.json`.

## 3. Document and prepare integration

- [x] 3.1 Update `apps/lecturer-app/docs/modular-templates.md`.
- [x] 3.2 Run the repository gates and compare the protected snapshot. Record the results in `verification.md` and prepare a pending `integration.json`.

## Integration handoff

Separate authorization covers removing the requirement from `openspec/specs/interactive-app-components/spec.md` and reconciling the catalog. No companion or ADR publication is needed.
