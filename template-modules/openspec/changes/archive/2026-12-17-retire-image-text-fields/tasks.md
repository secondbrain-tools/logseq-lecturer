# Tasks: retire-image-text-fields

Apply follows `design.md`. It starts after the work of `refresh-suite-default-slides` is committed. Write each test first and see it fail. Record results in `verification.md`.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`; record the state of the present contents, background, contract, demo and ribbon tests.
- [x] 1.2 Establish and note in `verification.md`: whether a Block background under a Contents block renders today, and whether the plugin has the notice for stored retired values.

## 2. Plan output and Publish generation

- [x] 2.1 Retire the two Contents fields and revise the Slide background's help in the plugin's schema; raise the schema version; export the projection; add `image-reference-retirement-authoring-extension.json` and register it; `npm run contracts:check` passes.
- [x] 2.2 Report and drop a Slide background value that is not a colour (`RETIRED_VALUE`); remove the asset lookup of the Slide background. Tests in `tests/native/test_slide_background_color.py` for the five scenarios of "Read the Slide background field as a colour only".
- [x] 2.3 Remove the image of a placed Contents block from planning, rendering and styles, and the resolver's special case; admit a Block background under a Contents block. Native and browser tests for the four scenarios of "Retire the image inputs of a placed Contents block".
- [x] 2.4 Stop reading the two fields as addresses in the asset reader, with a test whose file and remote doubles fail when called.
- [x] 2.5 Add the warning texts that name the replacement, with tests in the present diagnostic text tests.
- [x] 2.6 Rewrite each present test that used a retired field to the block form or to the warning; run `npm run test:architecture`.

## 3. Demo graph

- [x] 3.1 Change the three contents Slides to an image block in a Columns layout and to a Block background; remove the two outdated exclusions; update the tracked demo outputs that `npm run demo:check` names; the command passes.

## 4. Edit publication: the plugin

- [x] 4.1 Offer the Slide background as the colour control "Background color" with the changed help; list a stored value that is not a colour in the notice for retired values; replace it only by an explicit choice. Unit tests and ribbon harness tests for the scenarios of the modified and the added requirement in `authoring-ribbons`.
- [x] 4.2 Add the shared list of example colour values and read it from one plugin test and one native test.

## 5. Documentation

- [x] 5.1 Update `user-doc/presentation-contents.md`, `user-doc/README.md` and, after review, `user-doc/demo.md` and the passage on `check`, as the design's "User documentation plan" maps; follow the steps for moving an image once.
- [x] 5.2 Update `contracts/README.md`.

## 6. Checks

- [x] 6.1 Run `npm test`, the production browser suite, the plugin's `npm test`, `npm run test:ribbon`, `npm run contracts:check`, `npm run demo:check`, `npm run check`, `npm run test:architecture`, `npm run migration:check`, the documentation checks and `npx --no-install openspec validate --all --strict`; compare the protected snapshot; record the conclusion in `verification.md` and prepare `integration.json` with pending states.

## Integration handoff - not executed by Apply

Separately authorized, after Apply:
- Merge the added requirements into `openspec/specs/presentation-contents/spec.md` and `openspec/specs/suite-foundation/spec.md`; replace and add the two requirements in `openspec/specs/authoring-ribbons/spec.md` after `refine-content-ribbons` is merged.
- Reconcile the last sentence of "Retire the chapter overview inputs" with the owner of `refine-content-ribbons`.
- Publish ADR-suite-019 with its handbook page and index entries, with its status Accepted (2026-12-14); check that the number is still free.
- Extend the implementation map by the sentence mapped in `design.md`, "Publication and reconciliation mapping".
- Run `closure.py` after these writes and before the archive move.

Before the change is closed, the lecturer runs `check` on the graphs in use and reads the list of warnings (`design.md`, "Verification strategy").
