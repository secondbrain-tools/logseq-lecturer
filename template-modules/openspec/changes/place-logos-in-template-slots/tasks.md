# Tasks: place-logos-in-template-slots

Apply follows `design.md` and starts after `declare-theme-tokens` and `add-inverse-slide-variant` are applied. Write each test first and see it fail. Record results in `verification.md`.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`; record the state of the present Template, Theme resource, snapshot, contract and plugin tests.
- [x] 1.2 Establish and note in `verification.md`: how the asset reader finds the image of a row and whether it accepts rows outside the Publication's outline; whether a Design profile can be a block inside another page; whether the end-to-end harness can create a profile page with an image block.

## 2. Plan output: image tokens

- [x] 2.1 Accept the token type `image` in declarations and Theme values; keep the supplying Theme; reject a default and a value in Theme extensions. Tests in `tests/native/test_logos.py`.
- [x] 2.2 Bind image tokens to captured files in `NativeProcessor._payload` with the three failures and their readable texts. Tests for the three scenarios of "Fill a Template's image tokens from files of the Theme".
- [x] 2.3 Add `logo_for` with unit tests; use it for the Title Slide logo and for the Document's title block, with the Theme's logo resource as fallback. The present tests of Theme resources pass unchanged.

## 3. Suite Default

- [x] 3.1 Add the fixture script `scripts/logos_fixture.py`; declare the five tokens; print the corner logo in the shell; place and size it; reserve the title row. Browser tests in `tests/e2e/production-specs/logos.spec.mjs` for the six scenarios of "Show a title logo and a corner logo in Suite Default"; one of its tests compares the content area with and without a logo.
- [x] 3.2 Update the digests in `builtin-public-inventory.json` and derive `app/builtin_artifacts/`; `scripts/builtin_inventory.py` and `test_neutral_theme.py` pass.

## 4. Capture snapshot and Plan output: Logo blocks

- [x] 4.1 Add the block type and the two fields to the plugin's schema, raise the schema version, export the projection, add `logo-authoring-extension.json` and register it; `npm run contracts:check` passes.
- [x] 4.2 Read the Logo blocks under the referenced Design profile in `SnapshotAcquirer`, with their images as assets and dependencies. Tests: other children are ignored; the digest changes with a Logo block and with its image; limits and budget apply.
- [x] 4.3 Add `logo_blocks` with the rule of one image, and the notice for a Logo block outside a Design profile. Tests for the scenarios "Put two images into one Logo block", "Keep notes on the profile page" and "Leave a Logo block inside a Slide".
- [x] 4.4 Pass the profile's logos to `logo_for` in both renderers. Native and browser tests for the remaining scenarios of "Take a logo from the Design profile", including the PDF's title block and a Template without logo tokens.
- [x] 4.5 Run a test of the Demo harness against a real Logseq (`demo/tools/tests/build.spec.mjs`) for a copy of the Demo graph source with a Logo block on the profile page, including regeneration after the image is replaced; announce the duration before the run.
- [x] 4.6 Run `npm run test:architecture`.

## 5. Edit publication: the plugin

- [x] 5.1 Offer the type Logo under a Design profile only; add the tab Logo with "Use for" and "Slides", their default state and help. Unit tests and ribbon harness tests for the four scenarios of "Mark an image of a Design profile as a logo".
- [x] 5.2 Run the plugin's Logseq end-to-end tests for Install schema, for choosing the type on a pasted image and for storing both fields; announce the duration before the run.

## 6. Documentation

- [x] 6.1 Update `user-doc/defaults.md` and `user-doc/themes.md` as the design's "User documentation plan" maps; follow the author's steps once in a real graph; use the Theme example as the Theme of one native test.
- [x] 6.2 Update `contracts/README.md`, `apps/lecturer-app/MODULAR_TEMPLATES.md` and `template-modules/templates/suite-default/README.md`; note in `todo.md`, entry A16, the wish this change covers.

## 7. Checks

- [x] 7.1 Run `npm test`, the production browser suite, the plugin's `npm test`, `npm run test:ribbon`, `npm run contracts:check`, `npm run demo:check`, `npm run check`, `npm run test:architecture`, `npm run migration:check`, the documentation checks and `npx --no-install openspec validate --all --strict`; compare the protected snapshot; record the conclusion in `verification.md` and prepare `integration.json` with pending states.

## Integration handoff - not executed by Apply

Separately authorized, after Apply and after `declare-theme-tokens` and `add-inverse-slide-variant` are integrated:
- Merge the three added requirements into `openspec/specs/neutral-default-theme/spec.md` and the added requirement into `openspec/specs/authoring-ribbons/spec.md`.
- Extend the implementation map by the two sentences mapped in `design.md`, "Publication and reconciliation mapping".
- Run `closure.py` after these writes and before the archive move.

No model, glossary or ADR companion is pending. The lecturer tries the university's marks in a Theme and in a Design profile before the change is closed (`design.md`, "Verification strategy").
