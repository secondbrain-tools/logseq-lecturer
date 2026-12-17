# Tasks: clarify-layouts-tools-and-keys

Apply follows `design.md`. Write each test first and see it fail. Record results in `verification.md`.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`.
- [x] 1.2 Write the tests of the verification strategy; see them fail against the unchanged sources.

## 2. Ribbon

- [x] 2.1 One label table for the layouts; regenerate the projections; write and register the extension.
- [x] 2.2 Start the groups of a media tab at the top; rebuild `dist`.

## 3. Documentation

- [x] 3.1 Write the tool setup and the presenting keys in `user-doc/README.md`; use the new layout names there and in the Demo tour.

## 4. Records and checks

- [x] 4.1 Update `todo.md` P4, P5, A3, A5; declare the changed imported files; seal a receipt if its inputs change.
- [x] 4.2 Run `npm test`, the new smoke, `npm run demo:generate`, `npm run check`, `npm run contracts:check`, `npm run migration:check`, `npm run test:architecture`, the documentation checks and `openspec validate --all --strict`; compare the protected snapshot; record the results in `verification.md` and `integration.json`.

## Integration handoff

Separately authorized, after Apply:
- Add the two requirements to `openspec/specs/authoring-ribbons/spec.md`.

No model, glossary or ADR companion is pending.
