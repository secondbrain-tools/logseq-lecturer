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

Run from the plugin root after building the plugin and preparing the pinned host as above. Install the app dependencies in the Lecturer virtual environment and install the matching wheel into a separate temporary directory. Chromium must be available to Playwright. Use a dedicated test profile. The run adds a page to the disposable graph and retains the profile for subsequent runs.

```sh
site_dir=$(mktemp -d)
(cd ../lecturer-app && uv build --wheel --out-dir "$site_dir/wheels")
uv pip install --no-deps --target "$site_dir/site" "$site_dir"/wheels/*.whl
export LECTURER_CONTEXT_INSTALLED="$site_dir/site"
export LECTURER_CONTEXT_PYTHON="$(cd ../lecturer-app && pwd)/.venv/bin/python"
export LOGSEQ_E2E_PROFILE=warm-preview
node tests/e2e/measure-preview.mjs
```

The driver edits one text block on the first authored slide of a two-slide Publication. It uses the repository's public template catalog, a temporary output directory and the installed desktop watcher with Slides and PDF enabled. It starts the HTTP API inside the private Logseq profile. The script checks the graph and reads the block back through the SDK. It waits for the visible slide and changed PDF before sending the next edit. No personal graph or desktop settings are needed.

Each batch opens a fresh output directory and Preview tab, generates both outputs and primes one edit. Four batches of ten measured edits run with poll/debounce pairs of 200/100, 500/250, 500/250 and 200/100 ms. This order puts each setting in both halves of the run. Use `--smoke` for one measured edit at the default intervals.

The driver writes `output/playwright/native/preview-workload-samples.json` after each measured edit. Smoke runs use `preview-smoke-samples.json`. Check for all 40 rows before interpreting the full workload. Times are milliseconds. The SDK write starts the clock. Subtract `ack` from `visible` for acknowledgement to visible text after two animation frames. The stages `detect`, `scheduling`, `startToSlides`, `slidesToPdf` and `finalRefresh` sum to `total`. The browser interval `slidesToPaint` overlaps PDF work. The named preparation and build times are nested in those stages. The `requests` count and `http` duration cover the export worker's actual transport calls across both publications, excluding background polling. The subset for DB graph checks and local graph UUID queries appears in `identityRequests` and `identityMs`. The measurements contain no API arguments or credentials.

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
