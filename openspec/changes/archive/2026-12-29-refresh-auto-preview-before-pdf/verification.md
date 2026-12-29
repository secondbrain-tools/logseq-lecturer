# Verification of ordered Auto Generate

## Current conclusion

The desktop watcher published edited slides before PDF compilation finished in Direct Output and Generation History. Chromium displayed the edit while the compiler was held and the previous PDF remained readable. After the real Typst compile, the PDF bytes changed without another iframe navigation. The same Reveal instance, slide and fragment remained selected across Document completion. The previous Document remains available on compilation failure.

The ordered implementation showed edits earlier than combined publication. Reusing verified resources reduced the additional work in Direct Output. The final default sample still took longer to complete both outputs than the original combined baseline. The [exploratory timing targets](../../../system-architecture/quality-requirements.md#preview-responsiveness) were retired on 2026-12-20. These browser tests use a fixture graph. The [warm Direct Output checks](evidence/warm-direct/verification.md) report the separate installed comparison.

## Integration review on 2026-12-29

The maintainer accepted this behavior for the combined branch. The [ordering requirement](../../../specs/suite-foundation/spec.md#requirement-publish-the-presentation-before-the-document-in-auto-generate) and three scenarios are now in suite foundation. The [decision](../../../specs/suite-foundation/architecture/ADR-suite-023.md) uses ADR-suite-023 to avoid the concurrent outline arrangement proposal. The [implementation map](../../../specs/suite-foundation/architecture/implementation-map.md#ordered-automatic-publication) traces the callback, continued job and combined repair. The earlier acceleration change and this change share the completed-output and Preview delivery rules.

Reviewed the callback from the desktop worker through the application boundary and the checks under the Lecture lock. The Presentation job remains the predecessor even when it produces no new revision. A fresh Document ends the run. A damaged previous Document can require a combined repair. The existing lifecycle contract applies per request. Its event, failure and freshness clauses cover both modes, including a carried Presentation without navigation. No change was required to job or manifest schemas, API, watcher settings, shared terms or translations. The author procedure already explains how to check the previous handout, diagnose a failure and keep earlier versions.

- From `apps/lecturer-app`, `../../node_modules/.bin/playwright test --config tests/e2e/production.config.mjs preview-status.spec.mjs` passed all seven production browser cases. Both ordering cases held the compiler until the edited slide was visible and verified the previous PDF. After compilation they checked the new PDF, retained deck, slide and fragment without another frame navigation. The host rows were fixtures.
- From the same directory, `.venv/bin/python -m pytest -q -p no:cacheprovider tests/native/test_automatic_publication.py tests/native/test_generation_publisher.py tests/native/test_ui_pipeline.py` passed 68 tests with isolated temporary output. These tests cover notification order, cancellation, supersession, first generation, recovery and retention.
- The full `npm test` run on the same product and test sources passed 673 plugin tests, 73 demo tests, 1,518 app tests with 147 subtests, and 109 project tests. [Suite CI for the integration baseline](https://github.com/secondbrain-tools/logseq-lecturer/actions/runs/52598405895) also passed. This integration changes only OpenSpec and architecture files.
- Fresh `npm run check` and `npm run test:architecture` runs passed the producer projections, frozen contracts, dependency checks and negative controls. The latter ran 109 tests. Strict OpenSpec validation passed all 32 items before archival. The schema ownership and decision checks passed. There is no separate migration script in this checkout.
- `./scripts/book.sh build` and both source and rendered `docs-check.py` runs passed with the existing Mermaid version warning. Inspection covered the rendered decision, index, runtime, glossary, model, implementation map and author procedure. Local links, anchors and the referenced symbols in nine application modules were checked separately. The implementation and timing evidence below remains dated. This review did not repeat the installed Logseq benchmarks or authorize a release.

## Desktop progress replay on 2026-12-21

On top of `35637ea`, the Tk regression test failed before the fix with four artifact actions for two progress messages. It now checks that both lines appear in order with zero actions and that completion checks both targets. From `apps/lecturer-app`, `.venv/bin/python -m pytest -q -rs tests/native/test_publish_page.py tests/native/test_tray_window.py tests/native/test_automatic_publication.py tests/native/test_watcher.py -k 'automatic or auto_generate or watcher or tray_window'` passed 61 tests with an isolated temporary base.

One local replay per version used a withdrawn Tk window with a single connected selection and an isolated copy of a 59 MiB Direct Output build. After the start event, dispatching 60 progress events with a Tk update after each took 8.87 seconds with 120 artifact actions before the fix and 0.016 seconds with zero actions afterward. This measures callback work only. It does not establish live edit latency or how much of that work overlapped generation.

The production dependency graphs passed. The checkout failed dependency review because of the existing untracked fonts/.uuid file. In an isolated tracked-source copy with the code and test edits, `npm run test:architecture` passed all graphs and 106 tests.

## Comparison on 2026-12-19

The baseline was a clean worktree at `ba5f174` with the timing harness added first. Linux x86-64, CPython 3.13.18 and local Playwright Chromium ran the same three successive fixture edits after the initial automatic publication in each mode. The production PageMonitor, default debounce, AutoGenerator, desktop UiCalls, filesystem, loopback Preview service and Typst used synthetic native rows including a visible fragment. Time starts when the fixture row changes. Browser time ends after the edited slide is present and two animation frames elapse. PDF time ends at worker completion, including final artifact refresh. The test verifies actual changed PDF bytes. The browser and worker clocks use the same host clock.

| Mode and measurement | Combined baseline median (ms) | Ordered median (ms) |
| --- | ---: | ---: |
| Direct Output, edited slide | 6615 | 5470 |
| Direct Output, PDF run complete | 6589 | 11015 |
| Generation History, edited slide | 9141 | 6207 |
| Generation History, PDF run complete | 8937 | 11829 |

All six edits per revision completed. Concurrent test activity and varying load make these small samples unsuitable for a performance guarantee. A first iteration repeated acquisition and planning for the Document. Its Direct Output median completion was 11632 ms. The candidate reuses the accepted builds with a new job reservation. History can retain two Generations for an edit to both outputs. A new compilation is skipped for an already fresh, verified Document.

From `apps/lecturer-app`, run the measured case with the app virtual environment and local Playwright installation. Without the environment setting, the two tests run only the controlled compiler pause. For the baseline use the same timing loop on `ba5f174` without the pause assertions, which require ordered publication.

```sh
LECTURER_MEASURE_AUTO_PREVIEW=1 ../../node_modules/.bin/playwright test --config tests/e2e/production.config.mjs preview-status.spec.mjs -g 'Auto Generate'
```

## Direct Output follow-up on 2026-12-19

A fresh comparison started from the ordered implementation above. Each row gives medians for three edits with the same fixture and compiler. The measured byte count sums the file sizes presented to Python’s `hashlib.file_digest` during each edit. It excludes other read paths and does not measure physical disk I/O. Refresh time sums both artifact index refreshes per edit. The compiler pause is a separate correctness check and contributes no timing sample.

| Implementation | Poll / debounce (ms) | Hashed (MB) | Index refresh (ms) | Edited slide (ms) | PDF run complete (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ordered baseline | 200 / 100 | 78.32 | 1727 | 5615 | 11396 |
| Shared verification and earlier notification | 200 / 100 | 60.66 | 1629 | 5024 | 9754 |
| Shared verification and earlier notification | 500 / 250 | 60.66 | 1334 | 3942 | 7793 |
| Also stage retained files from verified cache objects | 200 / 100 | 7.77 | 609 | 5079 | 7356 |
| Same final implementation | 500 / 250 | 7.77 | 550 | 3489 | 6806 |

With the current defaults, the final implementation reduced measured hashing by about 90%. The three final slide times were 5079, 3405 and 5572 ms. The PDF run took 9265, 7209 and 7356 ms. Sharing verification and sending the notification first were tested together. The small difference in slide medians between the two optimized variants at default settings does not establish a separate effect from cache staging. The reduction in work is clearer than its effect on browser timing. Both the three-second slide target and the seven-second completion target remain open at default settings.

For the watcher experiment, prefix the measurement command above with `LECTURER_TEST_WATCHER_500_250=1` and select `-g 'Auto Generate.*direct'`. The final slide times were 1857, 3489 and 4569 ms, with PDF completion in 5216, 6806 and 7103 ms. The larger intervals reduce poll frequency and can delay detecting the first edit. The observed timings varied across runs, and the fixture cannot establish how real Logseq traffic or rapid edit bursts would respond. Keep the existing 200 ms poll and 100 ms debounce defaults.

## Historical verification scope

- The native selection ran with `.venv/bin/python -m pytest -q` under `apps/lecturer-app` against `tests/native/test_automatic_publication.py`, `test_generation_publisher.py`, `test_watcher.py`, `test_ui_pipeline.py`, `test_cli_follow.py`, `test_performance.py`, `test_current_build.py` and `test_preview.py`. The initial combined run passed 108 cases. Two new fixture cases had a single-valued Outputs definition. Both passed after setting the fixture to the contracted many-valued field. Tests cover a failed compiler, retry after a no-op, a newer manual reservation, lost session, cancellation, recovery of a missing PDF and single enabled targets.
- `UV_NO_SYNC=1 npm run check` passed including the producer projections, frozen runtime contracts and 24 shared vectors. `npm run test:architecture` passed the production graphs and negative controls with 103 orchestration tests. Strict OpenSpec validation passed. This checkout no longer defines a migration check script. The focused run did not include the full product suite or installed-host qualification.
- `./scripts/book.sh build`, source-only and full `docs-check.py` passed for both configured books with the local tool cache. The existing Mermaid preprocessor reported a version warning. The rendered Runtime and Preview sections include the revised guidance. The source snapshot matched all protected files. Only the mapped descriptive Runtime page changed within the handbook.
- The existing artifact lifecycle contract applies per publication. No job serialization, manifest or pointer schema changed. Review the event wording together with the active Preview change during integration. The proposed decision uses ADR-suite-021 because the maintained ADR-suite-011 already covers authoring field revisions.
- All six new native tests passed together on rerun. All seven Chromium tests in `preview-status.spec.mjs` passed with the production configuration, including both compiler pause cases.
- The follow-up passed 116 native tests in the selection above plus `test_artifact_store.py`, and 31 additional tests in `test_output_lifecycle.py`, `test_explicit_build.py` and `test_materialization.py`. Coverage includes store changes, notification order, a missing cache object, unchanged installed file versions, regular installed files and restored timestamps after tampering. Pytest reported multiprocessing deprecations and temporary directory cleanup warnings. Project checks and architecture checks passed again, including 103 orchestration tests.
- All seven Chromium Preview tests passed again. A late browser request raced fixture cleanup in the History case. After closing Chromium before removing the fixture output, both automatic publication tests passed again with no server traceback.
