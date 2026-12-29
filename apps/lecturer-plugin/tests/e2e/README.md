# Native Logseq extension tests

This package follows the Electron harness in Logseq Lecturer's `tests/e2e`.
It launches the pinned official Logseq 2.0.2 application with its official SDK,
then changes the extension's actual inline Layout selector repeatedly. Each
change must persist in the native DB, unlock the selector within 15 seconds,
and permit the next edit without reloading the page.

## Run

Requires Node 20+, Linux x64 and a graphical display (`DISPLAY`, or Xvfb). In a Wayland session the harness starts the host on that X display: it removes `WAYLAND_DISPLAY` and sets `XDG_SESSION_TYPE=x11` for the child process only, because the pinned host can otherwise wait on the compositor without opening a window. The child process also runs with an English locale (`LANG=en_US.UTF-8`, `LANGUAGE=en_US`), because the harness finds host controls such as **Create db graph** by their English labels.
From the extension root:

```sh
npm run build
npm ci --prefix tests/e2e --ignore-scripts
npm --prefix tests/e2e run prepare:host
npm run test:e2e
```

The initial host download requires network access. `LOGSEQ_APPIMAGE` can point
to a previously downloaded image; its SHA-256 must match `logseq-release.json`.
`LOGSEQ_E2E_HOST_CACHE` can point to an existing directory containing the pinned
`<sha256>/Logseq.AppImage` and `squashfs-root/AppRun`, to reuse that executable.
Only use a dedicated test-host cache; preparation may extract a missing host.

## Isolation

Each run launches its own Electron/Playwright application context. It never
attaches to an existing application, personal graph or other project's test
session. HOME, XDG directories and Electron user data are assigned only to the
child process, under this extension's `.cache/logseq-e2e/`. Profiles include the
host and extension build fingerprints. `LOGSEQ_E2E_PROFILE=name` adds a separate
profile suffix. The graph is named **Lecturer Extension Test**, with its path
checked before fixture writes.

The lease and outputs belong to this extension project, not Lecturer. Cleanup
targets only the launched child processes and DB workers matching this exact
profile. Sharing an executable cache does not share profiles, graphs, locks,
SDK connections or Playwright contexts. Keep one worker per profile.

The test prepares the required native tags, Layout property and choices, then creates synthetic content through native APIs. It deliberately avoids the unrelated full-schema installation workflow. After fixture preparation it reloads once to initialize the production inventory; the save sequence itself never reloads.
It records screenshots, Playwright traces, DOM save-state timings, native read-back results and save diagnostics
under `output/playwright/native/`. Read/write RPCs in the native test are not
mocked. The test does not replace or wrap SDK methods; pending saves are recorded through their UI state and the extension diagnostics.

`tests/inline-save-ui-smoke.mjs` separately injects slow ordering, delayed write
acknowledgements and write rejection into the existing browser SDK fixture.
That test is explicitly simulated and does not replace native-host acceptance.

## Cold-start and scrolling measurements

```sh
LOGSEQ_E2E_PROFILE=startup-minimal npm --prefix tests/e2e test -- --grep 'cold schema'
LOGSEQ_E2E_PROFILE=startup-full LOGSEQ_E2E_FULL_CATALOGUE=1 npm --prefix tests/e2e test -- --grep 'cold schema'
```

The fixture has 12 slides and 72 children. The small catalogue contains three
managed tags and the Layout property. The full-catalogue mode creates all 21
production tags and 214 property definitions; only Layout choices are needed
for this measurement. Actual observed inventory counts are recorded as well.
Fixture construction happens before the timed reload.

Only the copied bundle in this project's private plugin cache is instrumented.
The production checkout, SDK methods, IPC arguments, and original build remain
unchanged. The result identifies both the original and instrumented bundle
hashes. The harness recopies the verified original bundle before every host run,
so probes do not leak into other native tests.

Results are written to `output/playwright/native/startup-performance-result.json`
and `startup-performance-full-catalogue.json`. They separate native page restore,
schema enumeration, RPC waits, CSS compilation, DOM-control construction, first
scrolling into unseen blocks, and cached return visits. DOM/CSS availability is
sampled with requestAnimationFrame: a reported zero means no additional delay
was detected at that sampling resolution, rather than literally zero CPU work.
Method durations overlap because callers await the same inventory promise;
they must not be added together. Scripted scroll-phase durations include the
deliberate pauses between scroll steps; use per-block readiness lag for UI speed.

## Installed Auto Generate timings

Run from the plugin root after building the plugin and preparing the pinned host as above. Install the app dependencies in a clean virtual environment and the matching wheel in a separate temporary directory. An editable Lecturer installation in the interpreter can mix source and wheel resources during PDF compilation. Chromium must be available to Playwright. Use a dedicated test profile. The run adds a page to the disposable graph and retains the profile for subsequent runs.

```sh
site_dir=$(mktemp -d)
(cd ../lecturer-app && uv build --wheel --out-dir "$site_dir/wheels")
uv pip install --no-deps --target "$site_dir/site" "$site_dir"/wheels/*.whl
export LECTURER_CONTEXT_INSTALLED="$site_dir/site"
uv venv --python 3.13 "$site_dir/deps"
uv pip install --python "$site_dir/deps/bin/python" -r ../lecturer-app/pyproject.toml
export LECTURER_CONTEXT_PYTHON="$site_dir/deps/bin/python"
export LOGSEQ_E2E_PROFILE=warm-preview
node tests/e2e/measure-preview.mjs
```

The driver edits one text block on the first authored slide of a two-slide Publication. It uses the repository's public template catalog, a temporary output directory and the installed desktop watcher with Slides and PDF enabled. It starts the HTTP API inside the private Logseq profile. The script checks the graph and reads the block back through the SDK. It waits for the visible slide and changed PDF before sending the next edit. No personal graph or desktop settings are needed.

Each batch opens a fresh output directory and Preview tab, generates both outputs and primes one edit. Four batches of ten measured edits run with poll/debounce pairs of 200/100, 500/250, 500/250 and 200/100 ms. This order puts each setting in both halves of the run. Use `--smoke` for one measured edit at the default intervals.

The driver writes `output/playwright/native/preview-workload-samples.json` after each measured edit. Smoke runs use `preview-smoke-samples.json`. Check for all 40 rows before interpreting the full workload. Times are milliseconds. The SDK write starts the clock. Subtract `ack` from `visible` for acknowledgement to visible text after two animation frames. The stages `detect`, `scheduling`, `startToSlides`, `slidesToPdf` and `finalRefresh` sum to `total`. The browser interval `slidesToPaint` overlaps PDF work. The named preparation and build times are nested in those stages. The `requests` count and `http` duration cover the export worker's actual transport calls across both publications, excluding background polling. The subset for DB graph checks and local graph UUID queries appears in `identityRequests` and `identityMs`. The measurements contain no API arguments or credentials.

To measure Auto Generate with the plugin change feed and normal polling, leave test port 22316 free. The harness routes the plugin to that port and uses the isolated Logseq home for the installed driver. Run `node tests/e2e/measure-preview.mjs --notices --default-poll --profile-slides` with the installed environment above. One priming edit precedes ten measured edits. Check `output/playwright/native/preview-notices-default-samples.json` for ten rows. Each row reports whether the notice thread detected the change (`viaNotice`). The duration `changeCheckMs` covers the detecting desktop check, which can begin before the edit for a poll. The duration `detect` starts with the SDK write. Neither counter is part of the export worker's HTTP measurement.

Use `node tests/e2e/measure-preview.mjs --notices --notice-outline --profile-slides` to check a text edit, an inserted paragraph, a layout change and a new Slide. Inspect the console rows. The changePath field distinguishes paired text, a paired native row, legacy confirmation and a scan. The structural checks require both projections to be rebuilt from the outline. The layout check requires a replaced HTML entry and permits an unchanged PDF. Add --default-poll to let the regular scan compete with the plugin.

Run `node tests/e2e/measure-preview.mjs --notices --notice-indent --profile-slides --smoke` to move an existing sibling into a Slide in the isolated host. The driver checks two projections from the observed outline, changed PDF bytes, one commit per output and the moved paragraph on the destination Slide in Chromium. Inspect the console row for the source of the observation. The SDK move does not measure keyboard latency.

Run `node tests/e2e/measure-preview.mjs --notices --notice-batch --profile-slides` to exercise a grouped notice. After a priming edit, the harness holds the plugin offer during creation of a Slide and four paragraph moves. It declines paired delivery for this operation to exercise grouped hints. Check the console for five confirmed blocks and both projections. This controlled sequence tests membership reconciliation. Its timings include the hold.

The publication counters cover only the export worker. `directReads` counts calls to the Direct Output reader, `directValidations` counts manifest schema validations inside that reader and `directMs` measures its aggregate duration. This excludes separate file verification after the reader returns. `publishSlides` and `publishPdf` measure the two publication calls, including staging and commit. PDF publication includes Typst compilation. Some reader calls occur inside publication, so these times overlap.

### Measure HTML-only Auto Generate

Use the installed environment above with `LECTURER_BASELINE_INSTALLED` unset. Run `node tests/e2e/measure-preview.mjs --html-only --profile-slides` for one priming edit and 20 measured edits. Read `output/playwright/native/preview-html-samples.json` after the command succeeds and check for all 20 rows. Adding `--smoke` writes one measured edit to `preview-html-smoke-samples.json`. Omit `--profile-slides` to skip the nested publication timers.

This workload stores Presentation only in the Publication's Outputs property. It checks the installed watcher's 200 ms poll and 100 ms debounce defaults without overriding them. Each edit must produce one commit, a fresh changed HTML file and a disabled Document. The driver checks SDK readback and waits for Reveal to report readiness with the intended text on the original slide. The one-second target applies to the median of `ackToReady`, measured from SDK acknowledgement. The `slidesToReady` interval starts at slide commit. The `visible` timestamp includes two subsequent animation frames and starts at the SDK write. In this mode `finalRefresh` starts at slide commit and there is no `slidesToPdf` interval.

### Compare SDK events with watcher detection

Use the installed HTML-only setup above and run `node tests/e2e/measure-preview.mjs --profile-events`. Check for 20 measured edits after priming in `output/playwright/native/preview-events-samples.json`. Adding `--smoke` records one edit in `preview-events-smoke-samples.json`. Run the HTTP and rendering profiles separately.

The observer counts `DB.onChanged` callbacks mentioning the edited block between the SDK write and the two-frame browser observation. It records no event bodies. `eventCount` may be zero or greater than one. `eventAfterAck` is the first matching callback time relative to SDK acknowledgement, or null if absent. `pollStartAfterAck` is the start of the check that reported the change, relative to the same acknowledgement. Negative values mean the callback or poll started before the SDK promise resolved in the driver. `pollDuration` measures that check through notification of the watcher. All times use the same host clock in milliseconds. This profile leaves polling and generation unchanged and measures no plugin-to-desktop delivery.

### Measure repeated native queries

Use the installed HTML-only setup and run `node tests/e2e/measure-preview.mjs --profile-reads`. Check for 20 measured edits in `output/playwright/native/preview-reads-samples.json`. Adding `--smoke` records one edit in `preview-reads-smoke-samples.json`.

The `queries` object records logical `NativeGateway.query` and `NativeGateway.observe_rows` calls in the poll that detected the edit, the publication settings read and Presentation preparation. Combined watcher queries include their graph marker lookup. A skipped read stage reports zero calls. Each stage reports `count` and total `ms`. A `repeated` call uses the same query text in the same graph and session epoch as an earlier stage. An `identical` call also matches the latest earlier result after canonical JSON serialization, preserving array order. `identicalMs` sums those later calls once each. The Presentation counts `alsoInPoll` and `alsoInHeader` can overlap. Query times include waiting for shared requests and exclude the probe's fingerprint calculation. The optional `identityMs` counter covers separate graph identity requests during export. The output contains no query text, results or fingerprints.

### Measure unchanged slide rendering

Use the installed HTML-only setup above. Run `node tests/e2e/measure-preview.mjs --profile-render` and repeat with `--large`. Each command primes one edit and records 20 more. Check `output/playwright/native/preview-render-2-samples.json` and `preview-render-30-samples.json` for 20 rows each. The two-slide case uses the ordinary fixture. The 30-slide case adds a short paragraph with emphasis on each subsequent slide. The optional `--smoke` flag writes one edit per run with `-smoke` before `-samples.json`.

Each export still renders the entire Presentation. The probe checks the ordered slide anchors and compares each authored slide's HTML with the preceding render in memory. Only the first slide may differ and it must change. The output records counts and durations without the HTML or anchors. `renderMs` measures the whole Presentation renderer. `changedSlideMs` and `unchangedSlideMs` measure the first authored slide and the combined time inside the remaining authored slide calls. The latter estimates the maximum work a per-slide cache might avoid on these inputs before lookup, invalidation and state restoration costs. It does not measure a cache implementation or include whole-deck assembly, acquisition, publication or Preview delivery.

### Compare HTTP connection reuse

With the same isolated environment and `LECTURER_BASELINE_INSTALLED` unset, run `node tests/e2e/measure-preview.mjs --compare-http`. This uses the HTML-only checks and one installed wheel. One priming edit precedes ten repetitions of the sequence `installed, fresh, reuse, reuse, fresh, installed`. Check for 60 rows in `output/playwright/native/preview-http-samples.json`. Adding `--smoke` records a single six-edit sequence in `preview-http-smoke-samples.json`.

Only the export worker changes transport. Background polling always uses the installed client. The `installed` condition uses the wheel's normal transport. Both `fresh` and `reuse` use the same test-only Python HTTP client with the same JSON requests to the isolated loopback API. The former closes after every request. The latter allows reuse until that edit completes. For both, `connections` counts requests starting without an open socket. Compare those two conditions to estimate the effect of reuse and compare against `installed` to assess the practical benefit. Do not treat this successful-request timing probe as a replacement for production transport error handling.

### Profile slide publication

With the installed environment above, unset `LECTURER_BASELINE_INSTALLED` and run `node tests/e2e/measure-preview.mjs --profile-slides`. This runs one primed batch of ten edits at 200/100 ms and saves `output/playwright/native/preview-slides-samples.json`. Use the full batch for analysis. Adding `--smoke` records just one edit in `preview-slides-smoke-samples.json`.

The first Direct Output publication carries the previous Document while publishing the updated Presentation. In `slidePhases`, `retained` times selection and verification of that Document and `carry` times staging its files. The top-level `materializeSlides` times writing Presentation files. The `validation` field covers the staged manifest and files. The `prepare` and `install` fields measure the stable build writer. Installation includes `journal`, `state` and the final job check. `checkCount` counts calls to `check_job` and `checks` measures their total duration, including session verification. The nested `requests`, `http` and `directMs` cover only the slide publication interval. Each duration includes nested work and excludes time outside its named operation. The counters overlap and do not account for every operation, so do not sum them.

For a paired build comparison, set `LECTURER_BASELINE_INSTALLED` as described below and run `node tests/e2e/measure-preview.mjs --profile-slides` without `--smoke`. This uses the four fixed-interval batches and saves `output/playwright/native/preview-slide-comparison-samples.json`. Compare `slidePhases.checkCount` separately from transport counts because the gateway shares concurrent identical requests.

### Compare installed builds at fixed watcher intervals

To compare builds, install the earlier wheel in a separate directory and set `LECTURER_BASELINE_INSTALLED` to that directory. Keep `LECTURER_CONTEXT_INSTALLED` pointing to the candidate. Run `node tests/e2e/measure-preview.mjs` as above. Both builds use the same public catalog, private graph, Python dependencies, 200 ms poll and 100 ms debounce. The driver runs baseline, candidate, candidate and baseline in batches of ten. It records `variant` on each row in `output/playwright/native/preview-comparison-samples.json`. Keep the two wheel digests with the comparison, especially when they share a version. Clear `LECTURER_BASELINE_INSTALLED` before comparing watcher settings again.

## User guide procedures

`readme-procedures.spec.mjs` follows the user guide procedures "Edit publication settings" and "Size images and other media" through the controls they name and reads each result back from the native DB. It installs the linked Layout, View, Tone and Bullets fields, which change the Layout control other specs edit, so it runs only in its own profile:

```sh
LOGSEQ_E2E_PROFILE=readme-procedures npm --prefix tests/e2e test -- specs/readme-procedures.spec.mjs
```

Without that profile label the test is skipped with this reason.

## Contextual formatting

`toolbar-logo.spec.mjs` checks that the host keeps the inline Lecturer mark in the toolbar button and its label **Lecturer**. It needs no fixture graph and uses the host's default graph.

`slide-context-formatting.spec.mjs` also creates direct and nested code content through the official SDK without a Lecturer Block tag. The native host stores code with display/language metadata and its own built-in Code tag; the test preserves that native state. It exercises keyboard discovery, explicit native property save/read-back, local summaries and a move outside the Slide.

For the installed export leg, build the Lecturer wheel and install it into a disposable directory, then set `LECTURER_CONTEXT_INSTALLED` to that directory and `LECTURER_CONTEXT_PYTHON` to a dependency-only Python environment without another Lecturer installation. The helper checks all application namespace roots, including packaged compiler resources. Run `npm --prefix tests/e2e test -- --grep 'contextual code'` from the plugin root. The subprocess uses isolated Python mode and excludes editable application finders: application modules/resources come from the installed wheel. It runs `logseq-lecturer generate GRAPH/PUBLICATION --force --format json` with a temporary settings file and prints the Publication's build fields. Its disposable host HTTP credentials pass through stdin and are not written into evidence. The resulting HTML must retain both code blocks, language, line numbers and highlighted line 2. The test also verifies plain-text absence, a single tagged Table editor, native table caption/reference writes and media width/caption writes. Installed HTML and compiled PDF must contain the table and image captions using general Figure numbering. Without these variables, the evidence explicitly records the installed export leg as not run.

## Ribbon header and details

Run `npm --prefix apps/lecturer-plugin/tests/e2e test -- --grep 'Ribbon'` from the suite root after rebuilding the plugin. The isolated Logseq test edits Slide/Block type, local visibility/reset, direct Decoration, Layout options, existing Publication recovery and a side-specific spacing field through the actual guarded controls, then reads native data back. It uses its private graph/profile and does not qualify a shared graph or release. `npm run test:ribbon --workspace logseq-plugin-publisher` is the complementary compiled browser-fixture gate; it does not replace this native test.

The release workflow’s native job runs the Ribbon/contextual selection under Xvfb before the existing installed-product qualification, and includes its diagnostics in the qualification artifact. Normal CI and the release build also run the required compiled ribbon browser wrapper. These are configured gates, not a claim that a remote workflow was dispatched locally.


The Ribbon selection also exercises the documented DesignProfile procedure: configure Default block view, assign the Publication reference through More settings, save a local View override and clear it, then remove the profile reference without deleting the profile. Set `LECTURER_CONTEXT_INSTALLED` to an installed matching Lecturer wheel and `LECTURER_CONTEXT_PYTHON` to its dependency environment to exercise committed HTML/PDF exports before and after reset through `installed-export.py`. Without these variables the native interaction checks still run and `ribbon-profile.json` explicitly records export as not-run. A source-only, fixture or book-build pass is not evidence for that export procedure.

## Editor latency

From apps/lecturer-plugin, run `LOGSEQ_E2E_PROFILE=editor-$(date +%s) node tests/e2e/measure-editor.mjs` after rebuilding the plugin. Use a fresh test profile for each comparison. The driver tags an empty block as a Slide, inserts a child and a nested paragraph, then edits the child. It reports SDK round trips and the largest host frame gap in milliseconds. Control counts check that the new Slide receives its controls when enabled. Compare runs under the same power and load conditions. The layout fixture uses a partial schema and intercepts desktop notifications. These timings exclude desktop exports and do not measure keypress latency.

### Compare native typing and indentation

**Use disposable data.** Typing immediately after Tab or Shift+Tab can lose characters in the native editor. The comparison creates synthetic graphs. Never substitute a personal profile. Close unrelated heavy workloads, connect AC power and keep the power preference unchanged. The full run makes dozens of launches and needs space for the retained copies.

Use the Linux prerequisites under [Run](#run), a verified plugin build and the suite's Python 3.13 environment. The installed Auto Generate check also needs the offline uv build dependencies, unzip, pdftotext and the Chromium build for the installed Playwright version. From the extension root, supply a trusted Git revision with a built plugin of the same version.

```sh
bash tests/e2e/editor/run.sh e25c34a
```

The script prints the temporary output directory. It restores the same closed profile before each comparison. The plain graph has no definitions. The mixed graph contains the installed schema and Lectures of 10 and 30 Slides. Both graphs have 50- and 300-block notes. The sidebar check moves an ordinary group containing code under a Slide, edits the content in two simultaneous views and checks that moving the group again preserves native typing on a different note. A plugin-free navigation control times a read of the graph identity while opening a note and each Lecture through Logseq. Its 90-second observation limit applies only to the diagnostic client. The separate diagnostic runs count calls from a private instrumented bundle. The timing runs use the unmodified bundles. The off condition verifies that the plugin iframe is absent.

After timing, the plain graph runs a separate test from a fresh copy of the seed. It adds and removes a page reference, creates a Slide tag through the native SDK and checks that controls appear. It then opens a second graph, verifies that the ordinary note has no controls, installs the schema and tags the existing paragraph. The Slide must receive its controls without a reload. This exercises an external schema write in the same client. A second fresh launch runs `remote-schema.mjs`. After the SDK creates the native Slide definition, a separate HTTP client verifies the graph identity, renames the definition and adds and removes the tag on an open paragraph. Check the SDK events, appearance and removal of controls, UUID and text. Both checks use one disposable Logseq host. Neither simulates synchronization between devices.

For a machine with a different AC indicator set EDITOR_AC_FILE to the sysfs file that reads 1 on mains power. EXPLORATORY=1 permits diagnostic work on battery. Keep these records separate from qualification. Check each sample for power transitions and errors. The report groups matched launches by page, displays each run and reports median differences in milliseconds. Typing ends on the second animation frame. A move ends one frame after the expected indentation appears. Neither is a measurement of the physical display. Compare opening, typing, individual moves, scrolling and task time separately.

Inspect the native and stress JSON files for intended, immediate, settled and reloaded values. The stress driver deliberately continues after a missing suffix so later moves can be compared. A completed recording can contain lost text. Compare suffix survival and focus in the absent, baseline, candidate and Auto Generate conditions. The observation runs compare equal idle and typing windows on an unrelated note with Auto Generate off and on. The paired observation runs start with a Lecture already open. The cold observation and stress runs open it after the worker starts. The installed worker uses the desktop connection check on a separate thread. Check connections and failures even when the final output succeeds. A timeout invalidates the timing sample.

The separate SETTLED_MOVES=1 run waits for the frame after each move and then another 400 ms before typing. This is a test condition. It gives no guarantee for a particular editor or machine. The run requires all 12 moves on each page to retain the expected text and focus. It checks the stored blocks again after reopening and requires the complete sequence of additions to the Lecture in all three outputs.

With Auto Generate enabled, headless Chromium follows the Preview served by the installed app. The driver checks the visible Slide before and after the edit. It suppresses notices during a move into and out of the selected Lecture and verifies each state in the Preview, the Presentation HTML and text extracted from the Document. The Preview URL stays in the test process. The comparison uses a private loopback port and temporary outputs. It needs no running Lecturer desktop session or existing graph.
