# Tasks: show-generation-progress

Apply follows `design.md`. Write each test first and see it fail where the design names a behaviour change. Record results in `verification.md`. Snapshot the protected paths before the first edit.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`.

## 2. Step model

- [x] 2.1 Add `test_run_progress.py`, then `app/ui/run_progress.py`. Add the module to the toolkit-free rule with its negative control.

## 3. UI calls

- [x] 3.1 Add the `steps` observer to `UiCalls` with its tests in `test_ui_pipeline.py` and the real-export contract test in `test_performance.py`.

## 4. Main window

- [x] 4.1 Show steps, move the bar on a timer, keep the cancel text, and prove every scenario in `test_publish_page.py`. Added in Apply: the step line wraps at the status column's width.

## 5. Documentation and checks

- [x] 5.1 Update `user-doc/README.md` (design, "User documentation plan").
- [x] 5.2 Run the repository checks (`npm test`, `npm run test:architecture`, `npm run check`, `npm run docs:check`, `openspec validate --strict`), compare the protected snapshot, and record the conclusion in `verification.md` and `integration.json`.

## Integration handoff

Separately authorized, after Apply:
- Merge the added requirement into `openspec/specs/suite-distribution/spec.md`.
- Add the implementation-map sentence mapped in design, "Publication and reconciliation mapping".

No model, glossary, ADR or contract companion is pending.
