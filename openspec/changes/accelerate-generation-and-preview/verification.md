# Verification for faster generation and preview

## Current conclusion

The preview and export improvements are implemented, including numbered preview addresses, first-preview Presentation generation and recovery of empty media derivative cache entries. The mandatory interaction budgets and installed-host qualification in task 4.2 remain open. Requirement integration and companion publication remain pending.

The [follow-up verification](../archive/2026-12-04-optimize-preview-start-and-output-validation/verification.md) records installed direct and history exports, an installed History watcher scenario with explicit intervals, and diagnostic timings through the Desktop Preview handler with a substituted browser launcher. The matched fixture timings remain above the warm 250 ms budget. Task 4.2 still owns the installed default-workflow timing and the default-interval source-edit acknowledgement to usable Slide measurement.

The December 19 measurements support incremental Direct Output staging and persistent text updates for compatible decks. They do not establish the one-second end-to-end budget. Generation History still spends most of the time exporting, and its slow browser samples warrant further investigation.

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

### Integration handoff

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
