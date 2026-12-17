# Tasks: speed-up-the-plugin

Apply follows `design.md`. Write each test first and see it fail. Record results in `verification.md`.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`.
- [x] 1.2 Write `tests/install-round-trips.test.js` and `tests/style-read.test.js`; see them fail against the unchanged sources.

## 2. Installation

- [x] 2.1 Count the gateway's SDK calls and answer repeated graph checks; use them in the session, the choice registration and the tag field links.
- [x] 2.2 Read in batches and reuse fresh reads in the installer, the choice registration, the tag field links and the property labels.

## 3. Styles and long page

- [x] 3.1 Pull only the decoded attributes for the styles.
- [x] 3.2 Write `tests/e2e/specs/long-page.spec.mjs`; run it against the build without and with the change.

## 4. Records and checks

- [x] 4.1 Rebuild `dist`; update `todo.md` P1, P6, P7 and `demo/README.md`; declare the changed imported files.
- [x] 4.2 Run `npm test`, the Setup smokes, `npm run demo:generate`, `npm run check`, `npm run contracts:check`, `npm run migration:check`, `npm run test:architecture`, the documentation checks and `openspec validate --all --strict`; compare the protected snapshot; record the results in `verification.md` and `integration.json`.

## 5. Field links in one write (P1, added on 2026-12-14)

- [x] 5.1 Write `tests/e2e/specs/tag-field-links.spec.mjs`; compare one write of the relation with one write per field in Logseq 2.0.2.
- [x] 5.2 Write the `attach` tests in `tests/tag-properties.test.js` and the write count in `tests/install-round-trips.test.js`; see them fail.
- [x] 5.3 Add `TagPropertyCompatibility.attach` and `LogseqGateway.addTagProperties`; link the fields of a Tag with one write in phase 4.
- [x] 5.4 Extend `long-page.spec.mjs` with the blocks outside the window (P8).
- [x] 5.5 Rebuild `dist`; update `todo.md` P1 and P8; run the checks of 4.2 again; record the results in `verification.md`.

## Integration handoff

Separately authorized, after Apply:
- Add the requirement to `openspec/specs/authoring-setup/spec.md` and the requirement to `openspec/specs/authoring-ribbons/spec.md`.

No model, glossary or ADR companion is pending.
