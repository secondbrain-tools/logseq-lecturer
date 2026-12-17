# Tasks: keep-outline-controls-reliable

Apply follows `design.md`. Write each test first and see it fail. Record results in `verification.md`.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`.

## 2. Freeze (P2)

- [x] 2.1 Add `tests/native-toggle-loop-ui-smoke.mjs` and see it time out against the previous build.
- [x] 2.2 Change the class write in `hideDuplicates`; rebuild; the smoke passes.

## 3. Failed reads (P7)

- [x] 3.1 Add the model and controls tests and see them fail.
- [x] 3.2 Raise a failed parent read from `outlineModel`; repeat a timed-out refresh with growing delay; reset the counter on success and on a data change.

## 4. Records

- [x] 4.1 Update `todo.md` P2, P6, P7 and P8.

## 5. Checks

- [x] 5.1 Run the plugin suite, both outline smokes, `npm test`, `npm run check`, `npm run migration:check`, `npm run test:architecture` and `openspec validate --all --strict`; compare the protected snapshot; record the results in `verification.md` and `integration.json`.

## Integration handoff

Separately authorized, after Apply:
- Add the requirement of `specs/authoring-ribbons/spec.md` to `openspec/specs/authoring-ribbons/spec.md`.

No model, glossary, ADR or contract companion is pending.
