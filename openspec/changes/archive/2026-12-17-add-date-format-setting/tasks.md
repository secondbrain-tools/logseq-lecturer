# Tasks: add-date-format-setting

Apply follows `design.md` and starts after the work of `refresh-suite-default-slides` is committed. It is applied before `fill-slide-footer-from-publication`. Write each test first and see it fail. Record results in `verification.md`.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`; record the date shown today on the Title Slide and in the PDF of a Suite Default fixture.

## 2. Rule and metadata

- [x] 2.1 Add the field to the plugin's schema with its help, raise the schema version, export the projection, add `date-format-authoring-extension.json` and register it; `npm run contracts:check` passes.
- [x] 2.2 Add `app/authoring/dates.py` with unit tests in `tests/native/test_date_format.py` for the six formats and both example dates.
- [x] 2.3 Format the date in `PublicationStyling.metadata`, add `dateIso` and `dateFormat`; tests for the resolution order, Custom text, None and the four scenarios of "Show the date of a Publication in its date format" in both outputs.
- [x] 2.4 Run `npm run test:architecture`.

## 3. Suite Default

- [x] 3.1 Set the default `date_format: numeric`, remove the macro `display_date` and print `presentation.metadata.date`; tests for the two scenarios of "Show the date in numeric form in Suite Default".
- [x] 3.2 Update the digests in `builtin-public-inventory.json`, derive `app/builtin_artifacts/`, and seal a new Suite Default receipt; `scripts/builtin_inventory.py` and `test_neutral_theme.py` pass.

## 4. Edit publication: the ribbon

- [x] 4.1 Place Date format in the Date group of the Publication tab and in the Design tab of a Design profile, with the examples, the default state and the help. Unit tests and ribbon harness tests for the three scenarios of "Choose the date format", and the comparison of the month names with the app's.
- [x] 4.2 Run the plugin's Logseq end-to-end tests for Install schema and for storing the field; announce the duration before the run.

## 5. Documentation and Demo graph

- [x] 5.1 Update `user-doc/README.md`, `user-doc/defaults.md` and `user-doc/themes.md` as the design's "User documentation plan" maps.
- [x] 5.2 Update `contracts/README.md`, `apps/lecturer-app/MODULAR_TEMPLATES.md` and `template-modules/templates/suite-default/README.md`.
- [x] 5.3 Use a format in the Demo graph or exclude the formats with a reason; `npm run demo:check` passes.

## 6. Checks

- [x] 6.1 Run `npm test`, the production browser suite, the plugin's `npm test`, `npm run test:ribbon`, `npm run contracts:check`, `npm run demo:check`, `npm run check`, `npm run test:architecture`, `./scripts/book.sh build` and `docs-check.py`; compare the protected snapshot with `evidence/protected-snapshot-after.sha256`.

## Integration handoff - not executed by Apply

Separately authorized, after Apply:
- Merge the added requirements into `openspec/specs/suite-foundation/spec.md`, `openspec/specs/neutral-default-theme/spec.md` and `openspec/specs/authoring-ribbons/spec.md`.
- Read the tab assignment of `refine-content-ribbons` against "Choose the date format" and reconcile its wording with that change's owner.
- Extend the implementation map by the sentence mapped in `design.md`, "Publication and reconciliation mapping".
- Run `closure.py` after these writes and before the archive move.
