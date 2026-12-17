# Tasks: fill-slide-footer-from-publication

Apply follows `design.md` and starts after the work of `refresh-suite-default-slides` is committed and after `add-date-format-setting` is applied. Write each test first and see it fail. Record results in `verification.md`.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`; record the state of the present Template, renderer, contract and ribbon tests.
- [x] 1.2 Add the fixture script `scripts/slide_footer_fixture.py` and a browser test that compares, for every Slide, the renderer's number with the position and count of the running deck, for decks with a Title Slide, generated contents Slides and hidden Slides. Fix a difference in the renderer's count before continuing.
- [x] 1.3 Establish and note in `verification.md`: whether Logseq stores and shows a text property with `{title}` unchanged (plugin end-to-end run; announce its duration), and where the Lecturer defaults of the settings resolver are defined.

## 2. Plan output: footer texts and the app's footer

- [x] 2.1 Add the three fields to the plugin's schema with their help, raise the schema version, export the projection, add `slide-footer-authoring-extension.json` and register it; `npm run contracts:check` passes.
- [x] 2.2 Add `app/authoring/footer.py` with unit tests for placeholders, `{none}` and unknown names.
- [x] 2.3 Add the Lecturer defaults; render the three texts per Slide in `PresentationRenderer` as markup, values and attributes; report `FOOTER_PLACEHOLDER_UNKNOWN` once per field with a readable text. Tests in `tests/native/test_slide_footer.py` for the eight scenarios of "Fill the footer of a Slide from the Publication" and for a snapshot without the fields.
- [x] 2.4 Run `npm run test:architecture`.

## 3. Suite Default

- [x] 3.1 Set the three defaults; rebuild the deck footer, its script and its styles as `design.md` maps. Browser tests in `tests/e2e/production-specs/slide-footer.spec.mjs` for the four scenarios of "Show three footer texts in Suite Default"; adapt present tests only where they address the removed slide number element.
- [x] 3.2 Update the digests in `builtin-public-inventory.json`, derive `app/builtin_artifacts/`, and seal a new Suite Default receipt; `scripts/builtin_inventory.py` and `test_neutral_theme.py` pass.

## 4. Edit publication: the ribbon

- [x] 4.1 Place Left, Center and Right in the group Footer of the Design tab for Publication and Design profile, with the Presentation mark, the default state and the help. Unit tests and ribbon harness tests for the four scenarios of "Edit the footer texts of the Slides".
- [x] 4.2 Run the plugin's Logseq end-to-end tests for Install schema and for saving and reading a footer text; announce the duration before the run.

## 5. Documentation

- [x] 5.1 Update `user-doc/README.md`, `user-doc/themes.md` and, if the review finds a need, `user-doc/defaults.md` as the design's "User documentation plan" maps; use the guide's example as the fixture of one native test; follow the adoption steps once with a copy of the previous Suite Default.
- [x] 5.2 Update `contracts/README.md`, `apps/lecturer-app/MODULAR_TEMPLATES.md` and `template-modules/templates/suite-default/README.md`; note in `todo.md`, entry A16, the wish this change covers.

## 6. Checks

- [x] 6.1 Run `npm test`, the production browser suite, the plugin's `npm test`, `npm run test:ribbon`, `npm run contracts:check`, `npm run demo:check`, `npm run check`, `npm run test:architecture`, `npm run migration:check`, the documentation checks and `npx --no-install openspec validate --all --strict`; compare the protected snapshot; record the conclusion in `verification.md` and prepare `integration.json` with pending states.

## Integration handoff - not executed by Apply

Separately authorized, after Apply:
- Merge the two added requirements into `openspec/specs/neutral-default-theme/spec.md` and the added requirement into `openspec/specs/authoring-ribbons/spec.md`.
- Read "Scale the footer with the Slide" and the tab assignment of `refine-content-ribbons` against these requirements and reconcile their wording with the owners of those changes.
- Extend the implementation map by the sentence mapped in `design.md`, "Publication and reconciliation mapping".
- Run `closure.py` after these writes and before the archive move.

No model, glossary or ADR companion is pending.
