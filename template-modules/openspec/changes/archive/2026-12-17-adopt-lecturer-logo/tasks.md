# Tasks: adopt-lecturer-logo

## 1. Tooling and drift check

- [x] 1.1 Add `scripts/brand_assets.py` (`write`, `check`) and `scripts/tests/test_brand_assets.py`; prove with a modified temporary copy that the check fails and names the file.

## 2. Working slices

- [x] 2.1 Plugin: add `icon.svg`, declare `logseq.icon`, hash the icon as a build input, replace the toolbar letter with the mark, rebuild the bundle.
- [x] 2.2 Release tooling: add `icon.svg` to the ZIP list in `scripts/suite.py` and to the expected set in `scripts/release.py`; test that a ZIP without the icon is rejected; copy the packaged logo in `scripts/appimage.py`.
- [x] 2.3 Desktop application: add `app/assets/lecturer.svg` and replace the four PNG files. The user confirmed the replacement on 2026-12-09.
- [x] 2.4 Declare the changed imported files in `docs/migration/destination-changes.json`.

## 3. Documentation and evidence

- [x] 3.1 Re-read `user-doc/README.md` and `user-doc/migrate-from-publisher.md`; confirm that no unit names the toolbar button by a letter.
- [x] 3.2 Run the checks of design's verification strategy; record commands, results and limitations in `verification.md`; prepare `integration.json` with pending states.

## Integration handoff - not executed by Apply

Separate authorization is required to merge the added requirement into `openspec/specs/suite-distribution/spec.md` as mapped in design. No model, ADR, glossary or contract companion is pending. Release qualification of the rebuilt plugin bundle and deployment remain separate.
