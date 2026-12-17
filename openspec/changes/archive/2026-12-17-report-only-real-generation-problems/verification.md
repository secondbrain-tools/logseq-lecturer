# Verification: report-only-real-generation-problems

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `generation-notices` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `docs/migration/destination-changes.json`
- `openspec/catalog.json`

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply finished on 2026-12-13 on branch `fix-demo-graph-findings`, on top of `94c9b8a` (branch `add-demo-graph`).

- **Delivered:** tasks 1.1 to 6.1. Every scenario of the three requirements is proved by an automated test; the Demo graph's three Publications pass `check --strict` and `generate` without any tolerance.
- **Changed in Apply:** a new Suite Default receipt is sealed; planning had assumed none was needed, but the receipt hashes the changed modules (finding 3). `plan_features` announced a linearized frame for every Document with a page setting (finding 1). It is fixed, and the requirement names the condition. `DOCUMENT_NATIVE_OUTLINE_PRESERVED` was taken out of the adaptations, because the value that raises it is no longer offered by the authoring contract and its meaning could not be stated from the code (finding 2).
- **Limits:**
  - `check` does not render, so a warning of the renderer still appears in `generate` only. After this change no designed adaptation is among them.
  - The adaptations are classified by code. A new renderer code is a warning until it is added to `DOCUMENT_ADAPTATIONS` with a text.
  - The demonstration App scenario is proved through `NativeProcessor.plan` with the selection for the Presentation; the Publication's shared selection is proved at the resolver.
- **Protected paths:** unchanged, 56 of 56 entries match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Planning evidence

| Question | Check | Result |
| --- | --- | --- |
| Where do the four "internal problem" warnings come from? | `app/template_architecture/resolver.py`, `applies`; `app/native_processor.py`, `plan` and `_export` | Every inapplicable artifact became `COMPOSITION_NOTICE`, whose family text is "internal problem". |
| Which level of the selection names the output? | `TemplateCompositionResolver.resolve`, provenance levels | `request` is the selection for one output (`local-target`); the Publication is `local-shared`. |
| What does the model say a warning is? | `openspec/specs/suite-foundation/domain-model.md`, "Diagnostic" | "the output was produced with a fallback"; info is "informative only". |
| Which renderer codes describe designed output? | Emission sites in `typst_renderer.py`, `typst_tables.py`; `capability-materialization-contract.json` | 14 codes listed in the requirement; layout and frame linearization, invalid values and font fallback are fallbacks. |
| Who reads the affected codes? | `grep` over the repository without archives and receipts | `demo/tools/generate.mjs` and its test; `tests/e2e/production-specs/document.spec.mjs` expects `DOCUMENT_ROWS_NATURAL_FLOW` without a severity. |

## Apply results

| Task | Check | Result |
| --- | --- | --- |
| 1.1 Snapshot | `sha256sum` of `openspec/specs/**`, `openspec/system-architecture/**`, `openspec/catalog.json` before the first edit | 56 entries. |
| Tests first | The new tests against the unchanged sources (`git stash` of `apps/lecturer-app/app/`) | `test_generation_notices.py` failed to import the new helpers; the planner test and both composition tests failed; the frame test failed with `('view.general', {'paginationDescendants': True})` for a page break outside a frame. |
| 2.1 Composition | `tests/native/test_composition.py`, `test_an_inapplicable_artifact_is_reported_only_when_requested_for_the_output` (four silent selections, two requested) | Pass. |
| 2.2 Composition Diagnostic | `tests/native/test_generation_notices.py`: two tests through `NativeProcessor.plan` with the real catalog and the demonstration App; one for another notice form | Pass: no Diagnostic for the default composition and for the App selected for the Presentation; one warning `ARTIFACT_TARGET_INAPPLICABLE` with the parameter `artifact` and its own text when the App is selected for the Document. |
| 3.1 Adaptations | `test_the_pdf_form_of_a_presentation_feature_is_information`, `test_every_adaptation_has_a_description_of_its_own` | Pass: 14 codes are info with an explicit text; `DOCUMENT_LAYOUT_LINEARIZED`, `DOCUMENT_COLUMN_BREAK_SINGLE_COLUMN` and `DOCUMENT_PAGINATION_SURFACE_LINEARIZED` stay warnings. |
| 3.2 Frame capability | `test_a_page_break_outside_a_frame_does_not_announce_a_linearized_frame` | Pass. |
| 3.3 Receipt | `scripts/migration/proof_templates.py --template suite-default`; `scripts/migration/vendor_qualifications.py --name generation-notices --report …/templates.json`; `tests/native/test_neutral_theme.py` | 12 of 12 cases passed on input fingerprint `fb51446e04f99de6…`; sealed as `app/qualifications/generation-notices-19a0ad7c6aa448ef.json`; 15 tests pass. Before the new receipt two of them failed with `unsupported` on the changed file hashes. |
| 4.1 Title Slide | `tests/native/test_planner.py`, `test_a_title_slide_missing_from_the_only_output_is_reported`; `test_the_omitted_title_slide_is_described`; catalog coverage test | Pass: one warning for the Document-only Publication; none with both outputs, without children or with a Visibility value. |
| 5.1 Demo graph | `node --test demo/tools/tests/generate.test.mjs`; `npm run demo:generate` | 6 of 6 tests pass. The first run failed on the cheat sheet with `DOCUMENT_PAGINATION_SURFACE_LINEARIZED` (finding 1); after the fix both commands report no warning for the three Publications, and `generate` prints 50 adaptations (23 table views, 6 placements, 5 rows layouts, 5 shadows, 3 diagrams, 2 videos, 2 row tracks and one each of animation, border, code highlights and centered stack). |
| 5.1 Documentation | `user-doc/defaults.md`, `user-doc/demo.md`, `demo/README.md`, `todo.md` | Written and read as whole paragraphs. |
| 6.1 Test suites | `npm test` (before the new receipt) | Plugin and demo tools pass; app: 1101 passed, 4 failed. Two failures were the receipt (task 3.3). Two were `tests/native/test_list_grouping.py` (Tk GUI timing) while a Chromium test ran at the same time; the module passes 13 of 13 alone, with and without this change. |
| 6.1 Test suites, final | `npm test` after the new receipt, with changes `treat-linked-assets-as-media` and `keep-outline-controls-reliable` in the tree | Exit 0: plugin 585 of 585, demo tools 63 of 63, app 1109 passed, scripts 72 tests OK. A run of this change's state alone after the receipt covered `tests/native` (948 passed; `test_performance.py` failed once in the whole run and passes 29 of 29 alone). |
| 6.1 Repository checks | `npm run check`; `npm run migration:check`; `npm run test:architecture` | All exit 0. Migration: "3872 files verified, 374 reviewed changes"; the changed imported files `diagnostics.py`, `planner.py`, `native_processor.py`, `resolver.py`, `test_composition.py` and `test_planner.py` are declared in `docs/migration/destination-changes.json`. |
| 6.1 Documentation | `docs-check.py --source-only`; `./scripts/book.sh build`; `docs-check.py` | Sources verified; the books build; links and anchors of the built HTML verified. |
| 6.1 OpenSpec | `npx openspec validate --all --strict` | 35 passed, 0 failed. |
| 6.1 Linter | `ruff check` per changed file against `94c9b8a` | `resolver.py` 106 and 106 lines of findings, `native_processor.py` 230 and 224, `planner.py` 78 and 78 findings, `diagnostics.py` and `diagnostic_text.py` unchanged; the new test module has none. |
| 6.1 Protected snapshot | `sha256sum -c evidence/protected-snapshot-before.sha256`; `git status` on the protected paths | 56 of 56 identical; no change under the protected paths. |

## Findings during Apply

1. **Every Document with a page setting reported a linearized frame.** With the tolerance of the Demo graph removed, the cheat sheet reported `DOCUMENT_PAGINATION_SURFACE_LINEARIZED` without a location. `plan_features` set the capability context `paginationDescendants` from `pagination_control(node)`, which is true for an element with its own page setting and for every ancestor, including the Publication; the Suite Default receipt marks that context as reduced. The renderer prints a frame as plain flow only when a child or note carries a page setting. The context now follows the renderer.
2. **`DOCUMENT_NATIVE_OUTLINE_PRESERVED` stays a warning with the generic text.** It is raised for `publication.structure` "outline", which the authoring contract no longer offers (choices `flat` and `chapters`).
3. **The Suite Default receipt hashes the changed modules.** `test_neutral_theme.py` failed with `unsupported` for `view.general` until a new receipt was sealed.

## History

- 2026-12-13: Planned and applied on the same day, after the lecturer chose to fix `todo.md` A1, A4 and A11 together and decided the two product rules.
