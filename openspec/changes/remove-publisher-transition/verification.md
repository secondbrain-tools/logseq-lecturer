# Verification: remove-publisher-transition

## Current conclusion

Apply ran on 2026-12-08 on base `50d98d0`. The changes are uncommitted on the local branch `remove-publisher-transition`. The plugin no longer contains Migrate from Publisher. The app no longer contains the snapshot diagnostic, settings adoption, the owner-file and lease-root fallbacks, or the runtime and template aliases. The package `app.transition` and the folder `src/transition/` no longer exist.

The acceptance check passes: `python3 scripts/rename/check_names.py` reports 0 findings. The check has no transition allowance any more. The suite check, the architecture checks and the plugin and app test suites pass, as do the migration check, the books and the slide reference gate. The protected paths are unchanged.

Two items are open:

1. **The live input receipts are not requalified.** `generated-50c4b24c266b86c7.json` and `behavior-d0999ee24eda2ed8.json` record implementation hashes of files this change edits, so they no longer match. No local test checks these hashes, but release qualification does. Requalifying them needs the live run of `production-specs/input-qualification.spec.mjs` with draw.io 32.6.1. That tool is not installed in this environment. Task 2.2 stays open until that run is done.
2. **The live Setup check is not done.** Setup in a live Logseq 2.0.2 graph that contains Publisher definitions has not been checked; the design matrix lists it.

## Checked basis (2026-12-08)

Unless stated otherwise, every command ran in the working tree of the branch.

- **Inventory (task 1.1):** before Apply, `check_names.py --no-transition` reported 876 findings in 43 files. The snapshot of the protected paths (53 files under `openspec/specs/`, `openspec/system-architecture/` and `openspec/catalog.json`) is in `evidence/protected-snapshot-before.sha256`. After Apply, a fresh snapshot matches it byte for byte.
- **Plugin (task 2.1):**
  - Deleted: `src/transition/` (4 modules), the 5 unit tests `tests/transition-publisher-*.test.js`, the 3 live specs `tests/e2e/specs/transition-publisher-*.spec.mjs` and the fixture `tests/fixtures/publisher-identity-0.9.json`.
  - Removed: the notice and the Maintenance section from `index.html`, and the 6 call sites in `src/main.js`.
  - Removed from `src/api.js`: the whole transition block and `foreignEntity`. After the transition modules were deleted, no module or test called these methods. The shared helpers they used (`taggedNodes`, `choicesForProperties`, `nodesWithProperties`, `addBlockTag`, `pullMany`) have other callers and stay.
  - No CSS rule was used only by the removed markup.
  - New test `tests/setup-maintenance.test.js`: Maintenance lists only `rename-prefix`, `visibility-migration` and `uninstall-panel`; Setup has one notice; the gateway has no namespace reads or removals. Negative control: on the `index.html` of `50d98d0`, the same extraction finds the panels `publisher-migration` and `publisher-removal` and 2 notices.
  - `npm run build` rebuilt `dist/` (71 modules). `npm run check` checked 142 files. `npm test` in the plugin passed 541 tests before the new test was added. `npm run test:ribbon` passed (14 Setup browser checks).
- **App (task 2.2):**
  - `snapshot.py` raises `PUBLICATION_TAG_REQUIRED` for every node without the Lecturer publication type. `PUBLISHER_GRAPH_NOT_MIGRATED` was removed from `diagnostic_text.py`.
  - `gui.py` and `cli.py` no longer call settings adoption.
  - `read_owner` reads only `.lecturer-owner.json`. `adopt_owner` was removed: without the fallback, an owned folder always already has the Lecturer record, so `require_owned` and `claim_directory` return the path directly.
  - Retention uses only `.lecturer-preview` and `.lecturer-sessions`. Neither the runtime nor the template shell carries an alias any more.
  - Deleted: the `app/transition/` package, `publisher-aliases.js`, `tests/native/test_publisher_transition.py`, the alias production spec, the `test:transition` script and its CI step.
  - Replacement tests:
    - `ForeignPublicationTagTests` in `test_snapshot.py`, for full and header capture.
    - The new `test_output_ownership.py`: a record under any other file name owns nothing; `require_owned` reports `OUTPUT_LOCATION_CONFLICT`; a new allocation uses `lecture_2`; the folder contents stay unchanged.
    - `test_only_the_lecturer_base_template_name_is_known` in `test_presentation_templates.py`: `publisher/base.html` fails with `PRESENTATION_TEMPLATE_ERROR`, and the staged runtime scripts are exactly `reveal.js`, `native-session.js`, `content-fit.js` and `native-runtime.js`. On `50d98d0` this test fails, because the alias is still accepted.
  - The test data uses a neutral foreign namespace (`other-plugin`) and a neutral record name (`.other-owner.json`) instead of the Publisher names, because the name check now reports those names in tests too. The code no longer reads any foreign tag or foreign owner file, so the outcome is the same for the Publisher names.
  - Runtime inputs: the first full run reported 2 failures in `test_neutral_theme.py` (`CAPABILITY_IMPLEMENTATION_HASH_MISMATCH` through the suite-default receipt, because `runtime.py` and `template_shell.py` changed). Requalification followed design Apply refinement 11 of `rename-to-logseq-lecturer`:
    - `.venv/bin/python scripts/migration/proof_templates.py --template suite-default --evidence-dir docs/migration/evidence/RPT-01/template-qualification/suite-default` passed 12 of 12 cases on input fingerprint `fb51446e04f99de6…`.
    - `vendor_qualifications.py --name runtime-cleanup --report …/templates.json` sealed it as `app/qualifications/runtime-cleanup-49ff76e7923813b0.json`, placed first.
    - Historical receipts and evidence were not rewritten. The live input receipts are open; see the current conclusion.
  - `contracts/drafts/artifact-lifecycle-contract.json` only lost the parenthesis about the Publisher owner file. `npm run check`, including the contract checks, passes. The historical M1-04 evidence keeps its recorded hash and was not regenerated.
- **Name and architecture checks (task 2.3):**
  - `check_names.py` lost `TRANSITION_FILES`, `TRANSITION_LINES` and `--no-transition`. It reports 0 findings in 0 files.
  - `test_check_names.py` now proves the negative control. A Publisher identity in `src/transition/…`, `PUBLISHER_GRAPH_NOT_MIGRATED` in `snapshot.py`, and `lp.Block` on a line containing "transitions" are reported. The module has no transition patterns.
  - `scripts/architecture.py` lost `TRANSITION_IMPORTERS`, the transition rule, `app.transition` in `IDENT_OWNERS` and `logseq_publisher_` in `IDENT_LITERAL`. The test of transition call sites was removed.
  - Negative control: an injected `from app.transition import publisher_graph` adds no allowed edge, and `import app.transition.publisher_graph` fails with `ModuleNotFoundError`.
  - `scripts/architecture-js.mjs` lost the plugin transition rule and its controls. It reports 73 JS modules, and the remaining negative controls run.
  - `lecturer_display.py` lost its transition exclusions. `identity-map.mjs` was deleted. `lecturer_rename.py` is unchanged as a history tool; its path exclusions for the deleted transition folders no longer match any file.
  - `npm run test:architecture` passed: both checks and 34 script tests.
- **Documentation (task 3.1):**
  - Deleted `user-doc/migrate-from-publisher.md` and its SUMMARY entry. Removed the sentence in "Install and connect" of `user-doc/README.md`; no other passage in the user guide names Publisher.
  - Removed the alias sentence from `apps/lecturer-app/README.md`.
  - Changed line 115 of `apps/lecturer-plugin/docs/LIVE-HOST-CHECKLIST.md` to `ll.Block`.
  - `./scripts/book.sh build` passed. `docs-check.py --source-only` and the full `docs-check.py` passed.
  - The protected glossary still links to the domain-model anchor `#migrate-from-publisher`; that reconciliation belongs to integration.
- **Evidence (task 3.2):**
  - `docs/migration/destination-changes.json` has refreshed hashes for 20 changed import targets, including `app/qualifications/manifest.json` after sealing; no imported file was removed. `npm run migration:check` verified 3,872 files, 380 reviewed changes and 2 renamed prefixes.
  - `scripts/check-slide-reference-impact.py --base HEAD --head d0ad911` assessed 5 affected paths and passed. `d0ad911` is a dangling commit of the working tree, made with a temporary index; the branch has no commit. The 5 entries in `impact.md` match the changed covered paths.
  - `npx --no-install openspec validate --all --strict` passed 18 items.
- **Full suite:** the first `npm test` run gave plugin 541/0, app 616 passed and 2 failed (the receipt failures above), and scripts OK. It included the GUI tests, which already covered the changed `gui.py`. After requalification, `npm test` gave plugin 544/0, app 611 passed and 7 skipped, and scripts 34 OK. The 7 skips are Tk tests without a display in that run.

## Remaining limitations

- The live input receipts and the live Setup check are open (see the current conclusion).
- The Logseq e2e specs and the AppImage were not run. Release qualification is not part of Apply.
- The protected specs, the domain model, the glossary, the implementation map and the catalog are unchanged until separately authorized integration. `integration.json` is prepared with pending states.
