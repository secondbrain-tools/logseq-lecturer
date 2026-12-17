# Tasks for slimming the AppImage

## 1. Prepare

- [x] 1.1 Snapshot protected paths in `evidence/protected-snapshot-before.sha256` and preserve the existing dirty work: the deleted `apps/lecturer-app/template-modules/` and the untracked `add-command-line-automation` change.

## 2. Ship the AppImage without unused runtime parts

- [x] 2.1 Add `UNUSED`, `slim_appdir` and `require_slim` to `scripts/appimage.py`. Wire them into `main` after the dependency install, and run `require_xft_tk` after slimming.
- [x] 2.2 Add the tests and negative controls from the design to `scripts/tests/test_appimage.py`.
- [x] 2.3 Build the real AppImage through the production `main` path, record its size, and run the installed smoke on the packaged AppDir. The GUI leg is limited as recorded in `verification.md`.

## 3. Document and prepare integration

- [x] 3.1 Update `user-doc/releases.md`. Review the whole affected section.
- [x] 3.2 Run the repository gates and compare the protected snapshot. Record the results in `verification.md` and prepare a pending `integration.json`.
- [x] 3.3 Remove the package upload from `.github/workflows/ci.yml`, so that only the release workflow stores packages.

## Integration handoff

Separate authorization covers merging the suite-distribution delta into `openspec/specs/suite-distribution/spec.md` and reconciling the catalog. No companion or ADR publication is needed. Fresh release qualification of the new AppImage bytes follows the existing release procedure.
