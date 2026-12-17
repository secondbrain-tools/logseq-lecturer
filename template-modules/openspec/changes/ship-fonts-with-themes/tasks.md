# Tasks: ship-fonts-with-themes

Apply follows `design.md` and starts after `declare-theme-tokens` is applied (`proposal.md`, "Sequencing"). Write each test first and see it fail. Record results in `verification.md`.

## 1. Foundation: read font files

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`; record the state of the present Template, composition, document and catalog tests.
- [x] 1.2 Add `font_faces` to `app/compiler.py`, the worker request and `read_font_faces` with its cache. Tests in `tests/native/test_theme_fonts.py`: the four Source Sans Pro files report one face each with family, weight and style; a file that is no font reports none; the time limit applies.
- [x] 1.3 Establish and note in `verification.md`: how the binding searches a font directory, where the captured files of a composition are on disk, and how a test reads the family that a compiled PDF uses.

## 2. Plan output: declare and validate font families

- [x] 2.1 Read `fonts` from manifests; validate the shape of a declaration in `TemplateCompositionResolver`; bind the declared files to the captured resources in `NativeProcessor._payload` and check each file's face. Tests for the scenario "Reject a file of another family" and for a missing file, an unsupported file, a bundled family's name and an invalid declaration.
- [x] 2.2 Add readable texts for `FONT_DECLARATION_INVALID`, `FONT_FILE_MISSING`, `FONT_FILE_UNSUPPORTED` and `FONT_FAMILY_MISMATCH`, with tests.

## 3. Plan output: use an available family in both outputs

- [x] 3.1 Add `available_families` and `font_stack`; pass the available families to `theme_values`; settle where `SettingsResolver.theme` gets them (`design.md`, "Composition location"). Tests for the scenarios "Name a family that is not shipped" and "Replace a family in a derived Theme".
- [x] 3.2 Write the `@font-face` rules and the font stack in `PresentationRenderer`; remove the special case for the two bundled families. Browser tests in `tests/e2e/production-specs/theme-fonts.spec.mjs` with the fixture script `scripts/theme_fonts_fixture.py` for the Presentation side of "Use a Theme's family in both outputs", "Present on a machine without the font" and "Show a character that the family lacks".
- [x] 3.3 Write the font of body text in `DocumentRenderer`; add the font files to the Document's workspace and pass their directories to the compile. Tests for the Document side of the same scenarios, with a real compile.
- [x] 3.4 Give the notices `HTML_THEME_FONT_FALLBACK` and `DOCUMENT_THEME_FONT_FALLBACK` a text that names the requested family and lists the available ones, with tests.
- [x] 3.5 Run `npm run test:architecture`; `app.authoring` stays free of the compiler.

## 4. Suite Default

- [x] 4.1 Add the token type `font`; declare `Source Sans Pro` and `font-heading` in the manifest; use the heading font role in `theme.css`, `native-adapter.css` and `headings_lists.css`. Tests for the four scenarios of "Offer Source Sans Pro and a heading font in Suite Default"; the present tests of the Template and of the document renderer pass with unchanged expectations.
- [x] 4.2 Update the digests in `builtin-public-inventory.json`, derive `app/builtin_artifacts/`, and seal a new Suite Default receipt; `scripts/builtin_inventory.py` and `test_neutral_theme.py` pass.

## 5. Query the composition catalog

- [x] 5.1 Report font families in `describe` and in `catalog show`; test in `tests/native/test_cli_catalog.py` for the scenario "Look up the fonts of a Template", in text and JSON.

## 6. Documentation

- [x] 6.1 Update `user-doc/themes.md` and `user-doc/command-line.md` as the design's "User documentation plan" maps, with the licence warning at the manifest key; use the page's manifest example as the Theme of one native test; read the Themes page as a whole and record a split, a renamed title or a justified exception.
- [x] 6.2 Update `template-modules/templates/suite-default/README.md` and `apps/lecturer-app/MODULAR_TEMPLATES.md`; note in `todo.md`, entry A16, the two wishes this change covers.

## 7. Checks

- [x] 7.1 Run `npm test`, the production browser suite, `npm run demo:check`, `npm run check`, `npm run test:architecture`, `npm run migration:check`, the documentation checks and `npx --no-install openspec validate --all --strict`; compare the protected snapshot; record the conclusion in `verification.md` and prepare `integration.json` with pending states.

## Integration handoff - not executed by Apply

Separately authorized, after Apply and after `declare-theme-tokens` is integrated:
- Merge the two added requirements into `openspec/specs/neutral-default-theme/spec.md`.
- Replace "Query the composition catalog" in `openspec/specs/command-line-automation/spec.md`; compare the delta with the text that `declare-theme-tokens` merged before writing.
- Extend the implementation map by the sentence mapped in `design.md`, "Publication and reconciliation mapping".
- Run `closure.py` after these writes and before the archive move.

No model, glossary or ADR companion is pending. The lecturer tries one Theme with a font family of its own, outside the repository, before the change is closed (`design.md`, "Verification strategy").
