# Tasks: add-dark-colour-scheme

Apply follows `design.md`. Write each test first and see it fail where the design names a behaviour change. Record results in `verification.md`. Snapshot the protected paths before the first edit.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`. Confirm that the Apply of `resolve-main-window-critique` is committed.

## 2. Palettes and recolouring

- [x] 2.1 Add `PALETTES` with the dark palette and run the contrast tests for both palettes.
- [x] 2.2 Split `_configure` into its one-time and colour parts and add `theme.use_scheme` with the pure token mapping. Prove the recolouring test, including its negative control.

## 3. System preference

- [x] 3.1 Add `app/ui/system_appearance.py` (`read_preference`, `watch`, `resolve`) and `test_system_appearance.py` with stub host tools. Add the module to the architecture check's toolkit-free rule with its negative control. Check the AppImage's `AppRun` for `LD_LIBRARY_PATH`.

## 4. Setting and windows

- [x] 4.1 Add `appearance.colour-scheme`, its validation and the Appearance page in Settings.
- [x] 4.2 Apply the scheme at startup, on Save and on system changes; stop the watch on close. Prove the startup, Settings and live-change tests, and the thread rule.

## 5. Documentation and evidence

- [x] 5.1 Update `user-doc/README.md` (design, "User documentation plan") and review the whole unit.
- [x] 5.2 Review the main window, Settings and dialogs in Dark; record the findings in `evidence/`. Read the real portal once on the development machine and record the observed answer.
- [x] 5.3 Run the repository checks (`npm test`, `npm run test:architecture`, `npm run check`, `npm run docs:check`, `openspec validate --strict`), compare the protected snapshot, and record the conclusion in `verification.md` and `integration.json`.

## Integration handoff - not executed by Apply

Separate authorization is required for these steps:

- Merge this change's `suite-distribution` delta (one added requirement) after the deltas of `refresh-desktop-appearance` and `resolve-main-window-critique`.
- Add the implementation-map sentence mapped in design, "Publication and reconciliation mapping".

No model, glossary, ADR or contract companion is pending. Release qualification and deployment remain separate.
