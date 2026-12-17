# Tasks: declare-theme-tokens

Apply follows `design.md`. The lecturer accepted `architectural-decisions/ADR-suite-018.md` on 2026-12-14. Apply starts after the work of `refresh-suite-default-slides` is committed (`proposal.md`, "Sequencing"). Write each test first and see it fail. Record results in `verification.md`.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`; record the state of the present Template, composition and catalog tests.
- [x] 1.2 Establish where the readable texts of the composition failures `THEME_INCOMPATIBLE` and `ARTIFACT_UNKNOWN` come from and which test file owns them; note the result in `verification.md`.

## 2. Plan output: declare and resolve Theme tokens

- [x] 2.1 Read `theme-tokens` and `tokens` from manifests; add `TokenDeclaration`, `token_declarations` and `token_value`; resolve tokens along the Theme chain in `TemplateCompositionResolver`. Tests in `tests/native/test_theme_tokens.py` for the scenarios "Inherit a token and replace it in a derived Theme", "Report a misspelled token", "Reject a value of the wrong type", "Export the other output of a shared Theme" and for an invalid declaration.
- [x] 2.2 Add readable texts for `THEME_TOKEN_UNKNOWN`, `THEME_TOKEN_INVALID` and `TEMPLATE_TOKEN_DECLARATION_INVALID` at the place found in 1.2, with tests.
- [x] 2.3 Run `npm run test:architecture`; resolve a new edge in the design, not by an exception.

## 3. Plan output: Design profile values and delivery to both outputs

- [x] 3.1 Pass the composition's tokens to `SettingsResolver` in `app/logseq/target_snapshot.py`; apply **Theme extensions** in `theme_values`. Tests for the scenarios "Replace a token for one Design profile" and "Keep other extension data".
- [x] 3.2 Write the custom properties and the member `tokens` of `theme.json` in `PresentationRenderer`; write the member `tokens` of `pub-theme` in `DocumentRenderer`. Tests for the delivery to the Presentation and for the scenario "Use a token in a Document Theme module", with a real compile.

## 4. Suite Default

- [x] 4.1 Add the fixture script `scripts/theme_tokens_fixture.py` and the browser test file `tests/e2e/production-specs/theme-tokens.spec.mjs` with the five scenarios of "Offer Slide text size, Slide inset and a second accent as Theme tokens of Suite Default"; see them fail.
- [x] 4.2 Set `accent-secondary` to `#b5541c` in the manifest of the Theme `default`; declare the three tokens in the Template's manifest and read them in `theme.css`, `layout.css`, `native-adapter.css` and `headings_lists.css`; add the native test that compares the manifest defaults with the stylesheet fallbacks. The five browser tests pass, and the present browser tests of the Template pass with unchanged expectations, except where they expect the accent colour on one of the three marks with the Theme `default`.
- [x] 4.3 Update the digests in `builtin-public-inventory.json`, derive `app/builtin_artifacts/`, and seal a new Suite Default receipt; `scripts/builtin_inventory.py` and `test_neutral_theme.py` pass.

## 5. Query the composition catalog

- [x] 5.1 Report tokens in `describe` and in `catalog show`; tests in `tests/native/test_cli_catalog.py` for the scenarios "Look up what a Theme can set" and "Look up what a Theme sets", in text and JSON.

## 6. Documentation

- [x] 6.1 Update `user-doc/themes.md` and `user-doc/command-line.md` as the design's "User documentation plan" maps; use the Themes page's manifest example as the Theme of one native test; read the Themes page as a whole and record a split or a justified exception.
- [x] 6.2 Update `template-modules/templates/suite-default/README.md` and `apps/lecturer-app/MODULAR_TEMPLATES.md`; note in `todo.md`, entry A16, which wishes this change covers.

## 7. Checks

- [x] 7.1 Run `npm test`, the production browser suite, `npm run demo:check`, `npm run check`, `npm run test:architecture`, `npm run migration:check`, the documentation checks and `npx --no-install openspec validate --all --strict`; compare the protected snapshot; record the conclusion in `verification.md` and prepare `integration.json` with pending states.

## Integration handoff - not executed by Apply

Separately authorized, after Apply:
- Merge the two added requirements into `openspec/specs/neutral-default-theme/spec.md` and the modified requirement into `openspec/specs/command-line-automation/spec.md`. Re-read both baselines first: `refresh-suite-default-slides` adds requirements to the first file.
- Publish the model section and the glossary row (`domain-model-changes.md`, "Publication mapping").
- Publish `ADR-suite-018` with its status Accepted, its handbook page and its index entries (`architectural-decisions.md`, "Records and publication mapping"); check the number for a collision.
- Extend the implementation map by the sentence mapped in `design.md`, "Publication and reconciliation mapping".
- Run `closure.py` after these writes and before the archive move.

The lecturer looks at a generated Presentation with the bundled Theme before the change is closed, because its three marks change colour.
