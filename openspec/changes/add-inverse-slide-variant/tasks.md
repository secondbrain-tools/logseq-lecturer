# Tasks: add-inverse-slide-variant

Apply follows `design.md` and starts after `declare-theme-tokens` is applied and the work of `refresh-suite-default-slides` is committed. Write each test first and see it fail. Record results in `verification.md`.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`; record the state of the present Template, renderer, contract and ribbon tests.
- [x] 1.2 Add the fixture script `scripts/slide_variant_fixture.py` and, in `tests/e2e/production-specs/slide-variant.spec.mjs`, the helpers that measure the contrast of an element against its background and the lightness of a displayed formula image. Try the formula filter with a black and a coloured formula and note the chosen form in `verification.md`.

## 2. Plan output: variant and mark

- [x] 2.1 Add the field to the plugin's schema with its help, raise the schema version, export the projection, add `slide-variant-authoring-extension.json` and register it; `npm run contracts:check` passes.
- [x] 2.2 Read `slide-variants` from a Template manifest, with tests for a valid list, a missing key and an invalid entry.
- [x] 2.3 Add `is_dark` and `variant_colors` with unit tests in `tests/native/test_slide_variant.py`.
- [x] 2.4 Write the variant and the scheme on each Slide element and into the shell context; report `SLIDE_VARIANT_UNSUPPORTED` with a readable text and the Slide's source. Tests for the three scenarios of "Render a Slide in a variant that the Template supports" and for a snapshot without the field.
- [x] 2.5 Run `npm run test:architecture`.

## 3. Suite Default

- [x] 3.1 Declare the variants and the three tokens; move the derived roles into the shared rule; add the inverse scope for the Slide and the frame; carry the current Slide's variant and scheme to the frame in `layout.js`. Browser tests for the scenarios "Make one Slide stand out", "Present the inverse Slide", "Give a branded Theme its own inverse colours", "Use a Theme that sets nothing", "Put light text on a photo" and "Show a callout and a table".
- [x] 3.2 Keep the code block's standard colours and show formulas light on a dark Slide. Browser tests for "Show a formula", "Show a formula in a dark deck" and "Show code".
- [x] 3.3 Run the present Template tests; they pass with unchanged expectations.
- [x] 3.4 Update the digests in `builtin-public-inventory.json` and derive `app/builtin_artifacts/`; `scripts/builtin_inventory.py` and `test_neutral_theme.py` pass.

## 4. Edit publication: the ribbon

- [x] 4.1 Place the control Variant in the Design tab of a Slide beside the background, Slide variant in the Design tab of Publication and Design profile, and the Chapter-start variant (label Variant) among the Chapter-start settings of Chapter, Publication and Design profile, each with the Presentation mark, the default state and the help. Unit tests and ribbon harness tests for the six scenarios of "Choose the variant of Slides".
- [x] 4.2 Run the plugin's Logseq end-to-end tests for Install schema and for storing and reading the variant; announce the duration before the run.

## 5. Documentation

- [x] 5.1 Update `user-doc/README.md` and `user-doc/themes.md` as the design's "User documentation plan" maps; use the guide's photo example and Theme example as fixtures of the browser test.
- [x] 5.2 Update `contracts/README.md`, `apps/lecturer-app/MODULAR_TEMPLATES.md` and `template-modules/templates/suite-default/README.md`; note in `todo.md`, entry A16, the wish this change covers.

## 6. Checks

- [x] 6.1 Run `npm test`, the production browser suite, the plugin's `npm test`, `npm run test:ribbon`, `npm run contracts:check`, `npm run demo:check`, `npm run check`, `npm run test:architecture`, `npm run migration:check`, the documentation checks and `npx --no-install openspec validate --all --strict`; compare the protected snapshot; record the conclusion in `verification.md` and prepare `integration.json` with pending states.

## Integration handoff - not executed by Apply

Separately authorized, after Apply and after `declare-theme-tokens` is integrated:
- Merge the two added requirements into `openspec/specs/neutral-default-theme/spec.md` and the added requirement into `openspec/specs/authoring-ribbons/spec.md`; read the latter with the tab assignment of `refine-content-ribbons`.
- Extend the implementation map by the sentence mapped in `design.md`, "Publication and reconciliation mapping".
- Run `closure.py` after these writes and before the archive move.

No model, glossary or ADR companion is pending. The lecturer tries one branded Theme with edge decoration on an inverse Slide before the change is closed (`design.md`, "Verification strategy").
