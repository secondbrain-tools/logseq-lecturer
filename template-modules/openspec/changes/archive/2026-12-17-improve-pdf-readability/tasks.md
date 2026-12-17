# Tasks: improve-pdf-readability

Apply follows `design.md` and starts after `declare-theme-tokens` and `ship-fonts-with-themes` are applied and the work of `refresh-suite-default-slides` is committed. Write each test first and see it fail. Record results in `verification.md`.

## 1. Fonts and sample review

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`; record the page count of the Suite Default Document fixtures.
- [x] 1.2 Ask the lecturer to approve the source of Source Sans 3 and the download (file names, source, size). Then download into an empty directory, check the files with the font reader, place regular, italic, bold, bold italic and `OFL.txt` under `template/fonts/source-sans-3/`, and record their SHA-256 digests.
- [x] 1.3 Establish how the margin token reaches the page (`design.md`, "Document renderer").
- [x] 1.4 Compile the samples; the lecturer chooses side margin, justification and spacing; record the choice in `verification.md` and in `proposal.md`, and adjust the scenario values if the margin changes.

## 2. Renderer

- [x] 2.1 Take font and size from the Template's Document tokens in `DocumentRenderer.render`, with **Theme font** first and today's values as fallback; native tests in `tests/native/test_document_look.py` for the three cases of the design; `test_document_renderer.py` passes unchanged.

## 3. Suite Default

- [x] 3.1 Declare the family and the three tokens; update `theme.typ` and `presentation.typ` with the chosen values; PDF tests for the six scenarios of "Set the Document of Suite Default for reading".
- [x] 3.2 Update the expectations of existing Document tests that depend on size, margin or page count, listing each in `verification.md`.
- [x] 3.3 Update the digests in `builtin-public-inventory.json` and derive `app/builtin_artifacts/`; `scripts/builtin_inventory.py` and `test_neutral_theme.py` pass.

## 4. Documentation

- [x] 4.1 Update `user-doc/README.md` and `user-doc/themes.md` as the design's "User documentation plan" maps; update `template-modules/templates/suite-default/README.md`; note in `todo.md`, entry A16, the PDF look this change covers.

## 5. Checks

- [x] 5.1 Run `npm test`, the production browser suite, `npm run demo:check`, `npm run check`, `npm run test:architecture`, `./scripts/book.sh build` and `docs-check.py`; compare the protected snapshot with `evidence/protected-snapshot-after.sha256`.

The lecturer looks at a generated handout of the Demo graph before the change is closed.

## Integration handoff - not executed by Apply

Separately authorized, after Apply:
- Merge the added requirement into `openspec/specs/neutral-default-theme/spec.md`.
- Extend the implementation map by the sentence mapped in `design.md`, "Publication and reconciliation mapping".
- Run `closure.py` after these writes and before the archive move.
