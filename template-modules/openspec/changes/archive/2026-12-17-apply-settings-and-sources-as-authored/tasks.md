# Tasks: apply-settings-and-sources-as-authored

Apply follows `design.md`. Write each test first and see it fail. Record results in `verification.md`.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`.
- [x] 1.2 Write the tests of the verification strategy; see them fail against the unchanged sources.

## 2. Recycle bin

- [x] 2.1 Add `Repository.recycled`; use it in `discover`, `group_members` and the snapshot.
- [x] 2.2 Filter recycled candidates in the plugin's node picker.

## 3. Block defaults

- [x] 3.1 Limit the block defaults of view and tone to text blocks.

## 4. Heading numbering

- [x] 4.1 Give `document_heading_numbering` its default scopes; regenerate the projections and `dist`; write and register the extension.

## 5. Records and checks

- [x] 5.1 Seal a new Suite Default receipt; declare the changed imported files.
- [x] 5.2 Update `user-doc/defaults.md` and `todo.md` A2, A12, A13.
- [x] 5.3 Run `npm test`, `npm run demo:generate`, `npm run check`, `npm run migration:check`, `npm run contracts:check`, `npm run test:architecture`, the documentation checks and `openspec validate --all --strict`; compare the protected snapshot; record the results in `verification.md` and `integration.json`.

## Integration handoff

Separately authorized, after Apply:
- Create `openspec/specs/recycled-pages/spec.md` and `openspec/specs/block-type-defaults/spec.md` with their catalog entries; replace the requirement in `openspec/specs/document-heading-numbering/spec.md`.

No model, glossary or ADR companion is pending.
