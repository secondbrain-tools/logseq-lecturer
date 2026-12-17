# Tasks: treat-linked-assets-as-media

Apply follows `design.md`. Write each test first and see it fail. Record results in `verification.md`.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`.

## 2. Lecturer app

- [x] 2.1 Plan the caption of an asset row as text; tests for the Presentation and the Document.
- [x] 2.2 Read a reference to a captioned asset block as a figure reference; keep an uncaptioned one as media; tests.
- [x] 2.3 Seal a new Suite Default receipt, because the changed modules are its inputs.

## 3. Lecturer plugin

- [x] 3.1 Read the referenced blocks in `outlineModel` and give a linking block the media fields of an uncaptioned asset; tests.

## 4. Documentation and Demo graph

- [x] 4.1 Add the paragraph to `user-doc/README.md`; update `todo.md` A7 and P3.

## 5. Checks

- [x] 5.1 Run `npm test`, `npm run demo:generate`, `npm run check`, `npm run test:architecture`, the documentation checks and `openspec validate --all --strict`; compare the protected snapshot; record the results in `verification.md` and `integration.json`.

## Integration handoff

Separately authorized, after Apply:
- Add the requirement of `specs/slide-context-formatting/spec.md` to `openspec/specs/slide-context-formatting/spec.md`.

No model, glossary, ADR or contract companion is pending.
