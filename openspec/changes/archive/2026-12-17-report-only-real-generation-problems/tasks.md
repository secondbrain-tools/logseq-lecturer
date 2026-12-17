# Tasks: report-only-real-generation-problems

Apply follows `design.md`. Write each test first and see it fail. Record results in `verification.md`.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`.

## 2. Composition

- [x] 2.1 Report an inapplicable artifact only when the selection for the output requested it; test default, shared and requested selections.
- [x] 2.2 Turn composition notices into Diagnostics with their own code and parameter; describe `ARTIFACT_TARGET_INAPPLICABLE`; test through `NativeProcessor.plan`.

## 3. Adaptations

- [x] 3.1 Add `DOCUMENT_ADAPTATIONS` and `notice_severity`; use them for renderer notices and capability fallbacks; describe every adaptation code.
- [x] 3.2 Report the linearized frame capability only for a frame whose children carry a page setting; test with `plan_features`.
- [x] 3.3 Seal a new Suite Default receipt.

## 4. Title Slide

- [x] 4.1 Report `DOCUMENT_TITLE_SLIDE_OMITTED` in the planner; describe it; tests for every scenario.

## 5. Documentation and Demo graph

- [x] 5.1 Remove the tolerances from `demo/tools/generate.mjs` and its test; correct `demo/README.md`, `user-doc/demo.md`, `user-doc/defaults.md` and `todo.md`.

## 6. Checks

- [x] 6.1 Run `npm test`, `npm run demo:generate`, `npm run check`, `npm run migration:check`, `npm run test:architecture`, the documentation checks and `openspec validate --all --strict`; compare the protected snapshot; record the results in `verification.md` and `integration.json`.

## Integration handoff

Separately authorized, after Apply:
- Merge the new spec `generation-notices` into `openspec/specs/` and add it to `openspec/catalog.json`.

No model, glossary, ADR or contract companion is pending.
