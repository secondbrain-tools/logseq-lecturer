# Verification for faster generation and preview

## Current conclusion

All 80 Apply tasks are complete. The [generation measurements](evidence/generation/verification.md) cover tasks 7.1–7.5. The desktop now explains an unchanged block save without scheduling a generation. On 2026-12-25, median unchanged generation with an SVG requiring Chromium fell from 1.44 s to 0.83 s in 20 paired fixture runs. The small fixture without external media showed no clear improvement. The first automatic Presentation can now appear before the first Document conversion. The full Chrome test binary still timed out printing the synthetic SVG. The headless shell completed the same export. Task 7.4 preserved the prior video and diagram cache across changes to tool checks. The [compatibility checks](evidence/generation/verification.md#media-cache-compatibility-on-2026-12-25) also confirmed SVG printing with installed Google Chrome.

The original 75 tasks in sections 1–6 concluded on 2026-12-25. The [final run after restart](evidence/desktop-notices/verification.md#final-auto-generate-observation-on-2026-12-25) used one desktop session. The Presentation committed after each of two overlapping edits. The first Document job was cancelled and the replacement completed with both edits replayed. The initial unchanged export took 14.04 seconds. This observation establishes no latency guarantee. That run predates the generation measurements above.

On 2026-12-29 the user accepted the delivered improvements at the measured performance level. Further large Lecture optimization is deferred. This closes the acceleration work without setting a new latency target or accepting the separate changes for ordered Auto Generate, editor overhead or distribution. The assessments dated 2026-12-20 below describe the scope at that time.

Task 6.60 passed the [desktop ownership checks](evidence/desktop-notices/verification.md#concurrent-desktop-watchers-on-2026-12-25). Two desktop sessions had competed for one Publication. The updated desktop prevents an overlapping watcher before it starts and releases its locks when the worker exits. Previously started versions remain outside this coordination.

Task 6.59 passed the [single indent and Preview recovery checks](evidence/desktop-notices/verification.md#single-indent-and-preview-recovery-on-2026-12-25). An isolated SDK move placed a paragraph on the destination Slide in Chromium and updated the PDF. The fixture checks cover timeout recovery. The reported host timeout remains unexplained.

Task 6.58 passed the [editor and reconnect checks](evidence/desktop-notices/verification.md#editor-responsiveness-on-2026-12-25). Child insertion with all three features enabled took less time in the updated samples. A repeat with controls alone still took 1,447 ms. The host comparison did not reproduce a sustained UI freeze or establish why the reported connection failed.

Task 6.57 passed the [grouped insertion check](evidence/desktop-notices/verification.md#grouped-insertion-on-2026-12-25). One complete observation supplied both projections of a new Slide and four moved paragraphs. Separate operations that arrive after a completed scan can still require another update.

Task 6.56 passed the [paired observation checks](evidence/desktop-notices/verification.md#paired-observations-on-2026-12-25) on the isolated Linux host. The median visible edit time was 1,019 ms across ten SDK writes. The regular scan and plugin delivery both supplied usable observations. These samples do not predict performance on the author's graph. The original measurements below remain dated evidence.

The user revised the goal on 2026-12-20 to retain the improvements and report measured limits. The original targets were exploratory. Task 4.2 is complete under that decision. The one-second edit target was missed, and the 250 ms Preview target was missed in the handler exercise. The measurements do not establish that either target is impossible. No latency guarantee or follow-up task was adopted. Earlier entries below preserve the goals and assessments at the time of each experiment.

## Integration review on 2026-12-29

The [six requirements](../../../specs/suite-foundation/spec.md#requirement-follow-preview) and their 21 scenarios are present once in suite foundation. The selected Lecture retains its identity across title changes. Follow preview covers the completed Current build in Direct Output and the current Generation in Generation History. Only retained Generations support pins. The existing first Preview rule, eligibility for automatic generation and Slide reference numbering still apply. The related changes now refer to the maintained requirements and decision. The separate ordering proposal still owns the two-phase update.

[ADR-suite-008](../../../specs/suite-foundation/architecture/ADR-suite-008.md) records the resource addressing decision alongside ADR-suite-010. The lifecycle draft distinguishes compatible in-place text updates from full frame navigation. It describes wakeups, recovery and pinned views. The [implementation map](../../../specs/suite-foundation/architecture/implementation-map.md#preview-delivery) traces the paths through the actual adapters. Review covered the monitor, session and publication bindings, first Preview, graph checks, recovery, verified files and resource lookup. The existing model and glossary already distinguish live and retained output. The Settings form and worker read the same watcher keys. Explicit values remain supported. The first Lecture, presentation and troubleshooting procedures agree with the desktop behavior. No public setting, schema or translated term changed.

- `npm run check` passed, including frozen runtime contracts and producer projections. `npm run test:architecture` passed the production dependency checks and 109 project tests. The schema ownership and decision checks passed.
- `node_modules/.bin/openspec validate --all --strict` passed with 33 items before archival. The notice about an already integrated delta is expected. The project close wrapper skips a second sync.
- `./scripts/book.sh build` and both source and rendered `docs-check.py` checks passed. The Mermaid preprocessor reported its existing mdBook version warning. Inspection of the rendered chapters confirmed the decision link, accepted status, model and glossary anchors, runtime sequence, quality figures and implementation map. Local Markdown links and the corresponding symbols in 17 application modules were checked separately.
- From `apps/lecturer-app`, `../../node_modules/.bin/playwright test --config tests/e2e/production.config.mjs preview-status.spec.mjs` passed all seven production browser cases. One run measured 493 ms direct and 452 ms with history from commit to a visible slide and verified resource. This interval excludes detection, capture and generation. It cannot establish an edit-to-display target.
- `npm test` passed 673 plugin tests, 73 demo tests, 1,518 app tests with 147 subtests, and 109 project tests. The app suite reported nine warnings. The run used `/usr/bin/pdftoppm` on the test path and an isolated pytest temporary directory. These tests complement the earlier installed Logseq observations. They provide no new measurements for a large Lecture.

## Historical measurements and reviews

### Findings for closeout on 2026-12-20

The app used for the consolidated timing comparison matched `fe46a76`. The verification fixes below postdate those measurements. It generates the first Presentation for each Lecture in a desktop session, follows commits at numbered slide positions and can apply compatible text edits in place. Structural changes fall back to navigation. Stable-file reuse retains integrity checks and repair. The media cache recovers from empty entries. Combined Auto Generate makes the Presentation available before PDF completion.

| Warm operation | Median budget | Observed median | Evidence and limits |
| --- | ---: | ---: | --- |
| Small HTML-only edit to Reveal readiness | 1,000 ms | 4,076.5 ms | All 60 comparable installed edits missed. P90 was 4,875 ms. |
| Desktop Preview to visible slide | 250 ms | Small 1,143 ms, heavy 945 ms | Both exceeded the budget in 20 handler runs per fixture with a substituted browser launcher. |
| Heavy unchanged Generate | 1.5 s | Direct 0.45 s, history 0.74 s | Three warm samples per mode are insufficient for qualification. |
| Heavy text-only Generate | 2.5 s | Direct 1.02 s, history 1.73 s | Three warm samples per mode are insufficient for qualification. |

The [earlier installed export and desktop measurements](../2026-12-04-optimize-preview-start-and-output-validation/verification.md) used a selected, unused 624 MiB model. No candidate heavy opening requested the model before paint. The [qualification plan](design.md) originally called for matched workloads, at least 20 warm samples per operation and five independent cold runs. The full matched matrix and installed desktop opening with the default browser were never established.

The eight installed datasets dated 2026-12-20 contain 250 edits. All passed a fresh check of phase arithmetic. The [60 comparable edits](#consolidated-edit-latency-review-on-2026-12-20) exclude experimental variants, larger decks and the two later probes. Worker start to Presentation commit alone took 2,968 ms at the median and at least 1,787 ms. The median time outside that interval was 1,157.5 ms. Meeting one second requires improvements across phases.

- Keep the graph checks consolidated. Median graph identity requests fell from 54 to 42 per combined edit. Visible latency fell by 16.6% in that comparison, with timing variation across runs.
- The reader cache and reduced renderer checks were removed after neither improved median visible latency. Reusing HTTP connections yielded 4,045.5 ms versus 4,042 ms on the installed transport. Unchanged slides accounted for 0.05% of edit time on two slides and 1.53% on 30 slides. Keep the existing transport and full renderer.
- SDK callbacks preceded acknowledgement on all 20 edits, but 12 detecting polls had already started. The median lead over watcher detection was 827 ms and detection to readiness still took 3,481.5 ms. Three of six export queries repeated earlier reads, accounting for 4.5% of latency at the median. Keep the watcher defaults and independent reads. The probes remain confined to the benchmark.

### Integration review on 2026-12-20

The three behavioral requirements preserve the existing first Preview rule, Direct Output completion, retained pins and automatic update relevance checks. The maintained Follow preview definition and glossary entry already cover the process. The proposed ADR-suite-008 covers resource selection alongside ADR-suite-010. The lifecycle event contract and implementation map need to distinguish an in-place update from navigation. The watcher defaults remain 200 ms and 100 ms with explicit overrides. No configuration key, public payload, translated term or frozen runtime contract changed. The ordered Auto Generate change remains separate.

### Checks on 2026-12-20

On `4dc74f7` with these local changes, `npm run check`, `npm run contracts:check`, `npm run test:architecture` (103 tests), `./scripts/book.sh build` and both source and rendered `docs-check.py` checks passed. The protected baseline matched its pre-integration snapshot. The delivery review checked `UiCalls.generate_for_preview`, `NativePreviewService.notify_commit` and the separate registrations for Direct Output and Generation History.

`UV_NO_SYNC=1 npm test` passed the 636 plugin and 72 demo tests. Pytest reported 1,377 passes, 145 passing subtests and two failures. Tk recorded 781 × 764 instead of the requested 1000 × 820. The bundled `pdftoppm` required unavailable GLIBC 2.38. The ten focused desktop tests passed on rerun. Both failed tests passed together with the system Poppler first on PATH. The final suite stage, `python3 -m unittest discover -s scripts/tests`, passed separately (103 tests). The full invocation did not pass in a single run.

### OpenSpec verification review on 2026-12-20

An independent `verify-change` review of `19cfb61` mapped all 29 tasks and three requirements. It identified six warnings, including two gaps across the 12 scenarios, and an obsolete claim about interaction budgets in the proposal. The proposal now reflects the measurement goal.

- Live Preview accepts the first History revision after two Direct Output commits. The shell still rejects older results in the same mode. The production Chromium test exercises the switch with an open tab.
- The History reader checks the resolved directory and manifest file version before reuse. Tests exercise corruption and removal after warming the cache. Eight concurrent HTTP reads share one cold manifest parse.
- History resource registrations are bounded across all digests, including repeated stylesheet changes for one client and Publication. A pin restores its binding after eviction. History entrypoints now use `no-store`, including range requests without the revision query. Stylesheets retain private caching.
- Watcher intervals now share the configured defaults. The Tk form test saves one invalid field alongside a valid override. The desktop Preview test exercises first generation, reopening and damaged output in both modes.
- The offline browser test verifies the changed stylesheet URL and computed style while the pin retains the previous style. It also checks stale status without a reload before withdrawal.

Four cache assertions failed before the fixes. After the fixes, the Lecturer app passed 16 tests in `test_preview.py` and the focused Tk form case combined, plus 77 tests across `test_watcher.py`, `test_performance.py`, `test_automatic_publication.py`, `test_ui_pipeline.py` and `test_cli_settings.py`. All seven `preview-status.spec.mjs` cases and the separate `tests/e2e/preview-browser.mjs` run passed in Chromium. `UV_NO_SYNC=1 npm run check`, `npm run test:architecture` (103 tests) and `npm run contracts:check` passed. This review used targeted regression runs. The earlier full suite and installed latency measurements were not repeated.

### Pull request checks on 2026-12-20

Both Suite CI runs on PR #2 stopped at the Slide reference impact check. The initial explanation used the plural “references”, which the checker did not recognize. The review also needed to cover the snapshot adapter and the foundation delta. The revised assessment covers all three paths relative to `71a4df3`. The separate dependency review checks the updated inventory against the same base.

## Repeated native queries on 2026-12-20

The [20 warm HTML-only edits and wheel digest](evidence/installed-query-overlap-2026-12-20.json) use the normal transport and default watcher intervals on `fe46a76`. Follow [Measure repeated native queries](../../../../apps/lecturer-plugin/tests/e2e/README.md#measure-repeated-native-queries). Each edit passed native readback, changed HTML, single commit, disabled Document, slide identity and Reveal readiness checks.

The detecting poll made five logical queries per edit. Of the two settings queries, one matched the poll. Of the four Presentation queries, two matched the settings read and one of those also matched the poll. All 60 repeated calls returned the same canonical data as the latest earlier stage for that query, graph and session epoch. The shared query was counted only once per later call.

Durations are milliseconds except for percentages. P90 uses nearest rank. Logical query time includes waits for concurrent callers and excludes the probe's own fingerprint calculation. Graph identity checks are separate. The watcher queries descendants by parent, while the Presentation reads a page outline. Exact query matching excludes common rows fetched through different queries.

| Measure | Median | P90 |
| --- | ---: | ---: |
| Queries in the detecting poll | 385.5 | 695.6 |
| Queries while reading publication settings | 139.7 | 160.8 |
| Settings queries matching the poll | 65.0 | 71.9 |
| Queries while preparing the Presentation | 250.5 | 292.6 |
| Presentation queries matching earlier reads | 124.1 | 152.1 |
| All later matching queries counted once | 193.4 | 218.8 |
| Matching queries as a percentage of edit latency | 4.5 | 5.9 |
| Worker graph identity transport | 877.1 | 999.4 |
| Acknowledgement to Reveal readiness | 4234.5 | 4938.0 |
| Edit latency minus matching queries | 4045.6 | 4769.6 |

Even subtracting all matching call time with other work fixed leaves a minimum of 2517.6 ms. Equality after the fact gives no guarantee that the next read will remain fresh. This estimate does not include any savings from changing session checks or restructuring acquisition. No production query was skipped.

A native fixture test ignored an unrelated edit, detected a row moving into and out of the selected Publication and rejected a graph switch. A separate probe control checked reordered object keys, changed array order, the latest prior result, changed epoch and changed graph. These controls are separate from the installed text edits. 42 focused native tests passed across watcher, repository, gateway and automatic publication. `node --check apps/lecturer-plugin/tests/e2e/measure-preview.mjs`, `UV_NO_SYNC=1 npm run check`, `npm run test:architecture`, strict OpenSpec validation, protected snapshot verification and `git diff --check` passed. The full product suite and rendered books were not rerun.

## SDK notification and verified publication investigation on 2026-12-20

The [20 warm edits and wheel digest](evidence/installed-edit-events-2026-12-20.json) use `fe46a76` with the installed transport, watcher defaults and the isolated two-slide HTML-only Publication. Follow [Compare SDK events with watcher detection](../../../../apps/lecturer-plugin/tests/e2e/README.md#compare-sdk-events-with-watcher-detection). The passive listener saw one callback mentioning the edited block on every measured edit. Native readback, single commit, fresh HTML, disabled Document, slide identity and Reveal readiness checks all passed. Durations are milliseconds. P90 uses nearest rank. Negative values precede acknowledgement in the driver. Timings overlap.

| First matching SDK event relative to acknowledgement | -23.0 | -7.0 |
| Detecting poll start relative to acknowledgement | -46.0 | 248.0 |
| Duration of detecting poll | 802.0 | 930.0 |
| First matching SDK event to watcher detection | 827.0 | 1039.0 |
| Acknowledgement to watcher detection | 818.5 | 1007.0 |
| Detection to worker start | 101.0 | 104.0 |
| Read publication settings | 304.2 | 349.5 |
| Prepare Presentation | 797.1 | 917.2 |
| Publish Presentation | 1680.5 | 1919.3 |
| Worker start to slide commit | 3097.5 | 3410.0 |
| Slide commit to Reveal readiness | 277.0 | 331.0 |
| Acknowledgement to Reveal readiness | 4231.0 | 4734.0 |
| Detection to Reveal readiness | 3481.5 | 3843.0 |

The callback preceded SDK acknowledgement on all 20 edits. The poll that detected the change had already started by the time of the callback on 12 edits. A wakeup cannot accelerate a check that has already started simply by shortening its sleep. The 827 ms median lead is an observation within the plugin frame relative to the watcher callback. It excludes any delivery cost between processes and does not predict the saving from a wakeup. Even the shortest detection-to-ready time was 3129 ms. These isolated edits do not demonstrate reliable delivery for bursts, graph changes, assets or templates.

**Current boundaries.** Authoring already listens to `DB.onChanged` in the plugin's `src/main.js`. Publishing independently polls through `PageMonitor.check_for_changes`. Its `DependencyProbe.capture_rows` compares a conservative set of rows and files. `AutoGenerator.on_pages_changed` records reasons, coalesces changes and cancels superseded work. The worker reads the Publication header, captures target-specific metadata and verifies the output before Preview follows the commit. The dependency digest cannot stand in for a validated target snapshot. An SDK notification alone cannot establish [a relevant change](../../../specs/suite-foundation/spec.md#requirement-start-automatic-updates-only-for-relevant-changes).

**Proposed next experiment.** Instrument the existing installed harness to compare the detecting poll, header read and Presentation capture. Count identical native queries that return identical data within the same graph session and time those reads separately. Retain only aggregate counts and durations. Include unrelated edits, moves and a graph switch as controls. If the overlap is small, stop there. Any later reuse design must demonstrate fresh results across intervening edits and preserve cancellation, session, asset, consistency and commit checks. No plugin-to-desktop protocol or production snapshot reuse is introduced here.

The installed event profile, phase arithmetic, `node --check apps/lecturer-plugin/tests/e2e/measure-preview.mjs`, `UV_NO_SYNC=1 npm run check`, `npm run test:architecture`, strict OpenSpec validation, protected snapshot verification and `git diff --check` passed. The full product suite and rendered books were not rerun.

## Consolidated edit latency review on 2026-12-20

The six earlier data files in this review contain 210 measured edits. The separate SDK notification and query profiles are excluded. The table selects 60 warm two-slide HTML-only edits with the same installed wheel, default watcher intervals, normal transport and full renderer. They comprise the [HTML-only run](evidence/installed-html-only-2026-12-20.json), the 20 `installed` rows from the [HTTP comparison](evidence/installed-http-reuse-2026-12-20.json) and the 20 two-slide rows from the [rendering profile](evidence/installed-slide-rendering-2026-12-20.json). The three runs used different instrumentation. Their individual medians were 4122, 4042 and 4058 ms. The pooled figures describe this local workload. They are not a replacement for the separate qualification runs.

| Interval in milliseconds | Median | Nearest-rank p90 |
| --- | ---: | ---: |
| SDK acknowledgement to Reveal readiness | 4076.5 | 4875 |
| Acknowledgement to watcher detection | 767.5 | 1046 |
| Detection to worker start | 101 | 103 |
| Worker start to slide commit | 2968 | 3337 |
| Slide commit to Reveal readiness | 270.5 | 548 |
| Time outside the worker start to slide commit interval | 1157.5 | 1642 |

All 60 edits exceeded one second. Even the shortest worker start to commit interval took 1787 ms. Subtracting that interval from each edit leaves a median of 1157.5 ms. Only 15 edits had at most one second outside that interval. This arithmetic holds other timings fixed and cannot predict the effect of a different architecture. Meeting the target on this host would require reducing or overlapping work on both sides of the worker boundary. A future design should measure detection and verified publication together while preserving the rule that Preview follows successful commits.

The consolidated harness checks phase arithmetic before saving each edit. All 210 saved rows passed a separate arithmetic check. An installed `--html-only --profile-slides --smoke` run passed after consolidation. The six native test modules for automatic publication, output lifecycle, generation publishing, watcher, HTTP transport and gateway passed 71 tests and 12 subtests on the restored app. The retained regression tests cover interrupted delivery binding, state changes with restored timestamps, store ownership, entrypoint isolation and damaged resources.

`UV_NO_SYNC=1 npm run check`, `npm run test:architecture` (103 tests), `npx --no-install openspec validate --all --strict`, the protected file comparison and `git diff --check` passed. The full product suite and rendered books were not rerun.

## Unchanged slide rendering on 2026-12-20

The [40 measured edits and wheel digest](evidence/installed-slide-rendering-2026-12-20.json) use the installed `fe46a76` wheel with the normal transport and neither later production experiment. Follow [Measure unchanged slide rendering](../../../../apps/lecturer-plugin/tests/e2e/README.md#measure-unchanged-slide-rendering) to repeat the two independent HTML-only runs. The isolated Logseq host used the default 200 ms poll and 100 ms debounce. Each run primed one edit before 20 measured edits. The larger Publication contains a short paragraph with emphasis on each of the 29 following slides.

All 40 edits passed native readback, commit, changed HTML, phase arithmetic and Reveal readiness checks. Every render kept the same ordered authored slide anchors as its predecessor. Only the first authored slide's fragment changed. The other fragments matched exactly before deck assembly. No fragment was reused. Durations are milliseconds except for percentages. P90 uses nearest rank. Renderer times nest inside Build Presentation and slide times nest inside the renderer.

| Measure | 2 slides median | 2 slides p90 | 30 slides median | 30 slides p90 |
| --- | ---: | ---: | ---: | ---: |
| SDK acknowledgement to Reveal readiness | 4058.00 | 5086.00 | 3946.50 | 4569.00 |
| Acknowledgement to watcher detection | 767.50 | 919.00 | 716.50 | 954.00 |
| Worker start to slide commit | 2971.50 | 3561.00 | 2854.00 | 3289.00 |
| Slide commit to Reveal readiness | 268.50 | 520.00 | 263.00 | 968.00 |
| Prepare Presentation | 709.49 | 960.57 | 1060.85 | 1254.20 |
| Build Presentation | 188.15 | 267.19 | 227.28 | 323.56 |
| Full Presentation renderer | 64.70 | 85.54 | 105.63 | 144.80 |
| Edited slide | 3.80 | 5.52 | 2.77 | 3.44 |
| All unchanged slides | 2.14 | 3.50 | 61.42 | 97.92 |
| Unchanged slides as a percentage of acknowledged edit latency | 0.05 | 0.08 | 1.53 | 2.28 |
| Acknowledged edit latency minus unchanged slide time | 4056.12 | 5083.04 | 3883.89 | 4514.37 |
| Publish Presentation | 1522.07 | 1836.89 | 1095.93 | 1219.59 |

The subtraction uses each edit's own unchanged slide time. It assumes zero lookup and invalidation cost and unchanged time elsewhere. Even under those assumptions every edit exceeded one second. Host timing varied between separate runs. Their total latency difference does not establish a deck-size effect. The results describe simple text slides only. They do not address expensive media, generated slides or the independent heavy resource workload in task 4.2.

Both installed workloads, `node --check apps/lecturer-plugin/tests/e2e/measure-preview.mjs`, `UV_NO_SYNC=1 npm run check`, `npm run test:architecture`, strict OpenSpec validation, protected snapshot verification and `git diff --check` passed. The full product suite and rendered books were not rerun.

## Installed HTTP connection comparison on 2026-12-20

The [60 measured edits and wheel digest](evidence/installed-http-reuse-2026-12-20.json) use the committed `fe46a76` wheel, excluding both later production experiments. Follow [Compare HTTP connection reuse](../../../../apps/lecturer-plugin/tests/e2e/README.md#compare-http-connection-reuse). The isolated two-slide HTML-only workload ran with the installed watcher defaults of 200 ms polling and 100 ms debounce. After priming, each of ten sequences used installed, fresh, reuse, reuse, fresh and installed in that order. Each condition contributed 20 edits. The worker transport varied while polling retained the installed client. This run measures successful HTTP requests on loopback. It does not evaluate TLS, idle connections between edits or changes to background polling.

Every edit passed native readback, the one-commit and changed-HTML checks, phase arithmetic and Reveal readiness on the intended slide. All missed one second. The fresh client opened 586 connections for 586 requests. The reuse client sent 590 requests over 20 connections, one per edit. Socket counts were instrumented only for the two test transports. Concurrent read sharing can change the number of worker requests. Durations are milliseconds. P90 uses nearest rank and the intervals overlap.

| Measure | Installed median | Installed p90 | Fresh median | Fresh p90 | Reuse median | Reuse p90 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Worker connections opened | — | — | 29.0 | 32.0 | 1.0 | 1.0 |
| Worker requests | 30.0 | 31.0 | 29.0 | 32.0 | 30.0 | 31.0 |
| Worker transport time | 1168.9 | 1308.0 | 1149.5 | 1298.3 | 1124.0 | 1244.9 |
| Mean transport time per request within each edit | 39.4 | 43.7 | 40.1 | 43.2 | 38.4 | 41.0 |
| Graph identity calls | 24.0 | 25.0 | 23.0 | 26.0 | 24.0 | 25.0 |
| Graph identity transport time | 776.4 | 858.9 | 781.7 | 880.4 | 753.7 | 857.0 |
| Acknowledgement to watcher detection | 714.0 | 1046.0 | 813.5 | 1010.0 | 746.0 | 932.0 |
| Worker start to slide commit | 2884.0 | 3185.0 | 2980.0 | 3404.0 | 2936.0 | 3177.0 |
| Publish Presentation | 1566.2 | 1847.0 | 1597.2 | 1898.8 | 1445.7 | 1767.5 |
| Slide commit to Reveal readiness | 281.5 | 336.0 | 287.0 | 405.0 | 272.5 | 333.0 |
| SDK acknowledgement to Reveal readiness | 4042.0 | 4502.0 | 4308.0 | 4919.0 | 4045.5 | 4448.0 |

With the same HTTP client, reuse reduced pooled median transport time by 25.5 ms. Comparing the mean of each condition's two observations within each six-edit sequence, reuse had lower transport time than fresh connections in five of ten sequences. It reached Reveal readiness sooner than the installed transport in six of ten. The fixed ordering and variable watcher and publication times limit causal interpretation of end-to-end differences.

The gateway and HTTP transport tests passed (15 tests and 12 subtests). `node --check apps/lecturer-plugin/tests/e2e/measure-preview.mjs`, `UV_NO_SYNC=1 npm run check`, `npm run test:architecture`, strict OpenSpec validation, protected snapshot verification and `git diff --check` passed. The full product suite and rendered books were not rerun.

## Installed HTML-only Auto Generate on 2026-12-20

The [20 warm samples and wheel digest](evidence/installed-html-only-2026-12-20.json) use `fe46a76` without either later experiment. Follow [Measure HTML-only Auto Generate](../../../../apps/lecturer-plugin/tests/e2e/README.md#measure-html-only-auto-generate) with `--html-only --profile-slides`. Logseq 2.0.2, Chromium 149.0.7827.55 and Python 3.13.18 ran on the local host with an isolated graph and one two-slide Publication. The installed watcher used its own 200 ms poll and 100 ms debounce defaults. The initial generation and one priming edit are excluded.

All 20 edits passed SDK readback and phase arithmetic. Each produced one commit, fresh changed HTML and a disabled Document. No Document preparation, compilation or PDF publication occurred. Chromium saw the marker on the original current slide with Reveal ready. The next edit waited for worker completion and two animation frames. There were no functional failures. Acknowledgement to readiness ranged from 2539 to 6796 ms. P90 uses nearest rank. Durations are milliseconds and nested measurements overlap.

| Measure | Median | P90 |
| --- | ---: | ---: |
| SDK acknowledgement to Reveal readiness | 4122.0 | 5064.0 |
| SDK acknowledgement to two-frame observation | 4152.5 | 5124.0 |
| SDK write to acknowledgement | 163.0 | 209.0 |
| Acknowledgement to watcher detection | 805.5 | 1034.0 |
| Detection to worker start | 101.0 | 103.0 |
| Worker start to slide commit | 2998.0 | 3348.0 |
| Slide commit to Reveal readiness | 281.5 | 1011.0 |
| Read publication settings | 298.5 | 336.9 |
| Prepare Presentation | 815.8 | 1026.4 |
| Build Presentation | 151.2 | 208.7 |
| Publish Presentation | 1498.2 | 1810.0 |
| Job checks while publishing | 464.5 | 554.1 |
| Validate staged candidate | 147.3 | 339.4 |
| Worker transport calls | 30.0 | 31.0 |
| Worker transport time | 1215.5 | 1390.0 |
| Graph identity calls | 24.0 | 25.0 |
| Graph identity transport time | 858.8 | 943.4 |
| SDK write to two-frame observation | 4357.5 | 5256.0 |
| SDK write to worker completion | 4381.0 | 5062.0 |

Even the shortest worker start to slide commit interval took 2072 ms. Faster polling or paint alone cannot meet the one-second target on this workload. Three edits also took over a second from commit to readiness, including edit 3 at 2616 ms, edit 9 at 1011 ms and edit 19 at 2001 ms. All samples are included. The installed run measures a real host with a synthetic Publication. It does not isolate a causal PDF cost across separate runs or qualify the captured fixture, heavy resources or cold opening.

The combined `--smoke` run verified the existing two-commit path with a changed PDF. `node --check apps/lecturer-plugin/tests/e2e/measure-preview.mjs`, `UV_NO_SYNC=1 npm run check`, `npm run test:architecture`, strict OpenSpec validation, protected snapshot verification and `git diff --check` passed. The full product suite and rendered books were not rerun.

## Presentation renderer checks on 2026-12-20

The [40 measured edits and wheel digests](evidence/installed-render-checks-2026-12-20.json) compare `fe46a76` with that revision plus only the `NativeProcessor._render` change. The offline candidate build used an export of the committed app with the modified processor. Every wheel member except `app/native_processor.py` and the generated `RECORD` matched byte for byte. Both builds used the original Direct Output reader and performed seven reader validations on every edit.

Follow [Profile slide publication](../../../../apps/lecturer-plugin/tests/e2e/README.md#profile-slide-publication) with both installed directories. Each ten-edit batch began with a fresh worker, browser context and priming edit at 200 ms polling and 100 ms debounce. The two-slide combined export passed native readback, visible marker and changed PDF checks on all 40 measured edits. Each marker appeared before PDF commit. All phase arithmetic matched. Durations are milliseconds. P90 uses nearest rank. Transport is included in job checks and the checks are included in publication.

| Measure | Baseline median | Baseline p90 | Candidate median | Candidate p90 |
| --- | ---: | ---: | ---: | ---: |
| Slide publication job checks | 6.0 | 6.0 | 5.0 | 5.0 |
| Time in those checks | 329.7 | 399.5 | 311.6 | 363.7 |
| Slide publication transport calls | 11.0 | 12.0 | 9.0 | 10.0 |
| Slide publication transport time | 284.6 | 317.4 | 262.5 | 325.1 |
| Slide publication | 1431.2 | 1667.7 | 1504.5 | 2693.1 |
| PDF publication including Typst | 2154.7 | 2486.4 | 2239.0 | 4300.7 |
| Graph identity requests for the whole export | 43.0 | 45.0 | 40.5 | 43.0 |
| Watcher detection | 661.5 | 963.0 | 744.5 | 903.0 |
| Worker start to slide commit | 3056.5 | 3258.0 | 3149.5 | 4933.0 |
| Slide commit to visible text | 294.5 | 341.0 | 323.0 | 386.0 |
| SDK write to visible text | 4194.0 | 4612.0 | 4249.0 | 6141.0 |
| SDK write to worker completion | 6660.5 | 7248.0 | 6923.0 | 10785.0 |

The baseline, candidate, candidate and baseline batches had respective medians of 4194, 4130, 4487 and 4162 ms to visible text. The corresponding job-check medians were 338.3, 268.6, 317.6 and 324.6 ms. Every baseline edit performed six slide publication checks and every candidate edit performed five. The second candidate batch also had slower PDF completion. Batch variation prevents attributing the end-to-end difference to the renderer change alone. The comparison does not qualify the HTML-only budget in task 4.2.

The new renderer test failed on the baseline wheel at the extra Presentation check, as expected. Using the installed candidate and a separate copy of the committed tests with the updated automatic publication tests, 61 focused native tests passed across automatic publication, generation publishing, output lifecycle, watcher and target snapshots. Cancellation and graph changes during delivery binding stopped publication before materialization and preserved the prior pointer. The Document renderer still checked the job before and after compilation.

`node --check apps/lecturer-plugin/tests/e2e/measure-preview.mjs`, `UV_NO_SYNC=1 npm run check`, `npm run test:architecture`, `npx --no-install openspec validate --all --strict`, the protected file comparison and `git diff --check` passed. The full product suite and rendered books were not rerun.

## Slide publication profile on 2026-12-20

The [ten warm samples and wheel digest](evidence/installed-slide-phases-2026-12-20.json) use the installed `fe46a76` wheel without reader reuse. Follow [Profile slide publication](../../../../apps/lecturer-plugin/tests/e2e/README.md#profile-slide-publication) for the single batch with polling at 200 ms and debounce at 100 ms. The two-slide combined workload passed SDK readback, visible marker and changed PDF checks on every edit. Visible text preceded PDF commit in all ten samples. The worker and browser phase arithmetic matched every row.

Durations are milliseconds and p90 uses nearest rank. The rows overlap. Job checks include session verification, and the final check runs inside installation. Worker transport counts exclude calls already in flight on another thread. This instrumented batch has no paired candidate. The difference from earlier independent batches does not establish a speedup.

| Measure | Median | P90 |
| --- | ---: | ---: |
| Slide publication | 1493.7 | 1719.1 |
| Job checks | 338.4 | 390.0 |
| Logseq transport calls during slide publication | 10.5 | 12.0 |
| Logseq transport time during slide publication | 274.7 | 348.3 |
| Verify prior Document | 62.8 | 128.7 |
| Stage retained Document files | 70.1 | 97.1 |
| Materialize Presentation files | 103.5 | 148.7 |
| Validate staged candidate | 235.7 | 343.6 |
| Prepare stable build | 165.5 | 261.5 |
| Install stable build | 129.3 | 182.7 |
| Write rollback journal | 31.6 | 35.2 |
| Write pending and completed state | 22.8 | 36.9 |
| Read Direct Output during slide publication | 44.8 | 56.4 |
| SDK write to visible text | 4273.5 | 4696.0 |
| SDK write to worker completion | 6706.5 | 7482.0 |

In `NativeProcessor._render`, the Presentation path checks the job before binding the delivery token and again before materialization. The Document path does compiler work between those checks. A future experiment could measure the two Presentation checks individually and determine whether one can use a local cancellation check while retaining session and job verification before materialization and commit. This profile does not establish the saving from removing a check. No production checks changed.

The installed workload, `node --check apps/lecturer-plugin/tests/e2e/measure-preview.mjs`, `UV_NO_SYNC=1 npm run check` and `npm run test:architecture` passed. This diagnostic did not rerun the full product suite or rendered books.

## Direct Output reads in installed combined exports on 2026-12-20

The [40 measured edits and wheel digests](evidence/installed-direct-reads-2026-12-20.json) compare `fe46a76` with the exact-state reader in `current_build.py` and `published.py`. Follow [Compare installed builds](../../../../apps/lecturer-plugin/tests/e2e/README.md#compare-installed-builds-at-fixed-watcher-intervals) with separately installed offline wheels. Both builds used the same two-slide Publication, 200 ms polling and 100 ms debounce. Each completed 20 measured edits after priming. Every edit passed native readback, showed the changed text in Chromium before PDF commit and produced a changed, valid PDF.

Durations are milliseconds. P90 uses nearest rank. Reader time sums the export worker's calls per edit. Publication durations include work such as reader calls and PDF compilation, so the rows overlap.

| Measure | Baseline median | Baseline p90 | Candidate median | Candidate p90 |
| --- | ---: | ---: | ---: | ---: |
| Direct Output reader calls | 7.0 | 7.0 | 7.0 | 7.0 |
| Reader manifest validations | 7.0 | 7.0 | 2.0 | 2.0 |
| Reader time | 189.3 | 245.5 | 89.6 | 109.5 |
| Slide publication | 2060.0 | 2479.6 | 2035.7 | 2378.1 |
| PDF publication including Typst | 2745.7 | 3602.4 | 3376.8 | 3667.0 |
| Typst compilation | 414.4 | 665.7 | 649.0 | 775.0 |
| Graph identity requests | 42.0 | 45.0 | 42.0 | 43.0 |
| Graph identity transport | 1255.3 | 1670.1 | 1389.9 | 1572.4 |
| All export worker requests | 52.0 | 55.0 | 52.0 | 53.0 |
| All export worker transport | 1824.4 | 2347.8 | 2022.9 | 2225.0 |
| Watcher detection | 780.0 | 1020.0 | 772.0 | 1037.0 |
| Settings and both target preparations | 1605.6 | 2199.6 | 1666.4 | 1945.8 |
| Worker start to slide commit | 4002.0 | 4888.0 | 4235.0 | 4470.0 |
| Slide commit to visible text | 312.5 | 420.0 | 264.5 | 315.0 |
| SDK write to visible text | 5211.5 | 6149.0 | 5425.0 | 5856.0 |
| SDK acknowledgement to visible text | 5009.0 | 6085.0 | 5239.5 | 5666.0 |
| SDK write to worker completion | 8177.0 | 9879.0 | 8902.0 | 9811.0 |

The four ten-edit batches ran in baseline, candidate, candidate and baseline order. Their median reader times were 173.7, 84.5, 96.1 and 189.3 ms. Each candidate edit avoided five of seven manifest validations. Median times to visible text were 4104, 5446, 5282.5 and 5674.5 ms. Median completion times were 6752.5, 8888.5, 9087 and 9779.5 ms. Both candidate batches fell between the baseline batches for each end-to-end measure. Transport and compiler times also varied. This comparison cannot isolate the reader's effect on end-to-end latency or qualify task 4.2.

The 141 focused native tests passed with `.venv/bin/python -m pytest -q --basetemp=/tmp/speed-run/publication/tests tests/native/test_{output_lifecycle,current_build,explicit_build,automatic_publication,artifact_store,preview,generation_publisher,performance,ui_pipeline,watcher}.py` from `apps/lecturer-app`. These include same-size state changes with restored timestamps, graph and store mismatch, entrypoint isolation and resource corruption. `UV_NO_SYNC=1 npm run check` and `npm run test:architecture` passed, including 103 architecture suite tests. The full product suite and rendered books were not rerun for this experiment.

## Graph checks in installed combined exports on 2026-12-19

This comparison holds polling at 200 ms and debounce at 100 ms. The two installed wheels use the same Logseq instance, Chromium, template catalog and synthetic two-slide Publication. The earlier wheel is `5fc9b0e`. The candidate adds the graph-check changes in `target_snapshot.py` and `native_processor.py`. Both installed source pairs matched the corresponding files before launch. The [comparison data](evidence/installed-graph-checks-2026-12-19.json) include both wheel digests and 40 samples. To reproduce, follow [Compare installed builds](../../../../apps/lecturer-plugin/tests/e2e/README.md#compare-installed-builds-at-fixed-watcher-intervals). Both wheels used `uv build --offline --wheel` and separate `uv pip install --offline --no-deps --target` directories.

Each build completed 20 measured edits after priming, with no native readback, publication, PDF or browser failures. Each ten-edit batch began with a fresh worker and browser context. The baseline, candidate, candidate and baseline batches had respective visible medians of 4773, 4204.5, 4060 and 5260.5 ms. One baseline edit (batch index 3, edit 6) took 2631 ms from slide commit to observed paint and appeared 174 ms after worker completion. All candidate edits appeared before PDF commit. All observations are included. Durations are milliseconds. P90 uses nearest rank.

| Measure | Baseline median | Baseline p90 | Candidate median | Candidate p90 |
| --- | ---: | ---: | ---: | ---: |
| Graph identity requests | 54.0 | 56.0 | 42.0 | 45.0 |
| Graph identity transport | 1593.8 | 1971.5 | 1156.8 | 1237.8 |
| All export worker requests | 64.0 | 66.0 | 52.0 | 55.0 |
| All export worker transport | 2126.5 | 2648.4 | 1694.9 | 1782.4 |
| Watcher detection | 724.0 | 947.0 | 757.5 | 919.0 |
| Settings and both target preparations | 1664.8 | 2214.0 | 1304.4 | 1621.8 |
| Worker start to slide commit | 3546.0 | 5291.0 | 3006.0 | 3181.0 |
| Slide commit to visible text | 299.0 | 428.0 | 278.5 | 356.0 |
| SDK write to visible text | 4960.0 | 6754.0 | 4136.5 | 4264.0 |
| SDK acknowledgement to visible text | 4767.0 | 6659.0 | 4005.0 | 4081.0 |
| SDK write to worker completion | 7393.5 | 11256.0 | 6540.5 | 7224.0 |

The median identity request count fell by 12 per edit. Across the two targets, the candidate removed redundant checks before entering metadata read passes, at empty asset lists and before entering the publication workflow. Each full graph check normally requires two requests. Concurrent requests may share an in-flight call. The candidate range of 41–45 identity requests per edit was below the baseline range of 50–58. The worker's remaining ten requests per edit served other purposes. No graph identity cache or timing window was added.

The median visible time decreased by 16.6% and the median two-target completion time decreased by 11.5%. The candidate met the exploratory seven-second completion target at the median. Its visible median exceeded three seconds. Machine timing varied even for unrelated work such as Typst compilation. The request reduction is directly observable, while the exact latency saving may vary. These combined measurements do not establish the HTML-only budget in task 4.2.

The native selection passed 139 tests and 14 subtests with `.venv/bin/python -m pytest -q` under `apps/lecturer-app` for `tests/native/test_{performance,automatic_publication,assets,gateway,snapshot,target_snapshot,generation_publisher,output_lifecycle,watcher,ui_pipeline,repository}.py` using an isolated temporary directory. These tests cover request counts with and without assets and consistency rereads, graph changes before asset access, target acceptance, lifecycle entry and installation, cancellation and supersession. Graph changes were injected in native tests. The installed benchmark stayed in its isolated graph. The comparison driver passed `node --check`. Project checks, frozen contracts and 103 architecture orchestration tests passed. The protected snapshot matched. No full product suite or book rebuild was performed for this focused change.

## Isolated Logseq combined edits on 2026-12-19

Task 4.2 now has installed-host measurements for combined desktop Auto Generate at `5fc9b0e`. All 40 timed edits passed native readback, reached the displayed Slide and produced two commits and a fresh changed PDF. Each edit reached the browser before worker completion. Both settings missed the exploratory three-second Preview and seven-second completion targets. This small, synthetic two-slide Publication in real Logseq does not qualify the HTML-only interaction budget, cold opening, heavy resources or general desktop behavior.

### Results

[Per-edit timings and environment](evidence/installed-auto-preview-2026-12-19.json) retain the batch order for future comparisons. Times below are milliseconds from the SDK write unless another starting point is given. Each column pair covers 20 edits. The median averages the middle two observations. P90 uses the eighteenth sorted observation. Statistics are calculated per measure, so the median stages need not sum to the median total.

| Measure | 200/100 median | 200/100 p90 | 500/250 median | 500/250 p90 |
| --- | ---: | ---: | ---: | ---: |
| Visible edit | 6335 | 7754 | 6051 | 6712 |
| SDK acknowledgement to visible edit | 6159.5 | 7568 | 5820.5 | 6481 |
| PDF run complete | 10147.5 | 13029 | 10021.5 | 11345 |
| SDK acknowledgement | 156.5 | 218 | 204 | 242 |
| Watcher detection | 998.5 | 1271 | 1021 | 1287 |
| Detection to worker start | 101 | 106 | 250 | 251 |
| Worker start to slide commit | 4560 | 5752 | 4110 | 4810 |
| Slide commit to visible text | 373.5 | 1114 | 344.5 | 546 |
| Slide commit to PDF commit | 4000 | 5312 | 4253 | 4679 |
| PDF commit to worker completion | 448 | 863 | 515.5 | 947 |
| Settings and both target preparations | 2062.4 | 2671.2 | 1862.2 | 2158.1 |
| Both target builds | 287.7 | 361.0 | 224.9 | 403 |
| Compiler input materialization | 183.9 | 392.1 | 156.1 | 318.7 |
| Typst compilation | 1001 | 1382.9 | 816.9 | 1197.3 |
| Worker transport calls (count) | 62.5 | 65 | 65 | 68 |
| Worker transport duration | 2254.3 | 2947.4 | 2444.3 | 2729 |

The watcher detects the change independently of the SDK acknowledgement. The worker starts after detection and debounce. Settings, preparation and target builds are nested in the first publication. Preparation includes native reads, planning and validation. Browser delivery overlaps Document work. Compiler input materialization and Typst compilation are nested in the second publication. HTTP duration spans both jobs, includes response parsing and excludes independent monitor calls. The remaining time includes job checks, staging, installation, verification and index refresh. It cannot all be attributed to disk I/O.

Keep the watcher defaults. The median visible edit fell by 284 ms in the pooled comparison, but the result reversed across halves. The four successive ten-edit batches had visible medians of 7466, 6371.5, 4980.5 and 4462.5 ms. The two default batches alone differed by more than three seconds. Run order or machine load may explain the apparent improvement.

A separate default-interval diagnostic with the added method counters recorded 53 of 63 export-worker transport calls checking DB graph type or querying the local graph UUID. These calls took 1790.7 of 2380.5 ms of transport time on that one measured edit. This does not imply that all of this time is avoidable. The next experiment should identify duplicate checks within a single read pass and measure their cost while preserving host checks at acquisition and publication boundaries. Verify graph switches, cancellation and supersession before adopting any change.

### Reproduction and limits

The [native harness guide](../../../../apps/lecturer-plugin/tests/e2e/README.md#installed-auto-generate-timings) gives the build and execution procedure. This run used Linux x86-64, Node 24.15.0, the cached pinned Logseq 2.0.2 AppImage, Chromium 149.0.7827.55, Python 3.13.18 and Typst 0.15.0. The installed Lecturer 0.10.0 wheel was built offline at the revision above. The driver verified that the application namespace resolved inside the wheel installation. The public catalog came from the same checkout.

The first setup attempt could not connect to Logseq. The harness now explicitly starts the isolated API and checks readiness before launching the watcher. From the plugin root, `node tests/e2e/measure-preview.mjs` ran four fresh watcher processes and browser contexts against the private graph, in 200/100, 500/250, 500/250, 200/100 order. The first generation and one priming edit per batch are excluded. Both intervals were set explicitly. Each write used the native Editor SDK. The browser marker was checked in the current slide after two animation frames using timestamps from the same machine. The run did not simulate keystrokes or measure Tk controls. A separate `--smoke` run verified the graph identity counters after adding them. The 40-row comparison predates those counters.

The native workload and the diagnostic exited successfully. Checks covered all 40 rows, batch order, settings, nonnegative timing data, stage sums and visible edits before worker completion. JavaScript syntax, Python compilation, `UV_NO_SYNC=1 npm run check` and `npm run test:architecture` passed, including 103 orchestration tests. This was a targeted benchmark. The full product suite and book builds were outside this run. The pending integration receipt now also reflects the existing change-local spec file whose recorded digest had drifted before this work. No requirement text changed.

## Persistent Preview follow-up on 2026-12-19

Task 6.3 ran over `c355b55` with the same small fixture, environment and two `--compare-reloads` commands recorded below. A compatible live Preview now captures the authored document before Reveal moves slides. This removes the second initial HTML request observed in the earlier design. It retains one inert document and adds synchronous cloning before Reveal starts. The effect on large-deck opening time remains unmeasured.

The Chromium regression counted one initial deck request and one request per compatible revision. Editing text inside existing bold markup kept the same text node, Reveal instance, slide and fragment. Adding and removing surrounding text preserved the inline element. Introducing bold markup or changing its class triggered navigation. Older runtimes without the snapshot signal also use navigation.

Each cell gives median / p90 milliseconds from 20 samples. All 80 edits passed the text and instance checks. In-place updates reached readiness sooner in 17 of 20 adjacent pairs in each mode.

| Mode and timing boundary | Forced reload | Persistent update |
| --- | ---: | ---: |
| Direct, commit to ready | 90 / 158 | 58 / 85 |
| Direct, commit through two animation frames | 127 / 209 | 95 / 123 |
| Direct, fixture edit to ready | 1072 / 1410 | 940 / 1649 |
| History, commit to ready | 192 / 362 | 150 / 250 |
| History, commit through two animation frames | 235 / 414 | 170 / 263 |
| History, fixture edit to ready | 1669 / 3590 | 1782 / 3394 |

These comparisons isolate the browser path within each run. They do not measure the effect of the snapshot change alone. Export times varied between edits. History took longer overall in the persistent group despite faster browser updates. Task 4.2 remains open for installed desktop and watcher qualification.

The five Playwright cases in `preview-status.spec.mjs` passed. The app command `.venv/bin/python -m pytest -q tests/native/test_preview.py tests/native/test_presentation_opening.py tests/native/test_app_components.py` passed 37 tests. The project check with `UV_NO_SYNC=1`, architecture checks with 103 orchestration tests, strict OpenSpec validation and protected snapshot comparison passed. The runtime inventory includes the new browser event. Package approval remains pending.

## Text edit measurements on 2026-12-19

Tasks 6.1 and 6.2 used an isolated worktree over `1f0b823` on Linux 6.8 x86-64, CPython 3.13.18 and headless Playwright Chromium build 1208. The small synthetic fixture used the native fixture transport and real filesystem. Other work was running on the machine. All table entries are median / p90 in milliseconds for 20 warm observations per cell with zero sample errors. The two experiments ran separately.

### Incremental generation

| Mode | Baseline export | Candidate export | Faster candidate pairs |
| --- | ---: | ---: | ---: |
| Direct Output | 1196 / 1496 | 774 / 1122 | 19 of 20 |
| Generation History | 1514 / 2357 | 1412 / 2120 | 9 of 20 |

To reproduce, use the same Python environment with the baseline and candidate app roots. Start a separate Python process per revision. In each, create `scripts.benchmark_publisher.PerformanceWorkload('small', None, mode=mode)` for `direct` or `history`, prime with `export()`, then call `text_edit()` and `export(label='export.text-only')` once per pair. Alternate which revision runs first for 20 pairs. The driver checks the rendered marker on each edit.

Direct Output materialization fell from 265 to 40 ms in median. The enclosing publication phase fell from 685 to 255 ms. Each edit replaced one HTML file. Median process write counts fell from 9.20 to 5.26 MB and reads from 44.83 to 38.10 MB. History writes fell from 9.16 to 6.62 MB and reads from 46.70 to 44.16 MB. These are Linux process character counters, not physical storage transfers. History materialization stayed near 220 ms. Its modest difference in median export time was inconsistent across pairs.

### Persistent Preview

From `apps/lecturer-app`, run the comparison once per mode.

```sh
node scripts/benchmark_preview.mjs --variant small --warm 0 --cold 0 --edits 40 --compare-reloads --mode direct
node scripts/benchmark_preview.mjs --variant small --warm 0 --cold 0 --edits 40 --compare-reloads --mode history
```

| Mode and timing boundary | Forced reload | Persistent update |
| --- | ---: | ---: |
| Direct, commit to ready | 110 / 180 | 65 / 98 |
| Direct, commit through two animation frames | 167 / 270 | 99 / 125 |
| Direct, fixture edit to ready | 1242 / 2023 | 1130 / 1607 |
| History, commit to ready | 228 / 324 | 184 / 417 |
| History, commit through two animation frames | 290 / 425 | 208 / 430 |
| History, fixture edit to ready | 2190 / 2733 | 2274 / 3085 |

The candidate alternated plain edits and forced navigation in one tab per mode. All 80 edits showed the expected text and the expected Reveal instance identity. The driver timestamps commit just after export returns. In-place readiness follows text replacement and layout. The animation-frame estimate adds `paintAt - readyAt` to each `commitToReady` sample. Direct in-place updates beat reload on readiness in 19 pairs and History in 13. History p90 worsened, and the total includes variable export time. Neither run included installed Logseq, a desktop action or default watcher detection and debounce. These measurements do not qualify task 4.2.

Preview reads the initial HTML again after frame load to keep one inert comparison document for eligible live decks. It fetches each candidate HTML and can navigate if comparison fails. This trades an additional read and memory for fewer Reveal restarts. Changed resources, structural changes, App Components, browser panes and unsupported scripts retain navigation. No general preservation of interactive app state is claimed.

### Checks for these edits

- From the app root, `.venv/bin/python -m pytest -q tests/native/test_performance.py tests/native/test_preview.py tests/native/test_presentation_opening.py tests/native/test_app_components.py` passed 67 tests. Pytest reported temporary directory cleanup warnings. The separate `tests/native/test_materialization.py` run passed 13 tests, including private staging and copy fallback.
- `../../node_modules/.bin/playwright test --config tests/e2e/production.config.mjs preview-status.spec.mjs` passed five tests. The session and structural fallback test controls revision and session responses. The comparison above exercised actual exports and loopback delivery.
- The initial project and architecture checks flagged the new session script fingerprint. After reviewing the project-owned runtime and refreshing its inventory, `UV_NO_SYNC=1 npm run check` and `npm run test:architecture` passed, including 103 orchestration tests and dependency controls. The inventory change invalidates release approval under LICENSES.md. Native package review remains pending.
- Strict OpenSpec validation passed. Protected paths matched the worktree snapshot. The full product suite, book builds, installed workflow and heavy and combined benchmarks were outside this focused run.

## Numbered preview addresses on 2026-12-04

On the working tree over `2eae17b`, the new browser expectation failed with the earlier named-slide address. The updated preview shell passed both Chromium tests with the bundled Reveal runtime. A legacy named link opened the intended slide and normalized to its number. Reload and revision changes retained the requested position and second fragment. Deleting the displayed slide selected the slide that moved into its position, a shorter deck clamped the number to the end, and editing the number in the address navigated the open deck. The browser test controls availability responses and revision data. The separate native tests ran the real loopback service and passed all 16 cases for preview delivery and opening. No installed-host timing measurements were repeated.

From `apps/publisher`, the focused commands were:

```sh
PUBLISHER_TEST_CHROMIUM="$PWD/.cache/playwright-browsers/chromium-1228/chrome-linux64/chrome" npm exec --workspace publisher-native-e2e -- playwright test --config production.config.mjs preview-status.spec.mjs
.venv/bin/python -m pytest -q tests/native/test_preview.py tests/native/test_presentation_opening.py
```

Project, architecture and negative-control, migration, and strict OpenSpec checks passed. `npm test` passed with 527 plugin tests, 547 Publisher tests with 70 subtests, and 25 orchestration tests. Both configured books built, passed source and rendered anchor checks, and retain the numbered-link guidance in Preview and troubleshooting. Protected paths matched the snapshot taken before these edits.

## Media cache recovery on 2026-12-04

The local Command Line Agents failure reproduced with a copied cache. Its selected conversion directory contained no files, so reading `derivative.json` raised `FileNotFoundError`. Export with a fresh cache succeeded. The regression test reproduces this failure on the working tree over `2eae17b` using the real SVG conversion adapter and filesystem. With the fix, two callers racing to recover the same empty entry both receive the validated derivative. An entry that still holds output bytes but lacks metadata produces a cache integrity error and retains its bytes.

```sh
apps/publisher/.venv/bin/python -m pytest -q apps/publisher/tests/native/test_diagrams.py apps/publisher/tests/native/test_svg_pdf.py apps/publisher/tests/native/test_content.py
```

The focused run passed 77 tests and 9 subtests with CPython 3.13 on Linux. A separate local FFmpeg check recovered the WebM derivative of a one-second synthetic MP4 with two concurrent callers, then verified the digest and warm reuse. `npm test` passed with 527 plugin tests, 547 Publisher tests with 70 subtests, and 25 orchestration tests. Project, architecture and negative-control, migration, and strict OpenSpec checks passed. Both configured books built, and the source and rendered anchor checks passed. The added cache recovery guidance appears in Preview and troubleshooting. Protected paths matched the snapshot taken before these edits. The converter implementation fingerprint changes with this revision, so previously cached media derivatives can be regenerated on first use after upgrading.

## First desktop Preview on 2026-12-04

The regression run on the working tree over `2eae17b` passed 20 focused Publisher tests with CPython 3.13 on Linux. The desktop Preview worker used the fixture-backed native acquisition and generated Presentation HTML through the production export pipeline. The in-process Preview service served the live shell over loopback HTTP. Reopening reused the committed Presentation and left the Document ungenerated. Additional checks covered a document-only generation with an ungenerated Presentation target, a disabled target, a corrupt pointer, and restoration of the Preview button after a failed export.

```sh
apps/publisher/.venv/bin/python -m pytest -q apps/publisher/tests/native/test_presentation_opening.py apps/publisher/tests/native/test_ui_pipeline.py apps/publisher/tests/native/test_preview.py apps/publisher/tests/native/test_performance.py::test_first_preview_generates_html_and_reopening_reuses_it
```

The test substitutes the desktop widgets and browser launch with a harness that requests the actual Preview URL. The installed Logseq desktop workflow and latency budgets were not measured in this run.

`npm run check`, `npm run test:architecture` (including negative controls), `npm run migration:check`, and `npx --no-install openspec validate --all --strict` passed. `npm test` passed with 527 plugin tests, 545 Publisher tests with 70 subtests, and 25 orchestration tests. Both configured books built with local mdBook and Mermaid tools. Source checks and rendered link checks passed, and the first-preview instructions and Problems guidance appear under the existing user guide headings. Protected paths matched the snapshot taken before the Preview edits.

## Reveal slide links on 2026-12-04

The focused Chromium regression reproduced loss of the slide path on baseline `2eae17b`. The updated shell passed both preview browser tests with bundled Reveal and all nine native preview tests. The browser test exercises ticket removal with a retained fragment, fragment navigation, reloading before and after inserting a slide in a newer revision, unchanged HTML and fallback after a slide is removed. Its availability responses are fixture-controlled. The native tests exercise the real loopback service, including live, legacy and pinned routes. No installed-host timing measurements were repeated for this fix.

From `apps/publisher`, the focused commands were:

```sh
npm exec --workspace publisher-native-e2e -- playwright test --config production.config.mjs preview-status.spec.mjs --output /tmp/logseq-preview-browser
.venv/bin/python -m pytest -q tests/native/test_preview.py
```

`npm run check` and `npm test` passed with the local dependencies. The suite passed 527 Logseq plugin tests, 540 Publisher tests with 58 subtests, and 25 orchestration tests. Architecture checks, including negative controls, contract checks and strict OpenSpec validation passed. Both configured books built with the cached toolchain. The source and rendered anchor checks passed, and the Preview and troubleshooting section appeared in the generated user book. Protected paths matched the pre-edit snapshot. The migration check still reports pre-existing discrepancies outside the three reviewed destinations updated here.

## Archive review on 2026-12-02

The small-fixture screening run used the existing Chromium benchmark with five warm openings, one cold opening and two edits. All five warm samples completed. Median time to a usable first slide was 1,265 ms against the 250 ms budget, with p90 of 1,604 ms. Warm shell navigation committed in a median of 114 ms. The two edit runs spent 1,138 ms and 1,303 ms in the export driver before the observed browser update. These samples confirm that the first-slide budget is still open and that export latency needs separate work. The heavier and installed-host qualification legs were not repeated in this screening run. [Raw measurements](evidence/small-preview-archive-check-2026-12-02.json)

Executed from `apps/publisher` with the local CPython 3.13 environment and Chromium:

```sh
node scripts/benchmark_preview.mjs --variant small --warm 5 --cold 1 --edits 2
```

The previous migration and producer-projection blockers cleared on the reviewed baseline. The stable-build requirement and contract are now maintained. The preview decision draft moved to ADR-suite-008 because ADR-suite-005 is already assigned to Slide references. The draft stays Proposed. Before publication, qualify the budgets through the design's complete workload and native matrix while preserving Reveal readiness, generation durability and app lifecycle behavior.

## Baseline (task 1.1)

- Starting source revision: `9487cbf` (`9487cbfed0b65351a28493b77219be7fce7d947b`,
  "sync and archive changes").
- Existing dirty work at start: none in tracked files. Untracked:
  `openspec/changes/accelerate-generation-and-preview/` (this change only).
- Protected-path snapshot: `evidence/protected-snapshot-9487cbf.txt`
  (SHA-256 of every file under `openspec/specs/**`, `openspec/catalog.json`,
  `openspec/system-architecture/**`; 37 files).
- Latest disposition of `publish-stable-build-artifacts`: all tasks complete
  except the open part of 1.3 — "Desktop composition and an isolated
  installed-wheel CLI smoke passed. The release-native leg still requires a
  matching candidate." Its integration handoff (requirement merge, companion
  publication, closure) is not yet executed, so its current-build requirement
  replacement is unpublished; this change coexists with that pending
  disposition per its impact assessment.

### Baseline measurements

Environment: Linux 6.8.0-149-generic x64, CPython 3.13.7 (project `.venv`),
in-memory `FixtureHost` native fixture, loopback preview service, headless
Chromium via the repo Playwright install. All runs used warm OS page cache for
warm samples; cold runs used fresh processes. Fixtures: the captured synthetic
native fixture (`TargetSnapshotTests`) for the small variant; the
`ann-demonstrator` app fixture with a deterministic 654,311,424-byte
`model/weight-model.bin` resource for the heavy and combined variants
(default materialization; generation closure 630.9 MiB); the combined variant
adds the real pinned Typst compile for the document target.

Reproduce with:

```sh
cd apps/publisher
.venv/bin/python scripts/benchmark_publisher.py --performance --variant small|heavy|combined --samples 20 [--cold 5]
node scripts/benchmark_preview.mjs --variant small|heavy --warm 20 --cold 5 --edits 5
```

Raw JSON: `evidence/baseline-{small,heavy,combined}-python.json` and
`evidence/baseline-{small,heavy}-browser.json` (counts, median, p90, errors,
phase breakdowns, byte and request counts).

Python export path, warm medians over 20 samples (0 errors):

| Variant | Unchanged export | Text-only export | Publish generation phase |
| --- | --- | --- | --- |
| small | 1.65 s | 1.61 s | 1.13 s |
| heavy | 4.78 s | 4.91 s | 2.82 s |
| combined (real Typst) | 6.17 s | 5.98 s | 4.05 s (Compile PDF 0.46 s) |

Notable warm phases: `presentation: capture template resources` 1.21–1.22 s in
the app variants; heavy copies ≈ 28.4 MiB per export into the generation and
rehashes the 624 MiB model every time. Small cold exports (5 fresh processes):
median 3.29 s. Server-side preview open: small 0.060 s, heavy 0.52–0.56 s
median; shell delivery after open ≤ 6 ms.

Browser preview (Playwright, ms, desktop action = navigation start):

| Variant | Warm open → ready (20) | Cold open → ready (5) | Commit → updated deck (5) |
| --- | --- | --- | --- |
| small | 2434 (p90 2554) | 2302 (p90 2492) | 2676 (p90 4196) |
| heavy | 2790 (p90 3084) | 2549 (p90 2784) | 2853 (p90 3237) |

Edit acknowledgement inside the driver (edit applied to committed export):
small median 1.62 s, heavy median 6.53 s (dominated by the 624 MiB recapture
and rehash). Reveal paint is effectively simultaneous with deck readiness
(≤ 1 ms after ready); navigation commit is 56–100 ms.

Baseline conclusion: warm preview reopen and edit follow are ~2.3–2.9 s against
the 250 ms/1 s budgets; the heavy unchanged export is 4.78 s against the 1.5 s
budget. The largest confirmed costs are full recapture/rehash of unchanged
large resources and full generation publish on every export.

### After delivery slices 2.1–2.2 (task 2.3 measurement)

Candidate harness, same environment, small fixture (5 warm samples): warm open
→ ready median 1523 ms (was 2434 ms), edit commit → updated deck median
296 ms (was 2676 ms). Cold open → ready 1384–1717 ms. Drivers of the remaining
warm cost, measured with Chromium request tracing: the generated deck's
bootstrap executes `reveal.js` → `highlight.js` → `native-session.js` →
`native-runtime.js` in order before Reveal initializes, so the highlight parse
sits on the critical path even when every resource is served from the browser
cache (42/42 resources transferSize 0 on warm reopen). Server-side serving is
no longer the bottleneck after verified-file-version reuse: repeated resources
skip the full re-hash when the opened file signature (device, inode, size,
mtime ns) still matches the recorded digest proof, and small files are hashed
in a single read pass.

Remaining deferral decision (highlight/table-design/font bootstrap reordering
in the generated deck) changes the qualified deck bootstrap and static output;
it is deferred to task 4.2's budget qualification, which measures the full
workload and qualifies app lifecycle and static output before any template
change ships.

### Candidate qualification (tasks 2.3, 4.1, 4.2)

Delivered in the candidate: direct compact-link opening with a leased initial
frame (no output-store scan), bounded validated-manifest reuse with coalesced
parsing, Publication-scoped resource addresses with browser-cacheable
reusable resources and verified-file-version serving, verified source/object
reuse in capture and generation checks, verified-version reuse in the
stable-build writer, targeted artifact entry refresh after completion,
watcher defaults 200 ms poll / 100 ms debounce (explicit values preserved),
and a composition-owned commit wakeup for in-process previews plus cheap
cached pointer checks in the detached event stream.

Measured (same harness; system load average rose to ~4.4 during the final
runs, so absolute values are upper bounds):

| Budget (warm median) | Required | Candidate | Result |
| --- | --- | --- | --- |
| Preview action → usable first slide, small | 250 ms | ~1500 ms (best observed 1384 ms cold-context) | **Not met** |
| Preview action → usable first slide, heavy | 250 ms | ~1855 ms in noisy runs | **Not met** |
| Text edit ack → Reveal-ready, small | 1 s | ack 1.6–1.7 s + reload 0.3–0.44 s | **Not met** |
| Heavy unchanged Generate → stable build | 1.5 s | 1.67 s (baseline 4.78 s) | **Not met** (near; noisy-env upper bound) |
| Heavy text-only Generate → stable build | 2.5 s | 1.73 s (baseline 4.91 s) | **Met** |

Behavior qualification after the bootstrap change: `tests/native/
test_app_components.py` 8 passed (including static export checks and app
component mount), `docs/migration/evidence/M10-05/browser.json` all lifecycle
proofs passed (cancelled keeps deck, carried HTML stays put, reconnect uses
the latest revision, withdrawal, pinned distinct, leases).

Remaining confirmed costs and required follow-up work:

- The generated deck's browser-side initialization chain (Reveal init,
  layout, dynamic table-design CSS, fonts) still costs ~1 s in a fresh
  renderer even with every resource served from cache. Meeting the 250 ms
  warm budget needs deeper deck-bootstrap restructuring (parallel init,
  reducing first-paint work) beyond the safe highlight deferral, plus
  re-qualification of app lifecycle.
- The small-fixture edit budget is dominated by the export itself
  (Publish generation ≈ 1.1 s, largely `atomic_json` fsyncs that carry the
  pointer atomicity obligations). Meeting 1 s needs export-path work that
  must not weaken staged-write/pointer durability.

### Apply check results (task 5.2, revision 9487cbf + this change's working tree)

| Check | Command | Result |
| --- | --- | --- |
| Strict OpenSpec validation | `openspec validate accelerate-generation-and-preview --strict` | valid |
| Python architecture graph + negative controls | `npm run test:architecture` | 19 tests OK; production graph clean (114 modules, no new violations) |
| Contracts producer check | `node scripts/contracts-check.mjs` | passes after re-exporting `apps/logseq-plugin/docs/schema-manifest.json` with the plugin's own `export-schema.mjs` |
| Full suite `npm run check` | `npm run check` | **Fails at the approved producer-projection gate** (`authoring-contract.json` vs regenerated schema projection). Pre-existing at baseline: the concurrent plugin producer changes (ribbon model, editor schema) were already in HEAD without refreshed approved projections. Reconciling approved producer bytes is contract integration work, not Apply scope; recorded for the integration handoff. |
| Migration destination snapshot | `npm run migration:check` | **Fails, pre-existing**: 27 `changedAfterImport` records do not match their HEAD blobs and additional undeclared diffs exist at baseline revision `9487cbf`. This change updated only the entries for destinations it edited (14 entries). Snapshot reconciliation is deferred to integration. |
| Book build | `./scripts/book.sh build` | user-doc book built |
| Docs checks | `docs-check.py --source-only` and full | pass (source links and fresh HTML anchors verified) |
| Publisher native suite | `pytest tests/native` (excluding e2e) | 475 passed, 13 failed. All 13 failures are **pre-existing at the baseline revision**: they KeyError on choice fields (`chapter_start_mode`, `sections`, …) that the concurrent plugin schema changes removed/renamed; verified by rerunning a representative test at clean HEAD with this change's edits stashed. Not caused by and not fixable within this change's scope. |
| Preview browser lifecycle evidence | `tests/e2e/preview-browser.mjs` | passed: cancelled keeps deck, carried HTML stays, reconnect latest, withdrawal, pinned distinct, leases |
| Protected snapshot | SHA-256 recomputation vs `evidence/protected-snapshot-9487cbf.txt` | only the two mapped handbook pages (`runtime.md`, `quality-requirements.md`) differ; all protected model/spec/catalog/ADR content byte-identical |

Not run / unavailable: installed isolated Logseq host leg, installed-wheel preview
and CLI qualification (requires release candidate), and quiet-machine budget
re-measurement (final runs executed under load average ≈ 4.4; values are upper
bounds). The real-host leg attributes its time to the local host separately per
V5 and remains open.

### Original Apply handoff

Prepared as `integration.json` with pending requirement merge (coexisting with
the unpublished `publish-stable-build-artifacts` generation replacement),
pending companion publication (Follow preview model, implementation-map
bindings, lifecycle `commit.events`/`actions.history` references, ADR-suite-008
acceptance) and pending reconciliation (glossary/model links, ADR index and
navigation, watcher default references, migration snapshot, approved producer
projections). Apply stops here; publication, closure and deployment are
separately authorized.

- Installed isolated Logseq host leg for export timing: unavailable in this
  environment (the fixture host is in-memory by design); the proposal already
  records the configured API as unavailable for that exercise.
- Desktop Tk action measurement (click-to-open through the real UI) is not
  part of the current harness; browser navigation start is the closest
  measured proxy and is recorded as such.
- Timings for existing custom decks remain observational per the proposal;
  they are not reproduced here.

## Prior attempts

None. This is the first verification entry for this change.
