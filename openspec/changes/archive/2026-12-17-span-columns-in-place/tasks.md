# Tasks: span-columns-in-place

Apply follows `design.md`. Write each test first and see it fail where the design names a behaviour change. Record results in `verification.md`. Snapshot the protected paths before the first edit.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`.

## 2. Column container

- [x] 2.1 Add `pub-columns` and `pub-body-height` to `native.typ`, with tests that compile them: balanced part, long part, part near the foot of a page, margins in their three forms.

## 3. Renderer

- [x] 3.1 Emit spans, column regions, page breaks and gaps as markers and resolve them in `columns_region`; set the page to one column when the plan needs regions; tests for every scenario of "Print an element across the text columns where it stands".
- [x] 3.2 Balance the run above a span and keep the media limit; tests for every scenario of "Divide the text above an element across the columns".
- [x] 3.3 Guard containers (figure block, bulleted list, unresolved-marker error) and prove unchanged output for a PDF without spans; replace the two tests that fix the page regions.
- [x] 3.4 Bound the decision of a divided part so that the layout settles; stress tests with warnings reported.
- [x] 3.5 Describe the four notices of this area in the catalog; seal a new Suite Default receipt.

## 4. Documentation and Demo graph

- [x] 4.1 Add the section to `user-doc/themes.md`; correct `user-doc/demo.md` and `demo/README.md`.
- [x] 4.2 Add the status line to `todo.md` A10; correct the cheat sheet's comments and texts; generate the Demo graph and read the cheat sheet's pages.

## 5. Checks

- [x] 5.1 Run `npm test`, `npm run demo:check`, `npm run check`, `npm run migration:check`, the documentation checks and `openspec validate --all --strict`; compare the protected snapshot; record the conclusion in `verification.md` and `integration.json`.

## Integration handoff

Separately authorized, after Apply:
- Merge the new spec `document-text-columns` into `openspec/specs/` and add it to `openspec/catalog.json`.

No model, glossary, ADR or contract companion is pending.
