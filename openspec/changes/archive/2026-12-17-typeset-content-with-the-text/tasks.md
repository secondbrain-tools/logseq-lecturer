# Tasks: typeset-content-with-the-text

Apply follows `design.md`. Write each test first and see it fail. Record results in `verification.md`.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`.
- [x] 1.2 Write `tests/native/test_typesetting.py`, `scripts/proof_typesetting.py` and `tests/e2e/production-specs/typesetting.spec.mjs`; see them fail against the unchanged sources.

## 2. Formulas

- [x] 2.1 Take MathJax's SVG and its em extent in `render_math`; carry `em` in the media entry.
- [x] 2.2 Size and align formulas in em in the Presentation and the Document.

## 3. Document

- [x] 3.1 Give numbered code the row gap of its leading.
- [x] 3.2 Keep a block's own text with its first child.

## 4. Presentation

- [x] 4.1 Apply Font size and Font scale to a generated list.

## 5. Records and checks

- [x] 5.1 Seal a new Suite Default receipt; declare the changed imported files.
- [x] 5.2 Update `todo.md` A6, A8, A9 and A14.
- [x] 5.3 Run `npm test`, the new browser spec, `npm run demo:generate`, `npm run check`, `npm run migration:check`, `npm run test:architecture`, the documentation checks and `openspec validate --all --strict`; compare the protected snapshot; record the results in `verification.md` and `integration.json`.

## 6. Code colours (A15, added on 2026-12-14)

- [x] 6.1 Correct the fixture of `scripts/migration/proof_media.py` (Size Fixed for its frame); see `production-specs/media.spec.mjs` fail at its code colours.
- [x] 6.2 Start the Reveal highlight plugin after the highlighter has loaded; let Reveal count the step fragments; number the copies.
- [x] 6.3 Update `todo.md` A15; run `npm test`, the browser specs, `npm run demo:generate`, the repository checks and `openspec validate --all --strict`; record the results in `verification.md`.

## Integration handoff

Separately authorized, after Apply:
- Create `openspec/specs/content-typesetting/spec.md` from `specs/content-typesetting/spec.md` and add its catalog entry.

No model, glossary, ADR or contract companion is pending.
