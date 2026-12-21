# Verification: ship-fonts-with-themes

## Baseline review on 2026-12-21

The verification strategy requires trying a branded Theme with its own font family outside the repository. Completion of that check has not been confirmed. The existing requirements and scenarios remain in the merged baseline after the Lecture terminology update. Reviewed the affected requirement headings and mapped documentation against the current contracts, implementation map and rendered books. Refreshed the file fingerprints while keeping reconciliation pending. Repository checks cannot confirm the external result.

## Integration review, 2026-12-17

The requirements and mapped publications were integrated. Closure remains pending. The verification strategy requires trying a branded Theme with its own font family outside the repository. Completion of that check has not been confirmed.

Reviewed requirement and scenario coverage in `command-line-automation`, `neutral-default-theme` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `apps/lecturer-app/MODULAR_TEMPLATES.md`
- `openspec/specs/suite-foundation/architecture/implementation-map.md`
- `openspec/system-architecture/implementation-map.md`
- `user-doc/command-line.md`
- `user-doc/themes.md`

- Reviewed the shared requirement with declare-theme-tokens and applied the later implemented rule while preserving the other named scenarios.
- Reviewed the shared requirement with improve-pdf-readability and applied the later implemented rule while preserving the other named scenarios.

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply ran on 2026-12-15 on branch `fix-demo-graph-findings`, on top of `d387de8`, after `declare-theme-tokens` and in the same uncommitted checkout.

- **Delivered:** tasks 1.1 to 7.1. Every scenario of the two added requirements and of the modified requirement is proved by an automated test: native tests in `apps/lecturer-app/tests/native/test_theme_fonts.py` (real catalog, composition, materializer, `NativeProcessor._payload`, renderers and Typst compile through the bounded worker; the PDF's fonts read with `pdffonts`), `test_diagnostic_text.py` and `test_cli_catalog.py`, and browser tests in `apps/lecturer-app/tests/e2e/production-specs/theme-fonts.spec.mjs` against decks from `apps/lecturer-app/scripts/theme_fonts_fixture.py`.
- **Established in slice 1 (task 1.3):**
  - The Typst binding's `Fonts(font_paths=...)` finds fonts only in directories; a path to a single file reports nothing. `font_faces` therefore copies each file into a directory of its own.
  - The captured files of a composition are bytes in the snapshot bundle, keyed by include path for a Template file and by `themes/<id>/<path>` for a Theme file. `bind_font_families` writes them to a temporary directory for reading.
  - The family that a PDF uses is read from the embedded font names that `pdffonts` lists (for example `SourceSansPro-Semibold`). The binding gives no warning for a missing glyph, so the fallback to DejaVu Sans is shown by DejaVu Sans being embedded.
  - The compiler receives the PDF family's files under `resources/theme-fonts/0/`, so a replaced family's other files stay out of its sight.
- **Changed in Apply:**
  - `→` is part of Source Sans Pro, so the tests for "Show a character that the family lacks" use `☺`.
  - A notice for a `font` token says that headings use the family of body text; a notice for **Theme font** says that body text uses DejaVu Sans. Both share the code `HTML_THEME_FONT_FALLBACK`, as the design states, with one text that covers both.
  - `tests/e2e/production-specs/templates.spec.mjs` expected the Template's `.woff` file of Source Sans Pro to load; it now also accepts the declared `.ttf`, which a generated deck loads through the generated `@font-face` rules (design: both rules name the same family). That test still fails for an older reason (see `declare-theme-tokens`, "Full checks").
  - The Themes page got the subsection "Ship a font family with a Theme" after the token table, so that the first example and its explanation stay together.
- **Limits:**
  - Every test uses Source Sans Pro as the shipped family; the repository holds no other licensed font file. The lecturer tries one branded Theme outside the repository before the change is closed (design, "Verification strategy").
  - The browser tests were written after the renderer code. Two negative controls show that they detect the behaviour: without the generated `@font-face` rules "Use a Theme's family in the Presentation" fails; with the old heading rule "Set a heading font for Slides" fails.
  - The Presentation keeps the Template's own loading of Source Sans Pro in `reveal-theme/white.css`; the generated rules name the same family.
- **Protected paths:** unchanged, 56 of 56 entries match `evidence/protected-snapshot-before.sha256` (taken from the same unchanged state as for `declare-theme-tokens`).
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Apply results

| Task | Check | Result |
| --- | --- | --- |
| 1.1 Snapshot | As for `declare-theme-tokens` | 56 entries; unchanged at the start of this change. |
| 1.2 Read font files | `test_theme_fonts.py`: the four Source Sans Pro files through `read_font_faces`; a text file under a `.ttf` name; cancellation and an invalid time limit | Pass: weights 400 and 600, styles normal and italic, one face per file; the text file reports none. The reading was tried on the files before its test was written. |
| 2.1 Declare and validate | `test_theme_fonts.py`: "Reject a file of another family", a file that is no font, a declared file that was not captured, five invalid declarations (bundled name, file outside `include-paths`, `.woff2`, empty list, a text instead of a list) | Pass. |
| 2.2, 3.4 Texts | `test_diagnostic_text.py`, `FontTextTests` (3 tests) | Failed first (no texts), then pass. |
| 3.1 Availability | "Name a family that is not shipped"; "Replace a family in a derived Theme" | Pass; the notice lists `DejaVu Sans, DejaVu Sans Mono, Source Sans Pro`. Before 4.1 it listed only the two DejaVu families, which was the expected failure. |
| 3.2 Presentation | `theme-fonts.spec.mjs` (6 tests): loaded font files read from `performance` resource entries after `document.fonts.ready` | 6 of 6 pass. |
| 3.3 Document | "Use a Theme's family in the Document", "The Document ignores a family installed on the machine" | Pass: `#set text(font:("Source Sans Pro","DejaVu Sans",))`, two files under `resources/theme-fonts/0/`, `SourceSansPro-Regular`, `SourceSansPro-Semibold` and `DejaVuSans` embedded. |
| 3.5 Architecture | `npm run test:architecture` | No new violations; `app.authoring.styling` imports no compiler module. |
| 4.1 Suite Default | Native: "Print a handout in the font of the Slides", "Keep both defaults", "Set a heading font for Slides", "Name a heading font that is not shipped"; browser: the same four on the Presentation side | Pass. |
| 4.2 Catalog and receipt | As in `declare-theme-tokens`, task 4.3 | One receipt for the state of both changes: `app/qualifications/theme-fonts-d802c89e58330931.json`. |
| 5.1 Catalog query | `test_cli_catalog.py`: "Look up the fonts of a Template" in JSON and text | Failed first, then pass. |
| 6.1, 6.2 Documentation | `user-doc/themes.md`, `user-doc/command-line.md`, Suite Default `README.md`, `MODULAR_TEMPLATES.md`, `todo.md` A16; `test_the_font_example_of_the_user_guide_declares_its_family` | The page's font example, added to the first example as the page says, resolves to the declaration of `Campus Sans`. |
| 7.1 Full checks | See "Full checks" of `declare-theme-tokens` | The same runs cover both changes. |
