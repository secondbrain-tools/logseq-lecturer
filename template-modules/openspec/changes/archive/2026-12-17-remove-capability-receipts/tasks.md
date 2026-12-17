# Tasks: remove-capability-receipts

## 1. Tests first

- [x] 1.1 Write `test_template_copies.py` for both scenarios and the test for the animation notice; see the copy tests fail.

## 2. App

- [x] 2.1 Add `check_declared_resources` with readable texts.
- [x] 2.2 Remove the receipts, the capability check and the accepted-input bindings; keep the animation notice and the generated files.

## 3. Scripts and checks

- [x] 3.1 Reduce `proof_templates.py` to a render proof with a native test; remove the scripts and tests that make receipts.
- [x] 3.2 Remove the receipt parts of the installation and release checks.

## 4. Documentation

- [x] 4.1 Update the app README, the contracts README, `MODULAR_TEMPLATES.md` and the Themes page.

## 5. Evidence

- [x] 5.1 Compare outputs before and after, run all checks, and write `verification.md` and `integration.json`.
