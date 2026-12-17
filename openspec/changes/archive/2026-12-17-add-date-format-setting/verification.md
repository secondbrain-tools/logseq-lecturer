# Verification: add-date-format-setting

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `authoring-ribbons`, `neutral-default-theme`, `suite-foundation` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `apps/lecturer-app/MODULAR_TEMPLATES.md`
- `contracts/README.md`
- `openspec/specs/suite-foundation/architecture/implementation-map.md`
- `openspec/system-architecture/implementation-map.md`
- `user-doc/defaults.md`

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply ran on 2026-12-15 on branch `fix-demo-graph-findings`, on top of `d387de8`, after `declare-theme-tokens` and `ship-fonts-with-themes` and in the same uncommitted checkout.

- **Delivered:** tasks 1.1 to 6.1; "Full checks" names the failures that remain and the state that each run covers. Every scenario of the three added requirements is proved by an automated test:
  - native tests in `apps/lecturer-app/tests/native/test_date_format.py` (the six formats; the resolution order through the real `SettingsResolver`; both outputs generated through the real catalog, composition, materializer and `NativeProcessor._payload`, with the PDF compiled through the bounded worker and read with `pdftotext`);
  - plugin unit tests in `apps/lecturer-plugin/tests/date-format.test.js`;
  - the ribbon harness check in `apps/lecturer-plugin/tests/ribbon-controls-ui-smoke.mjs` against the compiled plugin;
  - the step "Date format Long (English) is stored natively beside Date Text, and Default removes it" in `apps/lecturer-plugin/tests/e2e/specs/ribbon-publication.spec.mjs`, in the pinned Logseq 2.0.2;
  - the browser test "Show the date in numeric form on the Title Slide and in the footer" in `apps/lecturer-app/tests/e2e/production-specs/suite-default-look.spec.mjs`.
- **State before the change (task 1.1):** Suite Default showed a fixed or generated date as `14.12.2026` on Slides through its macro `display_date`, and the PDF title block showed `2026-12-14`. The first run of "Open an existing Presentation and its PDF" failed with exactly that PDF text.
- **Changed in Apply:**
  - Task 2.3 names `PublicationStyling.metadata`; the method that builds the metadata is `ExportClock.metadata` in `app/authoring/styling.py`. The formatting is there.
  - An unknown stored format stops generation with `PUBLICATION_DATE_FORMAT_INVALID` on the field `date_format`. The contract admits only the six choices, so only a hand-edited graph reaches this check.
  - The ribbon lists six choices, so the control is a select, not a row of segments. Its option labels come from `ribbonChoiceLabel`, which writes today's date in each format.
  - `scripts/architecture-js.mjs` lists `apps/lecturer-plugin/src/date-format.js` as a core module: the module has no import and no host access. A negative control shows that the core rule still rejects an outward import from it.
  - `tests/design-authoring.test.js` pinned the schema version 19 that media sizing introduced. The pin now says "at least 19", because this change raises the version to 20.
  - `tests/native/test_presentation_templates.py`, "standard title metadata", built its plan without the Template's defaults and relied on the removed macro. It now passes the Template's `authoring_defaults`, as real generation and the neighbouring tests do.
  - The Demo graph's Design profile **Demo** sets `long-en`, and `demo/graph/exclusions.yaml` excludes the other five forms with a reason. The reason given for `theme_extensions` had become untrue with `declare-theme-tokens` and was corrected.
  - The Themes page explains that a Template copy made before this change keeps its macro, and how to switch the copy to `metadata.date`.
- **Limits:**
  - "Keep a custom date text in both outputs" and "Use a Template without a date default in both outputs" were written after the rule. The metadata tests of the same scenarios failed first.
  - The scenario "Use a Template without a date default" uses Suite Default with its default removed, because the repository bundles no other Template.
  - The browser test of the numeric form passes with and without this change, because the old macro produced the same text. It guards the form; the native tests prove the change.
- **Protected paths:** unchanged, 56 of 56 entries of `evidence/protected-snapshot-after.sha256` match `evidence/protected-snapshot-before.sha256` (taken from the same unchanged state as for `declare-theme-tokens`).
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Apply results

| Task | Check | Result |
| --- | --- | --- |
| 1.1 Snapshot | `sha256sum -c` of the 56 entries | Unchanged at the start. |
| 2.1 Field and contract | `npm run schema:export`; `date-format-authoring-extension.json` registered last in `app/contracts/manifest.json`; `npm run contracts:check` | The check first failed on the unregistered field, then passes: "Current producer projections match source and approved Lecturer app fields". |
| 2.2 Formats | `test_date_format.py`, the six formats for 14 December 2026 and 3 May 2026 | Failed first on the missing module, then pass. |
| 2.3 Metadata | `test_date_format.py`: "Print the same date on Slides and in the PDF", "Set the format for all lectures", the Template default after the profile, "Keep a custom date text", "Show no date whatever the format", "Use a Template without a date default"; each also through both outputs where the scenario names them | The metadata tests failed first (`KeyError: 'dateIso'`, ISO text instead of the format), then pass. 20 tests pass. |
| 2.4 Architecture | `npm run test:architecture` | First failed with `presentation-outward: ./date-format.js`; passes after the module was listed as core. |
| 3.1 Suite Default | "Open an existing Presentation and its PDF", "Choose another format with Suite Default", "Print the same long German date in both outputs"; `suite-default-look.spec.mjs` | The PDF case failed first, then pass; the look spec passes, 22 of 22. |
| 3.2 Catalog and receipt | Inventory digests, `vendor_artifacts.py`, `scripts/builtin_inventory.py`, `proof_templates.py` (12 cases passed), `vendor_qualifications.py` | Receipt `app/qualifications/date-format-0fbd57a876c41dd3.json`; `test_neutral_theme.py` and `test_capabilities.py` pass, 27 tests. |
| 4.1 Ribbon | `date-format.test.js` (6 tests, among them the month names compared with the app's); `ribbon-controls-ui-smoke.mjs` | Failed first on the missing module, then pass. The harness shows seven options, "Default" first and today's date in numeric form among them; picking stores `long-en`, Default removes it, and showing the control stores nothing. |
| 4.2 Logseq | `npm run test:e2e -- specs/ribbon-publication.spec.mjs` in Logseq 2.0.2 | The schema step installs `date_format`; the new step first failed only on its own expectation (a removed value reads as `null`), then passes in 45 s. |
| 5.1, 5.2 Documentation | `user-doc/README.md`, `user-doc/defaults.md`, `user-doc/themes.md`, `contracts/README.md`, `MODULAR_TEMPLATES.md`, Suite Default `README.md` | `docs-check.py --source-only` and the full check pass. |
| 5.3 Demo graph | `test_demo_graph_source.py`; `npm run demo:check` | The source tests passed, 11 of 11, before the footer fields of `fill-slide-footer-from-publication` were added. The Demo check passes, and the generated tour shows "12 December 2026" on its Title Slide and on the first page of its PDF. |
| 6.1 Full checks | See "Full checks" | |

## Full checks

The runs took place on 2026-12-15. Work on `fill-slide-footer-from-publication` began in the same checkout before all of them were finished; the table names the state that each run covers.

| Check | State covered | Result |
| --- | --- | --- |
| `npm test` | Date format; the Suite Default README was edited and its receipt resealed during the run | 1175 app tests and 140 subtests passed, 3 failed. Two failures were the receipt tests in `test_neutral_theme.py`; they pass after resealing. The third, `test_tray_window.py::test_an_automatic_update_with_an_error_shows_the_problems`, is unstable: three identical runs of that file gave 0, 1 and 6 failures. This change touches no module of the tray window. The run stopped at the app tests, so the script tests after them did not run; run on their own later, they passed. |
| Plugin `npm test` | Date format | 591 of 591 passed. |
| `npm run test:ribbon` | Date format | All eight harness tests completed. |
| Production browser suite | Date format; the plugin bundle was rebuilt with the footer fields during the run | 50 of 69 passed. The 19 failures have the causes recorded in `declare-theme-tokens`, "Full checks". |
| `npm run contracts:check`, `npm run check`, `npm run test:architecture` | Date format | Passed. |
| `./scripts/book.sh build`, `docs-check.py --source-only`, `docs-check.py` | Date format | Passed. |
| `npx --no-install openspec validate --all --strict` | Date format | 45 passed. |
| `npm run demo:check` | Bundled Suite Default of the date format; plugin, contract and renderer already with the footer fields | 7 of 7 passed in 35.3 minutes; earlier runs took 6 to 8 minutes. The first test, which installs the schema and builds the graph, took 29.1 minutes. It installed the whole schema into an empty test graph; a later run that reused the installed schema took 7.2 minutes. A first run was stopped and does not count, because the plugin bundle was rebuilt while it ran. |
