# Desktop change notice experiment on 2026-12-21

These measurements cover local changes over 007d890. They do not qualify a release or measure the reported personal graph. The isolated Logseq 2.0.2 host loaded plugin build c97d4b6cac7a9c28. Python 3.13.18 used a dependency-only environment and the wheel with SHA-256 30152d68c961d0da667833ce264c9088eb3e7d239b91cab5d901d7c3e315d525. Chromium 149.0.7827.55 and Typst 0.15.0 exercised both outputs.

Using the installed environment in the native harness guide, run `node tests/e2e/measure-preview.mjs --notices --profile-slides` from the plugin directory with local port 12316 free. Repeat with `--default-poll` in a fresh test profile. The first run requires change notice delivery. The second allows either the full scan or notice to detect the edit. The driver checks native readback, both commits, visible text and changed PDF bytes. Each batch excludes one priming edit.

| Poll delay | Notice detections | Median SDK edit to worker start | Range | Median visible slide | Median worker completion |
| --- | ---: | ---: | ---: | ---: | ---: |
| 60 seconds | 10/10 | 261.5 ms | 249–315 ms | 1761.5 ms | 2821.5 ms |
| 200 ms | 9/10 | 295 ms | 256–339 ms | 2070.5 ms | 3498.5 ms |

The plugin sent an empty loopback POST from the Logseq iframe. The desktop used session-bound reads of previously observed outline blocks and the configured 100 ms debounce. The normal scan still handles discovery and missed notices. Replaying a stopped scan in the watcher test verified that an older result cannot reverse a confirmed edit. This experiment measured SDK edits on a two-slide fixture, excluding time spent typing before Logseq records an edit.

All 20 edits replaced only presentation/index.html, document/main.typ and the named PDF in the installed output. With default polling the median slide publication lasted 595 ms. Six job checks took 180.8 ms, retained Document verification 35.6 ms, staging the Document 21.2 ms, candidate validation 59 ms, stable build preparation 68.5 ms and installation 61.6 ms. The journal took 13.4 ms within installation. These times overlap.

The app virtual environment ran `python -m pytest -q` on test_watcher, test_automatic_publication, test_output_lifecycle, test_generation_publisher, test_current_build, test_ui_pipeline and test_gateway in tests/native. All 99 tests and 12 subtests passed with four multiprocessing warnings. The test_publish_page selection `-k 'automatic or auto_generate'` passed 12 tests. Plugin `npm run check:build` and `npm test` passed with 637 tests. Root `npm run test:architecture` passed the production graphs and 108 tests. An earlier browser run rejected the no-cors redirect settings and the polling-only result failed the listener assertion. Both batches above used the corrected CORS request and explicit Logseq origin.

## Publication settings on 2026-12-21

A separate read-only probe used the desktop's selected Publication on the local graph with a warm schema. For six pairs, alternate the order of clearing the worker's ancestor UUID hints and retaining the hints from the preceding successful read. Count native requests around SnapshotAcquirer.acquire_header and compare fingerprints within each pair.

All six pairs agreed. Without hints, seven calls took 360–539 ms with a median of 479.5 ms. With hints, five calls took 166–196 ms with a median of 176 ms. The probe excludes the desktop progress callback and does not reproduce the reported 3.55 s during editing. It establishes a reduction in warm request count and elapsed time on this graph. The fixture test test_header_batches_fresh_ancestor_rows_and_follows_moves checks recycling, moves and the subsequent query.

## Settings reuse and sequenced notices on 2026-12-21

The desktop virtual environment passed 75 tests and 14 subtests across test_watcher, test_automatic_publication, test_repository, test_snapshot, test_target_snapshot and test_gateway. The 15 watcher tests passed again after extending reconciliation to selections without known block IDs. The automatic settings test forbids a separate header read after a text edit and changes enabled outputs without sending a notice. The retry performs one fresh settings read and disables the Presentation without publishing an intermediate Presentation.

The plugin passed 637 tests with npm test. The build and check:build scripts verified build 2c17a8a69b5b0a8b. In a separate loopback exercise Node ran changeNotice against the Python listener on an ephemeral port with the Logseq origin supplied by the test adapter. A coalesced pair triggered ordinary confirmation. Dropping the third event and delivering the fourth requested reconciliation. Restarting the sender requested reconciliation again. The test did not use a live user graph or measure end-to-end edit latency in Logseq. Strict validation of the selected change and the protected-file checksum check passed.

## Avoiding repeated preparation on 2026-12-22

The reported run spent 4.20 s preparing both targets before retrying. It did not record the field responsible. The automatic publication regression test edits text and the root timestamp, forbids a separate header request, checks one preparation per target and verifies the updated header. It then changes enabled outputs without a notice and checks the fallback. The desktop virtual environment passed 76 tests and 14 subtests across the automatic progress UI case, watcher, automatic publication, repository, snapshot, target snapshot and gateway suites. The watcher and automatic UI subset passed 29 tests after adding start timings.

A separate read-only comparison took the 171 outline UUIDs from the selected Presentation snapshot and alternated two native ID and UUID lookups with graph checks. Both methods returned 171 rows. Pass durations were 0.997 and 0.425 s by ID and 0.599 and 0.313 s by UUID. These observations exclude editing, plugin dispatch, worker scheduling and rendering. They do not measure the full edit-to-preview latency.

## Candidate confirmation on 2026-12-22

Five read-only pairs on the selected 171-block Presentation alternated full known-row confirmation and a simulated single edit. Choose every 31st outline entry starting at the first and group by stream prefix 12345678 in hexadecimal. Include graph checks and stable row fingerprints. Each full check used six requests. Each narrowed check used one request and returned one to three rows identical to those from the corresponding full check. Median confirmation time fell from 416 ms to 65 ms. The full range was 210–469 ms and the narrowed range was 40–108 ms. This test did not reproduce the reported 4.41 s under active editing or measure export latency.

Plugin build 634b1e084e7ff3e7 passed all 638 plugin tests and the build verification. The desktop gateway, repository, watcher and snapshot suites passed 59 tests and 14 subtests. The two notice tests passed again after removing a redundant event reset. With a synthetic origin on an ephemeral listener, the Node sender and Python listener matched the first synthetic block, merged blocks two and three while the first check ran, and requested full scans after a dropped request and a stream restart. A running Logseq plugin reload was outside this test.

## Combined repeat reads on 2026-12-22

On the selected 171-block lecture, prime each reader once and compare three alternating pairs with prefetch_lookup disabled and enabled. The native gateway request counts include graph checks. The watcher digest and both target snapshot fingerprints agreed within each pair. The read-only probe did not modify the graph or measure the reported 1.58 s notice during active editing.

| Warm operation | Requests before and after | Median before and after |
| --- | --- | --- |
| Full dependency scan | 13 to 5 | 1.458 s to 0.527 s |
| Presentation capture | 9 to 5 | 1.289 s to 0.567 s |
| Document capture | 9 to 5 | 1.164 s to 0.368 s |

The desktop watcher, repository, snapshot, target snapshot, gateway, performance and automatic publication suites passed 113 tests and 14 subtests. Three additional combined lookup cases checked fresh text, nested additions, deletion and unbatched fingerprint equivalence. After the final notice timing and duplicate UUID checks, 48 focused tests and two subtests passed including those three cases.

## Plugin work during text edits on 2026-12-22

The reported notice lookup took 1.66 s after delivery, followed by 2.29 s for Presentation metadata and 0.20 s for Document metadata. Those values do not identify the cause of the host delay. Plugin build 984a962b1ffbeaf8 removes the initial timer and skips duplicate work when native tag and type comparisons detect no change. The authoring fixture observed zero parent hierarchy reads, post-write block reads and completion refreshes for a title edit. A subsequent tag removal retained all three operations. A Node sender with the Logseq origin supplied by the test adapter delivered synthetic IDs one and two together, then three separately, to an isolated desktop listener. All 640 plugin tests, npm run check and npm run check:build passed. These checks do not measure live edit latency.

## Confirmed text changes on 2026-12-22

An in-memory replay used read-only snapshots of the selected lecture. Sample every sixteenth shared outline node with a text title from 162 candidates. Append one character to a copy of each sampled row. Across eleven samples the median time for apply_text_edit to update both metadata snapshots was 14.04 ms with zero additional gateway requests. A separate full read of the unmodified lecture took 321 ms for Presentation and 453 ms for Document. Both unmodified fingerprints were stable. The replay excludes notice confirmation, job checks, rendering and publication. It does not measure live editor latency.

The desktop regression test uses the watcher, UiCalls, real artifact publication and a native fixture. Two consecutive text edits with existing references changed HTML and PDF while capture_once was forbidden. Both updated metadata fingerprints and entity sets matched fresh captures. A skipped edit forced full acquisition. Additional tests checked excluded content, changed links, parent, order, tags, native references, graph reconnection and stream discontinuity.

During implementation the desktop and architecture suites passed 139 tests and 16 subtests. The subsequent focused watcher, UI and export run passed 18 tests. After adding local session and contributor guards the final focused acquisition and export run passed eight tests. The architecture checker resolved 165 modules with no new violations. Strict validation of the selected change and the protected-file checksums passed.

## Native text mirrors on 2026-12-22

The previous replay changed only title. It did not cover the observed native representation. All 162 shared text rows in the selected lecture returned identical title, content and full-title values. Changing two mirrored fields reproduced a fallback under the earlier comparison. The 15:26 log did not record its specific fallback reason.

For each of those 162 rows, independently append one character to all three fields in memory and increment updated-at. Apply the edit to the unmodified snapshot pair and compare both updated entity rows with the simulated native row. All 162 updates succeeded, including the most recently updated row. Median metadata update time was 8.06 ms with zero further gateway calls. This measurement excludes the editor, notice, export and publication.

The updated automatic HTML and PDF test, dependency checks, watcher, snapshot and target snapshot tests passed with 43 tests. The tests reject divergent mirrors and verify a logged fallback after a skipped revision. Architecture and strict change checks passed.


### 2026-12-22 – Automatic target preparation

A read-only local replay captured both targets once and timed TargetSnapshotBuilder.prepare with metadata supplied. The original two passes took 1.580 and 1.744 seconds for both targets combined. They called SettingsResolver.resolve 687 and 649 times respectively per target. The lecture contained no citations. Formatting the empty registry took 1–2 ms per target.

With reuse enabled the first pass took 1.002 seconds. Subsequent passes took 0.496 and 0.617 seconds, including 0.183 and 0.275 seconds for four host identity checks. In a separate replay, append one character in memory to a shared text row and its mirrors on each of two successive edits. Preparation took 0.605 and 0.672 seconds. Each edit reused 342 Presentation and 323 Document settings results. Plans, diagnostics and resource fingerprints matched fresh preparation from the same edited metadata for both targets. These samples exclude change detection, rendering, publication, browser delivery and PDF compilation.

The performance, automatic publication, target snapshot, watcher, snapshot, repository, gateway and architecture run passed 140 tests. A second overlapping run covering settings, materialization, generated content, block defaults, automatic publication and performance passed 105 tests. After tightening resource consistency and the settings entry limit, the focused run passed 46 tests including two successive automatic HTML and PDF updates. Architecture, protected file checksums and strict change validation passed.

### 2026-12-22 – Media reuse under cache pressure

The selected lecture included video and SVG labels. Its two template captures accounted for 8.19 and 7.03 MiB, its converted media for 22.14 and 5.19 MiB, and its complete builds for 35.39 and 25.60 MiB of cache charges. The original 64 MiB least-recently-used cache discarded the reusable products during sequential builds.

A local replay used two independent caches with the same temporary derivative store, clock, metadata and implementation. One cache reproduced the original eviction order. The other evicted complete automatic builds first. After warming both, the replay appended one character in memory per edit and alternated which cache ran first across six pairs. Both target fingerprints matched in every pair. The original policy invoked media processing twice per edit. The revised policy avoided all twelve calls and overlapped verification with rendering. Median combined build time fell from 1.651 to 1.249 seconds. The regression suite ran concurrently. These observations exclude preparation, publication, PDF compilation and browser display.

The performance, automatic publication, SVG, media rendering and architecture run passed 98 tests and two subtests. The new tests cover cache pressure and a tool change during rendering that prevents build reuse on retry. Architecture checks, protected file checksums and strict change validation passed.

### 2026-12-22 – Shared graph checks and warm publication

Six alternating local comparisons appended one character per edit in memory. Separate preparation used four host checks and took a median 0.775 seconds. The shared pass used two and took 0.533 seconds. Both plans, reports and snapshot fingerprints matched in each pair. The host graph was read only.

Two subsequent automatic exports to temporary output reached the Presentation callback in 3.080 and 2.672 seconds from export start. Presentation publication took 1.29 and 0.96 seconds, including four host checks totaling 0.33 and 0.29 seconds. Both outputs ended fresh. A separate instrumented replay measured 0.82–1.45 seconds for Presentation publication, including 0.096–0.165 seconds for materialization and 0.403–0.644 seconds for commit. Commit includes candidate validation, preparing replacements, installation and live checks. Timings overlap. These samples ran alongside tests and exclude notice latency and browser display.

The regression run passed 149 cases and 14 subtests, including graph switches before asset acquisition, acceptance and installation, both empty and populated asset selections, real automatic HTML and PDF updates, cancellation, recovery and architecture checks. Two existing multiprocessing tests emitted four Python warnings about forking a multithreaded process. Strict change validation, architecture and protected file checksums passed.

### 2026-12-22 – Text edits detected by periodic scans

The 17:34 desktop log reported a 2.27 second full scan followed by 2.51 and 0.24 seconds of target metadata acquisition. The old log cannot distinguish polling from reconciliation. The scan had discarded the native row after computing its digest.

A local replay used a simulated previous version of one text row in memory and read the selected publication without modifying Logseq. The repeated scan took 0.429 seconds. Applying its candidate made zero additional gateway requests. Both updated entity maps and metadata fingerprints matched independent captures. This sample measures the scan and snapshot update only.

The automatic publication test exercised a periodic edit between two hinted edits. All three produced changed HTML and PDF files without another target capture. Tests covered changes to membership, assets and sources, a notice gap and a continuity break during a scan. The watcher, snapshot, target snapshot, gateway, repository, focused publication and architecture run passed 83 tests and 16 subtests.

### 2026-12-22 – Periodic scan diagnostics

The 17:59 log identified a periodic scan without a confirmed candidate. It did not record the rejection reason. The local desktop process started in the preview checkout after the scan change. Logseq reported the Lecturer plugin enabled and the loopback notice port was listening. These observations cannot establish delivery for a particular edit.

The watcher and focused automatic publication run passed 17 tests. Assertions cover changed files, multiple rows and a revision change during a scan with one prior notice batch. The plugin change-notice test file passed. No plugin code changed.

### 2026-12-22 – Time to Presentation availability

The 18:07 log reported 6.65 seconds for export. The main preparation, build and publication intervals totaled 4.89 seconds. The old log cannot attribute the remaining 1.76 seconds. The confirmed path previously queried the host during reservation checks and binding in addition to the checks surrounding the asset pass.

Two simulated single-character edits in temporary Direct Output reached Presentation availability after 2.31 and 1.82 seconds from export start. Setup took 0.03 and 0.05 seconds, checking outputs and binding took 0.05 and 0.06 seconds, and Document reservation took 0.08 and 0.06 seconds. Both callbacks were empty apart from timing. Both outputs ended fresh after 4.69 and 4.38 seconds. These samples exclude notice detection, desktop refresh and browser delivery. They do not measure a controlled before-and-after speedup.

The automatic publication, publisher, target snapshot and architecture run passed 68 tests and two subtests. Three focused tests passed again after preserving the export start across a settings retry. The tests counted two live host checks before publication on the edited fixture and verified that switching graphs after binding prevented materialization and preserved the committed pointer.

### 2026-12-22 – Preview during automatic startup

The 18:25 desktop log showed concurrent exports for the same Lecture, a repeated selection notification and GENERATION_SUPERSEDED. The log did not establish which UI event caused the notification.

The native fixture started Auto Generate, repeated the same selection and requested Preview before releasing the automatic worker. With PDF compilation held, the Preview worker reached the browser-opening adapter exactly once after Presentation publication. It issued no separate export. Releasing compilation produced a PDF and one completed automatic run. This concurrency test replaced the browser adapter. Separate first-Preview tests checked the real loopback server in both publication modes. A late callback from an invalidated output folder could not satisfy the waiter, and disabling Auto Generate released a waiting Preview.

The watcher, opening, UI pipeline, targeted performance and architecture run passed 57 tests and two subtests. Nine additional Tk tests passed for startup, Preview and output folder handling.

### 2026-12-22 – Initial notice and deferred Document rendering

The 18:33 desktop log showed a revision change during polling with one notice batch since startup. It did not capture the first sequence number. A native fixture held a poll after a text edit and delivered a first grouped notice at counter 87. The listener established its cursor, preserved the previous token and scheduled a membership check. The delayed scan and repeated check produced no second change. Counter 89 then requested reconciliation for the missing counter.

Two automatic Direct Output replays of a local publication changed one character in memory per run. Presentation availability took 2.12 and 1.84 seconds from export start. Document builds of 0.59 and 0.55 seconds followed availability. Presentation publication took 0.94 and 0.78 seconds. Both outputs ended fresh after 5.38 and 5.15 seconds. The measurements exclude editor notification, watcher latency and browser display. These are individual samples without a paired timing control.

The watcher, automatic publication, lifecycle, build, publisher, snapshot, startup Preview and architecture run passed 122 cases and two subtests. Existing multiprocessing tests emitted four warnings about forking a multithreaded process. Thirteen additional performance regression cases passed. Coverage includes delayed Document failure and retry, an identical PDF with no recompilation, source diagnostics, host changes, and unchanged installed resources. Strict change validation, architecture and protected file checks passed.

## Background scans and confirmed edits on 2026-12-22

The reported run spent 2.68 of 4.65 seconds before Presentation availability on graph checks. A read-only local test warmed DependencyProbe.capture_rows on a separate worker and alternated the order of four pairs of NativeGateway.assert_current calls. Each call followed a 100 ms delay with or without a newly submitted scan. The isolated checks took 57, 96, 50 and 116 ms. The concurrent checks took 109, 98, 94 and 110 ms. The small sample does not establish the cause of the reported 1.38 second check or measure an end-to-end improvement.

The watcher tests queue a scan during a confirmed edit, exercise a superseded release and observe the scan while the Document is still pending. A controlled clock verifies that a second edit cannot extend the original deadline. The tests simulate export callbacks and do not measure browser display.

## Preparation graph checks on 2026-12-22

The reported 23:00 run spent 1.52 and 1.04 seconds on preparation checks. Eight isolated read-only checks on the local host had median DB type and UUID call durations of 1.75 and 55.85 ms. Eight rotating comparisons of the current UUID query, scalar lookup and narrow pull yielded medians of 55.05, 53.1 and 49.25 ms. The ranges overlapped and the query remains unchanged.

A live smoke test measured a 48 ms UUID call with zero other requests and a 145 ms call with one other request during a dependency scan. This does not reproduce the reported delay or establish its cause. The gateway, paired preparation, confirmed publication and architecture checks passed 43 tests and 14 subtests. The clock-controlled case checks the split and concurrent request count. The publication case verifies both progress messages and unchanged live check counts.

## Concurrent graph checks on 2026-12-22

The 23:13 run reported UUID reads of 1444 and 1110 ms with one shared call in each check. The aggregate count cannot establish which call joined another request. A gateway test delayed a captured response across a graph switch at each of the two calls. The new check rejected the switch before the delayed response was released. Gateway, transport, concurrent read, paired preparation, publication and architecture coverage passed 47 tests and 16 subtests.

Five alternating read-only comparisons started a second check when the first dispatched its UUID query on the local host. With sharing, the second UUID calls took 97, 43, 42, 52 and 52 ms. Independent calls took 47, 53, 51, 51 and 121 ms. Shared calls fell from one to zero in every pair. These samples exclude editing and show no clear latency improvement. Overlap can increase request volume.

## Preview after automatic completion and overlapping polls on 2026-12-22

A separate Preview after a completed automatic export cleared the metadata in the regression test before the fix. The same test now retains the original entry, compares subsequent patched snapshots with full captures and observes invalidation after Preview captures an unobserved change.

The repeated user run measured 1674 and 922 ms for independent UUID queries. Concurrent requests were present but their origin was unknown. A controlled watcher test interrupts an ongoing poll after a confirmed edit, observes the wait, then delivers another edit while the replacement scan completes. Watcher, selected publication, startup Preview and architecture coverage passed 47 tests and two subtests. The tests do not establish an end-to-end speedup.

## Deferred graph verification on 2026-12-22

The ordered automatic path with two updated snapshots made no live identity calls during preparation in the regression case. Publication retained four Presentation and five Document checks. A host switch immediately after the edit, before asset capture or after binding rejected publication before materialization. The prior revision and HTML bytes remained unchanged. The selected publication, preparation, gateway, watcher and architecture tests passed 70 cases and 16 subtests.

A temporary Direct Output replay read the local host and changed one character in memory per warm run. The initial Presentation took 31.88 seconds. Subsequent paired preparation took 0.36 and 0.31 seconds. The Presentation was available 1.61 and 1.28 seconds after export start, and both outputs were fresh after 4.03 and 3.68 seconds. These samples exclude actual editing, notice handling, concurrent polling and browser refresh. They do not measure a controlled before-and-after difference.

## Warm publication on 2026-12-23

The desktop trace reported 2.28 seconds across four Presentation checks. Both conversions ran without reported media reuse. The trace did not identify a cache eviction. A capacity test now verifies that adding a manual build to a full shared cache preserves the media entry. Graph switches during private Presentation staging and PDF compilation rejected installation and preserved the corresponding previous output. The selected publication, cache, rendering and architecture checks passed 33 tests and two subtests.

Two in-memory text edits after an initial temporary export used converted media for both outputs. Presentation availability took 1.50 and 2.23 seconds after export start, including three live checks totaling 0.17 and 0.37 seconds. Both outputs were fresh after 5.30 and 5.99 seconds. The initial Presentation took 40.06 seconds. This replay used the local host without desktop notice handling or browser refresh. It provides no paired estimate of latency savings.

## Manual and automatic verification on 2026-12-23

The desktop now uses independent graph monitoring during Auto Generate. Manual exports check once before installation, pointer replacement or acceptance of unchanged output. A simulated graph change before a missing Lecture error produced the graph change message. An independent watcher thread invalidated the session during an automatic export and prevented commit. The tests exercise failure callbacks and message selection without a live Tk display.

The publication, watcher, error text, gateway, publisher and architecture run passed 112 tests and 16 subtests. Two overlapping focused runs after the final gateway changes passed 12 tests and 19 tests with 14 subtests respectively. They included manual and automatic request counts, history rejection and Preview integration.

The local gateway recorded zero standalone identity requests in an initial automatic export and two in-memory edits using temporary output directories. The initial Presentation took 36.17 seconds. The two updates made the Presentation available after 2.39 and 2.27 seconds, with both outputs fresh after 6.01 and 5.99 seconds. The replay excludes desktop notification, concurrent monitoring and browser rendering. It establishes request counts rather than a controlled speed comparison.

## Deferred Document preparation on 2026-12-23

Five alternating local read-only lookups of the selected Publication root took a median of 54 ms through the current notice query and 128 ms through Editor.getBlock. The stable rows differed. This comparison does not represent every text block. The plugin continues to send content-free hints.

The boundary, automatic snapshot, paired preparation, Tk, UI pipeline, target snapshot and architecture checks passed 46 cases and two subtests. Watcher, UI queue, deferred Document failure and recovery, unchanged PDF and Preview tests passed 29 cases. The queue test verifies order and thread separation with a controlled scheduler. It does not measure Tk latency.

A temporary local replay took 51.76 seconds to first Presentation. Two edits in memory took 0.21 and 0.25 seconds to prepare the Presentation. It became available 2.16 and 2.39 seconds after export start, before Document preparation of 0.34 and 0.20 seconds. Both outputs were fresh at 6.77 and 6.12 seconds. The replay excludes the notice lookup, worker delay and browser display. It demonstrates ordering without establishing an end-to-end speedup.

## Monitored template reuse on 2026-12-24

A native fixture export added a Slide to the outline after an initial automatic build. The next export included the new Slide in HTML and produced a fresh Document while catalog discovery, composition resolution and template file recapture were configured to fail if invoked. A separate copy of the public catalog demonstrated a changed fingerprint after editing presentation.html, a fresh capture under strict verification and rejection of an invalid manifest. Worker tests distinguish template changes from page revisions and exercise loss and restoration of monitor coverage.

The first focused run passed 72 cases and six subtests. An overlapping run after the resource cache recovery and catalog retention changes passed 28 cases and four subtests. These checks demonstrate reuse and invalidation. The reported 0.89 second Presentation availability predates this change and does not measure its effect.

## First template observation on 2026-12-24

The reported edit took 1.54 seconds from export start to Presentation availability. The log showed 0.02 seconds for Presentation template capture and 0.33 seconds for export setup. The log alone does not establish why monitored reuse was absent or which part of setup took that time.

A fixture completed the first observation during Publication acquisition. A second variant supplied it before the worker started. In both cases the next automatic export rendered a new Slide and reported monitored resource reuse for both outputs with catalog discovery, design revalidation and resource capture blocked. The worker test also read an unavailable observation without waiting and rejected the replacement session after a restart. The automatic text edit test checked the setup breakdown before publication.

The watcher cases passed in the first run. Two new fixture variants initially failed because the test registered its callback outside the export's progress scope. After passing the callback directly to the export, the overlapping performance, automatic publication, target snapshot and architecture run passed 33 cases and two subtests. These tests establish reuse and reporting. They do not measure desktop or browser latency.

## Direct publication and periodic scans on 2026-12-24

The desktop log reported a periodic scan of 0.84 seconds, a confirmed edit, template reuse for both outputs and Presentation availability 2.04 seconds after export start. Materialization occupied 0.28 seconds of the 1.25 seconds spent publishing the Presentation. The original measurements do not identify the remaining phases or establish whether a notice for that edit arrived.

A local profile of the automatic publication fixture showed repeated parent enumeration when selecting rollback copies. In an isolated comparison with 200 owned files spread over ten asset directories, the median of seven selections for one touched file fell from 3.53 to 0.26 ms. For ten touched files it fell from 49.08 to 0.49 ms. Both algorithms selected the same paths. This comparison excludes file operations, rendering, preview delivery and Logseq.

The fixture reported one installed Presentation file and two installed Document files for each of three confirmed edits. It exercised both notices and periodic detection. The measurements count installed files, including replacements, and exclude staging writes. The phase times include their nested steps.

Current build, lifecycle, explicit location, publisher, ownership, watcher and architecture tests passed 116 cases and two subtests. The automatic publication suite passed 26 cases. An overlapping 23 cases passed after the cleanup and file count wording changes, including interrupted installation, cancellation, staging reuse and confirmed edits. No installed desktop timing was recorded for the revised code.

## Automatic updates across reconnects on 2026-12-24

The recorded initial job and two later Presentation jobs used three different connection epochs for one Publication. Both notices confirmed one row. The subsequent exports read publication settings in 2.84 and 3.38 seconds and reported Presentation availability after 11.86 and 11.19 seconds. The receipts do not identify the cause of the session changes.

The native fixture reconnected twice. After each reconnect, two unchanged polls together acquired exactly two target snapshots. Each following text edit updated both outputs with foreground header and snapshot acquisition blocked. A third edit before an idle poll required fresh acquisition and produced the edited HTML. Changed metadata and a concurrent cache clear prevented restoration. A delayed timeout left the newer session connected. A gateway timeout retained its error code and method for diagnostics.

The watcher, repository, schema, publication and architecture run passed 59 cases and four subtests. The overlapping final gateway and automatic publication run passed 22 cases and 14 subtests. These tests establish the recovery conditions and fallback. They do not measure installed latency or establish the original disconnect cause.

## Priority during notice confirmation on 2026-12-24

The desktop run at 13:32:31 reported 2.37 seconds reading one candidate in a 2.38 second change check. Both targets reused snapshots. Presentation availability followed 2.35 seconds after export start, and Document compilation began later. Four separate read-only calls through NativeGateway.confirm_blocks for the selected Publication root took 63, 131, 67 and 154 ms. Those calls did not reproduce an editor transaction or identify the cause of the slower read.

A controlled overlapping scan observed cancellation before the notice query was dispatched. The replacement waited through confirmation and was protected from a second edit. Other tests covered an unchanged hint, a simulated wait expiry, a gateway timeout and overlapping gateway request counts. The watcher, gateway, automatic publication and architecture run passed 70 cases and 16 subtests. The strict change check, protected baseline comparison and architecture check also passed. No installed edit latency was measured after the scheduling change.

## Direct Output from cache objects on 2026-12-24

The installed 13:43:23 run reported a 0.35 second notice check, Presentation availability 1.62 seconds after export start and 0.77 seconds for direct publication. The writer replaced one file. This measurement predates the object reference change.

A local fixture with three confirmed edits reported Presentation staging times of 0.02, 0.02 and 0.04 seconds before the final directory identity checks were added. The fixture and installed workload differ. These figures do not establish an installed speedup.

The final regression runs passed 90 cases and two subtests for Current build, explicit locations, Generation publication, ownership, materialization and architecture, and 26 cases for lifecycle, automatic publication and HTTP Preview. The automatic fixture verified that each phase referenced the complete file set with an empty private output tree, repaired a missing object and damaged installed asset, and left regular, independent installed files. Negative controls rejected missing, altered or external objects, a redirected object directory, a shadow file and a file used as a parent. The prior output remained readable. Cancellation, recovery and delivery tests passed.

## Repeated file checks on 2026-12-24

The installed 14:01:44 run reported a 0.44 second change check, Presentation availability 1.26 seconds after export start, and 0.53 seconds for direct Presentation publication. Document replacement preparation took 0.70 seconds. The recording did not separate comparison from copying and synchronizing.

For the same three text edits in the automatic publication fixture, instrumentation counted calls to filesystem.open_regular on cache objects and Path.lstat under builds during each direct publication. The Presentation counts went from 273 opens and 1,591 status calls to one open and 713 status calls per edit. Document counts went from 291 and 1,630 to 81 and 753. These counts cover the instrumented calls only. They do not measure installed latency or all filesystem activity.

The writer, publisher, materialization, ownership and architecture checks passed 91 cases and two subtests. The lifecycle, automatic publication, repair, large model and HTTP Preview checks passed 30 cases. Negative controls rejected writable cache objects, same-size changes with a restored modification time, missing objects and replacement of a checked directory by a symlink or another directory. Strict verification still opened the file.
## One live tool query for reused media on 2026-12-24

The reported 14:16:11 run spent 0.35 seconds detecting an edit and made the Presentation available 1.11 seconds after export start. Initial tool identification took 0.10 seconds for the Presentation and 0.20 seconds for the Document. The waits after rendering added another 0.06 and 0.17 seconds. The recording did not identify individual executables.

A local comparison used the native target fixture, a generated 32 by 32 pixel video, system FFmpeg, two independent build caches and one export clock. After a priming build, each of eight successive one-character edits ran in alternating order with and without an extra synchronous call to NativeMediaProcessor.tool_descriptors before the revised build. This control isolates the redundant probe. Both variants used the new scheduling. Median Presentation build times were 195 and 97 ms respectively. Document medians were 165 and 91 ms. All paired payloads and desired fingerprints matched. The comparison excludes acquisition, preparation, publication, PDF compilation and browser display.

From apps/lecturer-app, `.venv/bin/python -m pytest -q tests/native/test_performance.py tests/native/test_automatic_publication.py tests/native/test_media_rendering.py tests/native/test_media_sizing.py tests/native/test_svg_pdf.py ../../scripts/tests/test_architecture.py` passed 141 tests and two subtests. The subprocess fixture counts version calls for both targets and covers a changed executable and removal on a complete build hit. The rendering test coordinates a tool change with rendering, rejects a second change during conversion and verifies cancellation before cache admission. Architecture and strict change validation passed. Protected checksums matched.

## Busy change notification port on 2026-12-24

The 14:49:19 trace recorded a 3.09 second full scan and zero notice batches since monitoring began. Two desktop processes were running from the same checkout. The earlier process owned the loopback listener on port 12316. The previous adapter stopped listening after one failed bind. The inspection did not establish the time between the edit and the start of the scan.

From apps/lecturer-app, `.venv/bin/python -m pytest -q tests/native/test_watcher.py tests/native/test_publish_page.py::test_auto_generate_switch_states_its_status_in_text ../../scripts/tests/test_architecture.py` passed 53 tests and two subtests. A real occupied loopback port kept the monitoring worker polling. After release the waiting listener accepted an empty POST without another generation or a watcher restart. Another test stopped the listener while it waited for the port. The Tk switch test covered the polling label. The occupied port tests used temporary ports and did not stop either running desktop process.

## Snapshot reuse after an interrupted observation on 2026-12-24

The 21:36:57 trace recorded a 1.91 second notice read, four overlapping gateway requests, a 0.20 second worker wait and Presentation availability 6.27 seconds after export start. A revision mismatch led to 3.12 and 0.71 seconds of native snapshot reads. The trace did not identify what invalidated the previous observation or how much time the other requests added.

From apps/lecturer-app, `.venv/bin/python -m pytest -q tests/native/test_watcher.py tests/native/test_automatic_publication.py::test_confirmed_text_edit_reuses_both_committed_snapshots tests/native/test_automatic_publication.py::test_idle_poll_reacquires_snapshots_after_each_reconnect tests/native/test_automatic_publication.py::test_reconnect_never_restores_changed_or_superseded_metadata tests/native/test_snapshot.py ../../scripts/tests/test_architecture.py tests/native/test_automatic_publication.py::test_edit_during_pdf_replays_only_confirmed_rows_from_last_commit tests/native/test_automatic_publication.py::test_cancelled_compilation_cannot_replace_the_pdf tests/native/test_automatic_publication.py::test_document_preparation_failure_after_confirmed_edit_retains_pdf tests/native/test_performance.py::test_text_target_rechecks_graph_before_acceptance` passed 80 tests and two subtests. The automatic publication fixture sent an unmatched notice, completed an unchanged dependency scan and edited one tracked block. Both outputs avoided full capture during the export. Their saved entities and fingerprints matched fresh acquisition. A scan already underway at interruption could not supply proof. A change found during reconciliation or a skipped edit without an adjacent worker observation required full acquisition. The worker test recorded an active earlier run during cancellation.

The next recording showed changes during two consecutive runs. The 21:44:36 run had finished materializing PDF output files when the new run appeared at 21:44:40. A further edit arrived while the replacement was preparing the Document. Both replacement runs reported an active predecessor and a revision mismatch. A separate successful reuse at 21:44:22 still spent 4.13 seconds reading from Logseq. This work does not reduce that query time.

The worker integration test triggered edits at PDF materialization and the following Document preparation. It observed replay of two and then three confirmed edits without a full snapshot read. The original PDF and metadata pair remained current until the final run replaced them. The final HTML contained all edits. Both fresh targets matched independent native acquisition. Negative controls rejected missing tokens, missing edits and nonadjacent revisions. These fixture tests do not measure installed latency.

## Concurrent change detection on 2026-12-24

From apps/lecturer-app, `.venv/bin/python -m pytest -q tests/native/test_gateway.py tests/native/test_repository.py tests/native/test_watcher.py tests/native/test_performance.py::test_combined_lookup_reads_current_membership_and_preserves_fingerprint tests/native/test_performance.py::test_probe_budget_no_export_work_and_invalid_dependency_repair tests/native/test_automatic_publication.py::test_confirmed_text_edit_reuses_both_committed_snapshots tests/native/test_automatic_publication.py::test_edit_during_pdf_replays_only_confirmed_rows_from_last_commit ../../scripts/tests/test_architecture.py tests/native/test_ui_pipeline.py tests/native/test_automatic_publication.py::test_idle_poll_reacquires_snapshots_after_each_reconnect tests/native/test_performance.py::test_selection_loads_schema_once_and_stays_within_budget tests/native/test_snapshot.py` passed 111 tests and 18 subtests. The gateway fixture held the notice response until the connection indicator joined it. A manual check and an expired observation each required two separate requests. Cancellation and reconnection prevented reuse. Repository and watcher tests covered changing membership, additional lookups and graph identity. The architecture check reported no new violations.

A read-only comparison on Logseq 2.0.4 used the same 185-block Publication throughout each run. After an initial dependency capture, eight pairs alternated the order of the normal read pass with separate graph checks and the combined dependency query. All captures equalled the original dependency state. Each pair used five HTTP requests versus one. Median scan times were 749 and 461 ms with other tests running. A second eight-pair run after the tests measured 680 and 483 ms. The latter combined scans ranged from 417 to 530 ms. The initial capture without a lookup plan still took 4.81 seconds in that run.

A separate eight-pair comparison started the periodic connection check as a single-block query entered the transport. Independent checks added two concurrent requests every time. The indicator using the observation added none. The respective median block reads took 134 and 118 ms with overlapping ranges. This experiment did not reproduce the 4.13 second notice read or establish its cause. A request already in progress inside Logseq may still delay another query.

From apps/lecturer-plugin, `node tests/e2e/measure-preview.mjs --notices --default-poll --profile-slides` used the installed wheel, a disposable Logseq 2.0.2 graph, Chromium and PDF output. The first setup with an editable installation also on the interpreter path failed during compiler resource loading. The dependency-only interpreter in the updated test guide resolved this. After one priming edit, all ten measured edits reached the notice thread. Each had matching SDK readback, visible changed slide text, two commits and a changed PDF. No export worker HTTP calls were recorded. Median desktop change check time was 95 ms. From the SDK write, median detection was 270 ms, median visibility after two animation frames was 1443 ms and median completion was 3027 ms. Visibility ranged from 1011 to 1657 ms. These timings describe a two-slide fixture with sequential edits, not a latency guarantee for the larger Publication. The separate `node tests/e2e/measure-preview.mjs --profile-reads --smoke` run recorded one logical poll query and zero settings and Presentation queries for the measured HTML edit.

## Compiler startup on 2026-12-25

At 13:03 the initial automatic export reported 3.19 seconds for exporter information and compiler loading and 13.20 seconds to Presentation availability. The next edit took 0.60 seconds for the notice check and 0.75 seconds from export start to availability. No other gateway requests overlapped that check. The first combined timing does not isolate font discovery.

Six alternating pairs of fresh processes evaluating the pinned version expression with the Typst binding defaults and with system font discovery disabled gave median evaluation durations of 222 and 5 ms. A subsequent worker test timed out during severe host memory pressure. After pressure subsided, eight alternating pairs launched the isolated Python compiler worker entry point with the same two-page text and math fixture, packaged fonts and fixed UTC timestamp. A test wrapper forwarded either the old default arguments or the new font options to the real Typst evaluation. Median process times were 544 and 266 ms, including startup. All 16 PDFs matched the original 11,857-byte output byte for byte. The first default worker took 3.27 seconds. The fixture cannot predict total export times for other Publications or attribute the full initial delay to font discovery.

From apps/lecturer-app, `.venv/bin/python -m pytest -q tests/native/test_performance.py::test_compiler_version_skips_system_fonts_and_checks_the_runtime tests/native/test_performance.py::test_default_export_does_not_scan_application_files tests/native/test_performance.py::test_export_constants_are_read_once_per_job_and_refreshed_on_next_job tests/native/test_document_renderer.py tests/native/test_theme_fonts.py tests/native/test_automatic_publication.py::test_confirmed_text_edit_reuses_both_committed_snapshots ../../scripts/tests/test_architecture.py` passed 67 tests and two subtests. The cold probe test uses the real pinned binding and separately checks rejection of an incompatible runtime. The change leaves font selection for rendering, version requirements and user procedures unchanged.

## Staging generated files on 2026-12-25

At 13:38:12 the notice check took 0.52 seconds and the Presentation was available 1.37 seconds after export start. Direct publication took 0.69 seconds, including 0.35 seconds in staging and 0.01 seconds in its nested materialization step. The earlier 13:04:01 edit took 0.60 and 0.75 seconds respectively for detection and availability after export start. The logs do not measure browser paint. The PDF compilation times were 0.82 and 1.24 seconds respectively.

Before the change, six successive text edits in the automatic publication fixture took a median 58 ms to stage the Presentation. CompositionSnapshot.with_generated took 11 ms within that time. The fixture did not reproduce the observed 350 ms. For ten alternating pairs at each input size, the isolated in-memory comparison computed the desired media digest and applied the generated files to an empty snapshot with changing HTML. The baseline computed the media digest from bytes in each operation. The candidate reused a GeneratedFile from before the edit. The resulting digests and complete snapshots matched for every pair. Median durations were 1.09 and 0.02 ms for 1 MiB and 33.53 and 0.02 ms for 32 MiB respectively. This comparison excludes the initial conversion, disk verification and the rest of the export.

From apps/lecturer-app, `.venv/bin/python -m pytest -q tests/native/test_materialization.py tests/native/test_performance.py::test_warm_media_verifies_once_and_rejects_stale_builds tests/native/test_automatic_publication.py tests/native/test_performance.py::test_changed_source_assets_and_renderer_invalidate_cached_targets tests/native/test_performance.py::test_direct_export_reuses_verified_model_and_repairs_a_restored_mtime tests/native/test_performance.py::test_warm_render_joins_tool_verification_before_acceptance ../../scripts/tests/test_architecture.py` passed 72 tests and two subtests for the digest change. The tests compared raw and precomputed inputs, rejected mutable data, checked media reuse for both targets and exercised tool changes and file repair. After the timing change, `.venv/bin/python -m pytest -q tests/native/test_automatic_publication.py::test_confirmed_text_edit_reuses_both_committed_snapshots tests/native/test_automatic_publication.py::test_warm_direct_output_skips_staging_tree_and_repairs_assets tests/native/test_automatic_publication.py::test_history_checks_graph_once_before_pointer tests/native/test_automatic_publication.py::test_pdf_failure_keeps_slides_and_retry_uses_the_no_op_job` passed four tests including both publication summaries, the PDF failure path and the manual history path. The architecture check, strict change validation, protected snapshot comparison and documentation source check passed.

## Retained files and manifest processing on 2026-12-25

At 15:10:05 the notice check took 0.32 seconds. Presentation availability followed 0.92 seconds after export start. The log attributed 0.13 seconds of Presentation staging and 0.23 seconds of Document staging to retained files and manifest assembly. Those intervals include filesystem work.

A temporary Direct Output fixture used 185 inputs and 61 files per target. After the initial combined publication and one priming change, twelve alternating single-target updates each replaced one file. Median time for retained files and manifest assembly was 11.52 ms before the change and 5.94 ms afterwards. Median candidate validation took 27.22 and 21.42 ms. The full output verified after both runs. These are separate runs with instrumentation, and the longer reported intervals did not recur.

The existing completed build receipt supplied a larger read-only example with 1325 Document inputs and 94 files and 1335 Presentation inputs and 119 files. An in-memory comparison alternated both implementations for twelve pairs after priming. It parsed the retained paths, recreated the dependency records and copied both targets. Median times were 26.35 and 9.19 ms when carrying the Document and 27.68 and 8.71 ms when carrying the Presentation. Eliminating the second target copy when looking up contract hashes reduced that separate operation from roughly 16 ms to 0.02 ms. All resulting target records and contract hashes matched. The comparison excludes disk access, schema validation and browser delivery. No personal build or graph was modified.

From apps/lecturer-app, `.venv/bin/python -m pytest -q tests/native/test_generation_publisher.py tests/native/test_output_lifecycle.py tests/native/test_current_build.py tests/native/test_automatic_publication.py::test_confirmed_text_edit_reuses_both_committed_snapshots tests/native/test_automatic_publication.py::test_warm_retention_checks_versions_and_repairs_same_size_damage tests/native/test_automatic_publication.py::test_warm_retention_rechecks_parent_identity_after_batch tests/native/test_automatic_publication.py::test_warm_direct_output_skips_staging_tree_and_repairs_assets tests/native/test_automatic_publication.py::test_repeated_manifest_validation_rejects_changed_records tests/native/test_snapshot.py ../../scripts/tests/test_architecture.py` passed 116 tests and two subtests. The tests covered rejection of a mismatched contract without rebuilding the manifest, exact PDF suffix boundaries, long whitespace prefixes in HTML, malformed relative paths, retained file damage and directory replacement. The protected snapshot, architecture check, strict change validation and documentation source check passed.

## SDK block delivery investigation on 2026-12-25

This was a feasibility experiment. The production plugin still sends only wakeups. The desktop still confirms rows through its own Logseq connection.

From apps/lecturer-plugin, two temporary `node --input-type=module` probes used the repository's `tests/e2e/runtime.mjs` withHost helper, initializeGraph and ensureLayoutSchema. Each ran in a separate disposable profile of the pinned Logseq DB 2.0.2 host. The test intercepted the loopback notice route locally. It created a Publication with two Slides and ordinary children. In the first run, ten sequential Editor.updateBlock calls each produced a matching DB.onChanged block with the correct ID, UUID and title. None of the event objects was a complete native row. The subsequent property control timed out because the probe supplied an array to a single-valued layout property. The second probe used a scalar entity ID and completed all controls.

For each of ten single-block edits in the second run, start with the previous native row. Set title, content and full-title to the event title and updated-at to updatedAt. Compare the entire result with the desktop's DataScript query for the block UUID and graph marker over the isolated HTTP API. All ten reconstructed rows matched. Parent and page IDs agreed, but the SDK expanded those relationships and omitted content and full-title. The callback also initiated the same query through the plugin SDK. All ten SDK results matched the later HTTP row and graph identity. The SDK query took a median 66 ms. The HTTP comparison took 183 ms. The requests occurred at different times after the edit, so the difference does not measure a transport speedup.

Text reconstruction also matched a multiline edit and edits of a Slide with and without a layout. It missed the layout property and refs after a property change, parent and order after a move, and refs after inserting a block reference. Five consecutive writes produced five callbacks. The final row after replacing a reference with plain text still required removing refs from the previous row. Deletion supplied a deleted UUID and no matching row. The absence of transaction datoms did not distinguish plain edits from structural changes.

These results apply to SDK edits in the pinned test host. They do not establish completeness for typing in the editor, other Logseq releases, graph switches, lost events or production latency. A possible next experiment would compare a full plugin-side query with the normal desktop read for tracked blocks, initially without using that result to publish. A content-bearing channel would require authenticated session and graph binding, selection filtering and a fallback for incomplete or discontinuous delivery. The current content-free listener does not provide that channel.

### Insertion, tag and property controls on 2026-12-25

A follow-up temporary `node --input-type=module` probe from apps/lecturer-plugin used the same isolated Electron harness, host version and layout fixture. The probe compared the affected page and Slide tag before and after each SDK operation, ignoring creation and update timestamps. For each of nine operations, a separate SDK query for the affected UUID and graph marker matched the corresponding native HTTP row and graph identity. The single-row SDK reads after the changes settled took 54 to 142 ms. These are individual samples, not end-to-end update timings.

Appending a child, inserting a sibling before another block and adding a first nested child each produced one callback containing the new row and its parent. The new ID, title, parent ID, page ID and order matched the native result. No previously known row in the comparison changed its non-time fields in these cases. Creating a Slide with separate insertBlock and addBlockTag calls produced two callbacks. Adding a tag to an existing block changed its tags and references. Setting, changing and clearing a Slide layout affected the property, and setting or clearing it also changed references. Assigning the layout property to the Slide tag itself produced one callback covering five blocks and changed the tag's class properties and references.

These controls support investigating a scoped native read for new children and property values. They do not prove that the desktop can already apply structural changes incrementally. A change to a tag definition can affect multiple blocks and needs a separate schema and impact check. The experiment used SDK calls, not keyboard splits, bulk pastes or concurrent structural changes.

### Paired observations on 2026-12-25

The isolated Linux host ran Logseq 2.0.2 with plugin 69e009b190c0984f, Chromium 149.0.7827.55, Python 3.13.18 and Typst 0.15.0. The installed 0.10.0 wheel with the competing scan changes had SHA-256 309a1fc1fc3e84ca36f6f174b043300cc26fd99c1fbbb56e2022a1a2afbff025. Use the installed environment in the native harness guide. The test driver shares the isolated profile's home and uses port 22316.

From apps/lecturer-plugin, `node tests/e2e/measure-preview.mjs --notices --default-poll --profile-slides` passed one priming edit and ten measured edits. Nine edits used paired text and one was detected by the regular scan. The paired desktop check, including the offer and delivery, took a median 21.4 ms. Across all ten edits the median time from SDK write to detection was 126.5 ms, worker start 199.5 ms, visible Preview 1,019 ms (570 to 1,566 ms) and completion 1,901.5 ms. The worker issued zero HTTP requests during those exports. Plugin graph discovery and background polling are outside that count.

Run `node tests/e2e/measure-preview.mjs --notices --notice-outline --profile-slides --smoke` and repeat with --default-poll. The first run used the preceding wheel 81edc6adcefb5d31401035232ed9b9fe7d9734523a0c4ab2b7dabbbde2ac3ebf and a 60-second poll. All three structural operations used plugin rows. The desktop check took 206 ms for an inserted paragraph, 55 ms for a Slide layout and 197 ms for a new Slide. In the 200 ms poll run the scan won for the paragraph and layout. The plugin supplied the new Slide. Both projections were rebuilt from the outline for all six changes. Each change completed two commits without export-worker HTTP.

An earlier assertion required new PDF bytes for a layout-only edit. The driver now checks HTML replacement and a fresh Document, allowing an unchanged PDF for that case. An earlier two-step Slide insertion caused three commits. The plugin now allows 150 ms for an immediate tag assignment. This heuristic does not guarantee a single update for slower independent writes. The checks cover a small SDK fixture, not interactive typing, bulk edits, other host versions or the personal graph.

From apps/lecturer-app, `.venv/bin/python -m pytest -q tests/native/test_paired_updates.py tests/native/test_watcher.py tests/native/test_automatic_publication.py tests/native/test_snapshot.py tests/native/test_target_snapshot.py ../../scripts/tests/test_architecture.py` passed 114 tests and two subtests. After adding two more controls for stream gaps and late observations, all seven tests in test_paired_updates.py passed. They compare both native projections with fresh snapshots and exercise schema refresh, listener authentication, replay rejection, moves, polling and overlapping changes. From apps/lecturer-plugin, `npm run build`, `npm test` (643 tests) and `npm run check:build` passed. The source architecture check, strict change validation, local documentation source check, whitespace check and protected path comparison passed. No baseline integration or deployment was performed.

### Grouped insertion on 2026-12-25

The reported sequence showed a grouped check of ten known candidates confirming four changes. The first export published HTML and entered PDF compilation. A separate scan reported one change while that job was active. Its successor read both snapshots again and replaced zero Presentation files. The log does not identify individual rows or prove the fifth change was already present when the four were read.

From apps/lecturer-plugin, `node tests/e2e/measure-preview.mjs --notices --notice-batch --profile-slides --smoke` passed in the isolated Logseq 2.0.2 host using plugin 69e009b190c0984f and installed wheel SHA-256 edbfc7603ec6a3c4a0d3786de6c1b6df12bde143c11048ad53456f982948c15e. The harness controlled offer timing to group the SDK writes and force legacy hints. It inserted a Slide and moved four paragraphs under it. A single scan confirmed five changed blocks. The desktop reported two replanned projections and zero export-worker HTTP requests. The driver checked one Presentation and one Document commit, changed PDF bytes and the grouped Slide text in Chromium. The detecting check took 309 ms and the Presentation committed 510 ms after worker start. These phases exclude the earlier SDK writes and the deliberate hold. This is a functional control, not an end-to-end benchmark.

From apps/lecturer-app, run `.venv/bin/python -m pytest -q tests/native/test_paired_updates.py tests/native/test_watcher.py ../../scripts/tests/test_architecture.py tests/native/test_automatic_publication.py`. The two complementary selections `-k "not reconnect and not failure"` and `-k "reconnect or failure"` passed 87 and six tests respectively, plus two subtests. The native fixture checks both projections against fresh captures and rejects stale secondary hashes, changed roots and deletions. The architecture graph, strict change validation, local documentation source check, whitespace check and protected path comparison passed.

### Editor responsiveness on 2026-12-25

The report showed a completed unchanged Preview followed several minutes later by a failed automatic update. The notice check took 190 ms and the interval to worker start was 10.74 seconds. A full scan had failed. A fallback identifier and NATIVE_NOT_CONNECTED are consistent with a lost session during the catalog lookup. The report cannot establish the exact time spent there or why the session ended.

An isolated Logseq 2.0.2 host loaded ten Slides with four children each and a minimal layout schema. For each configuration the probe tagged an empty block, inserted a child and nested paragraph, then edited the child. Writes were separated by 230 ms after each SDK response. The plugin stayed loaded. Desktop notification requests received an empty response and no desktop export ran. The probe recorded these SDK round trips in milliseconds for builds 69e009b190c0984f and 2912fe81bd3d630f.

| Enabled features in order | Earlier child | Updated child | Earlier nested paragraph | Updated nested paragraph |
| --- | ---: | ---: | ---: | ---: |
| None of the three | 702 | 453 | 539 | 431 |
| Controls, styles and native authoring | 1456 | 905 | 556 | 551 |
| Controls only | 1318 | 875 | 514 | 598 |
| Styles only | 438 | 518 | 484 | 434 |
| Controls, styles and native authoring | 1149 | 430 | 650 | 787 |
| None of the three | 497 | 412 | 589 | 424 |

Inline controls contributed to child insertion latency in this sample. The nested write varied in both directions. All observed host frame gaps stayed below 100 ms. The SDK measurements do not establish interactive typing latency, performance with the full authoring schema, the effect of battery power or the cause of the disconnection. The graph grew between samples. These small batches do not define a performance threshold.

The comparison is reproducible with `LOGSEQ_E2E_PROFILE=editor-$(date +%s) node tests/e2e/measure-editor.mjs` from apps/lecturer-plugin using a fresh profile for each build. Rebuild the plugin before testing. The initial paired runs used the inline version of this driver. The saved version adds checks for host frames and the resulting control count.

The saved driver passed all six configurations on the updated build while the desktop tests ran separately on the same machine. In the order above, child insertion took 534, 852, 1,447, 507, 908 and 556 ms. The nested write took 613, 850, 518, 414, 709 and 608 ms. The longest frame gap was 121 ms in the final configuration with all three features off. Controls alone can still incur substantial latency.

From apps/lecturer-plugin, `npm run build`, `npm test` (646 tests) and `npm run check:build` passed. From apps/lecturer-app, `.venv/bin/python -m pytest -q tests/native/test_watcher.py tests/native/test_ui_pipeline.py tests/native/test_gateway.py tests/native/test_paired_updates.py tests/native/test_automatic_publication.py ../../scripts/tests/test_architecture.py --tb=short` passed 122 tests and 16 subtests. The checks cover local label lookup, a new gateway session followed by a stable scan, one retry, supersession, graph mismatch and stale output prevention. The architecture graph, strict change validation, local documentation source check, whitespace check and protected path comparison passed. The desktop disconnect was exercised through fixtures. No personal graph or power setting was changed.

### Single indent and Preview recovery on 2026-12-25

The settings read exceeded the eight-second request timeout at 18:19:48. Preview attempted another export two seconds later without an active connection. A later automatic export committed at 18:20:34. The indent report at 18:22:24 showed one changed row in a lookup of four blocks. The desktop sent that row to the plain text path and acquired both projections again. The log does not identify the cause of the earlier timeout.

From apps/lecturer-app, `.venv/bin/python -m pytest -q tests/native/test_watcher.py tests/native/test_paired_updates.py tests/native/test_ui_pipeline.py tests/native/test_gateway.py tests/native/test_presentation_opening.py ../../scripts/tests/test_architecture.py` passed 105 tests and 16 subtests. The additional selection `tests/native/test_performance.py -k first_preview` passed three tests. The native fixture compares fingerprints, children and Slide references for both outputs against independent acquisition after a move. The single-row lookup, paired row and scan all issued one change callback. Negative controls cover unknown destinations, cycles, page mismatch, sibling collisions, mixed edits and text packets. A simulated timeout checks Preview joining a matching recovery export and a separate test checks expiry without dropping the pending update.

The first installed run stopped before the move because the development interpreter exposed two Typst package roots. The documented dependency-only interpreter resolved the test setup failure. From apps/lecturer-plugin, `node tests/e2e/measure-preview.mjs --notices --notice-indent --profile-slides --smoke` passed on Logseq 2.0.2 with plugin 2912fe81bd3d630f and installed wheel SHA-256 f57cdaa40dec20109d7398e0b527fa5ef0f93d1b3a5e6c15257dad96f6a07ee2. The isolated graph used a 60-second poll to exercise the notice path. An SDK move placed an existing sibling under the preceding Slide. The notice checked three candidate blocks in 110 ms. Both outputs used the observed outline. The export worker made zero HTTP requests after confirmation and committed the Presentation 501 ms after worker start. The export finished in 2,015 ms. The driver verified placement in Chromium, two commits and a fresh PDF with changed bytes. The sample excludes keyboard latency and does not establish performance on the reported graph. The architecture graph, strict change validation, local documentation source check, whitespace check and protected path comparison passed.

### Concurrent desktop watchers on 2026-12-25

The reported failures occurred between 18:49:20 and 18:49:37. Two desktop processes were running from the same checkout. Local job receipts show one host session superseded twice while a second session cancelled intermediate work and committed both outputs. A receipt proves job state, not the exact edits included in it. The check did not stop either process or modify its output.

From apps/lecturer-app, `.venv/bin/python -m pytest -q tests/native/test_watcher.py tests/native/test_ui_pipeline.py tests/native/test_paired_updates.py tests/native/test_generation_publisher.py::test_cancelled_superseded_or_old_session_job_cannot_commit_or_emit_event tests/native/test_automatic_publication.py::test_edit_during_pdf_replays_only_confirmed_rows_from_last_commit tests/native/test_performance.py::test_first_preview_joins_auto_start_and_opens_before_pdf ../../scripts/tests/test_architecture.py --tb=short` passed 85 tests and two subtests. A separate process held the real filesystem lock and exited without cleanup. Checks covered overlapping and independent selections, rollback after a partially acquired group, different artifact roots, release after exit, conflict on selection change, and refusal before a duplicate monitor starts. Existing tests also checked supersession at commit, edits during PDF work, single-block moves and Preview joining startup. The desktop orchestration test substitutes the actual export and monitor start calls. No test assigns a latency improvement to the guard.

The architecture graph, strict change validation, whitespace and protected path checks passed. Both configured books built and their local source and HTML checks passed. The Mermaid preprocessor reported a version warning. User guidance covers transferring automatic monitoring between windows. Publication sequence checks remain authoritative for explicit exports.

### Final Auto Generate observation on 2026-12-25

After the restart, the desktop log and local job receipts for 19:00:20 through 19:01:37 showed a single session. The first Preview joined the automatic export, which took 14.04 seconds and left the Lecture unchanged. The next check confirmed an outline change in 0.89 seconds. Its Presentation was ready 2.85 seconds after export start. A further edit arrived while the Document was being published. Its check took 0.21 seconds and it waited 0.29 seconds for the worker. The worker replayed both confirmed edits without a full snapshot read. The second Presentation was ready 2.35 seconds after export start and the combined export completed in 9.90 seconds.

Job receipts confirmed two Presentation commits, cancellation of the first Document job and a final Document commit. Neither update reported a superseded job. These are desktop observations on one Lecture. The timings exclude browser painting and cannot isolate power or background load effects. The automated checks above cover overlap, replay, projection correctness and competing desktop processes.
