# Verification for faster Preview startup and output validation

## Current conclusion

Preview verifies the completed output's declared HTML entrypoint before opening. It verifies the other declared resources when serving them. The export path reuses exact digest evidence for matching opened file versions, and the renderer combines compatible captured stylesheets without their request waterfall. The bundled runtime starts visible app placements through the established visibility path and schedules the remaining apps after an initial paint opportunity. The browser fixtures show faster warm opening in both modes. The 250 ms budget remains open, and task 4.2 of the original change retains responsibility for installed desktop latency qualification. The two direct-output requirements and the implementation-map update are integrated into the maintained suite foundation.

## Basis and workload on 2026-12-04

The starting revision was `f127ade`. The workspace initially contained the new change directory as untracked planning work. The baseline uses the unchanged Publisher application from that revision and the corrected benchmark drivers. The candidate uses this Apply working tree. Both use the same test fixtures and captured template roots, Linux 6.8 on ext4, CPython 3.13.7, cached Chromium build 1228 and pinned Typst. The host was under variable I/O load. These are diagnostic samples, not the original change's 20-warm/five-cold qualification.

The Python driver uses a stable destination and the desktop's changed-only behavior in Direct Output and Generation History. Each fixture and mode has three warm unchanged and three warm edits after an uncounted first export. The heavy edit changes a rendered fallback block, and the driver checks the resulting HTML. The browser harness uses five warm visits after priming and one cold browser context per fixture and mode. Three small browser edits use the actual Preview service, the commit wakeup and checks for the new text in the displayed Slide. The small fixture requests HTML with the Document enabled and unrequested. The edits measure from the fixture driver rather than a native Logseq edit acknowledgement. The opening time starts at navigation, so desktop preflight is reported separately. The large fixture contains an unused 624 MiB model.

## Matched timings

| Mode and workload | Baseline median / p90 | Candidate median / p90 |
| --- | ---: | ---: |
| Direct, small warm browser paint | 713 / 871 ms | 497 / 566 ms |
| Direct, heavy warm browser paint | 746 / 1,233 ms | 444 / 499 ms |
| History, small warm browser paint | 1,303 / 1,605 ms | 418 / 445 ms |
| History, heavy warm browser paint | 801 / 1,370 ms | 411 / 439 ms |
| Direct, small edit to updated Reveal | 0.81 / 0.87 s | 0.81 / 1.84 s |
| History, small edit to updated Reveal | 1.63 / 3.49 s | 1.72 / 1.93 s |
| Direct, heavy unchanged export | 1.66 / 1.74 s | 0.45 / 1.74 s |
| Direct, heavy text edit | 1.64 / 2.07 s | 1.02 / 1.59 s |
| History, heavy unchanged export | 1.89 / 10.28 s | 0.74 / 1.56 s |
| History, heavy text edit | 3.07 / 3.27 s | 1.73 / 1.88 s |
| Direct, combined HTML and PDF text edit | 4.01 / 5.44 s | 1.52 / 2.24 s |
| History, combined HTML and PDF text edit | 3.67 / 4.19 s | 3.34 / 4.79 s |

The direct heavy opening preflight fell from 501 to 7 ms in median. None of the candidate heavy browser openings requested the unused model before the paint boundary. In direct mode the heavy text edits replaced one HTML file, with about 8.3 KB written per edit. A native test instrumented the installed model's digest reads across desktop-style processor instances and checked strict verification plus repair after an in-place, same-size modification with restored mtime. The same test distinguishes a whole-file read for verification from installation byte counts.

In a second three-sample comparison, median Linux process read characters fell from 1,281.9 to 20.1 MiB for unchanged Heavy Generate and from 1,286.2 to 31.6 MiB for its text edit. The warm process read zero physical storage bytes in those samples. This is aggregate I/O across the process, including cached reads. The Current build writes and the model-specific test establish the more precise file behavior. [Baseline I/O](evidence/baseline-direct-heavy-io.json) · [Candidate I/O](evidence/candidate-direct-heavy-io.json)

The original warm trace showed individual `table-designs/*.css` imports on the path into the iframe's DOM interactive milestone, after the parent stylesheet fetch. The candidate loads the combined styles on the same origin before layout and retains the original resource paths. Warm opening improved even though the fixture still exceeds 250 ms. Small edit medians did not improve in these browser runs, and the History small export samples fluctuated. Initial heavy export timings also varied substantially under I/O load (48 to 61 s in Direct Output). Cold direct browser paint was 891 to 557 ms for small and 785 to 522 ms for heavy. These results do not isolate cold storage or native host costs.

Raw samples are under `evidence/`. Examples are [baseline heavy Direct Output](evidence/baseline-direct-heavy.json), [candidate heavy Direct Output](evidence/candidate-direct-heavy.json), and [candidate heavy browser](evidence/candidate-direct-heavy-browser.json). The reports record zero failed samples in the matched timings.

## Reproduction

From `apps/publisher`, point both revisions at the same backing directory and select the same Chromium executable. Use `--mode history` for the opt-in path and repeat the export with `--variant small` and `--variant combined`. The benchmark README documents the full sample counts.

```sh
.venv/bin/python scripts/benchmark_publisher.py --performance --mode direct --variant heavy --samples 3 --workdir /tmp/publisher-benchmark
node scripts/benchmark_preview.mjs --mode direct --variant heavy --warm 5 --cold 1 --edits 0 --workdir /tmp/publisher-benchmark
node scripts/benchmark_preview.mjs --mode direct --variant small --warm 5 --cold 1 --edits 3
```

## Verification and publication

The offline candidate wheel was installed in a separate environment and tested with the pinned Logseq DB 2.0.2 AppImage and the archived, hash-checked extension snapshot. The installed native selection test exercised real Logseq HTTP acquisition, CLI and desktop composition, both readable output modes, PDF compilation, a live shell and a retained pin. Its single first/unchanged/edit CLI measurements were 23.419/3.444/7.183 s for direct and 16.339/5.114/8.542 s for history. These measurements include fresh CLI startup and the host. The installed History watcher scenario passed with real text and asset edits, an open Preview, failed output preservation, withdrawal, restore, reconnect and restart. It uses its explicit watcher intervals, so the default-interval acknowledgement-to-usable-Slide measurement remains outstanding. The test originally confused two distinct Publications' `generation-1` directories; auditing manifest Generation UUIDs and scanning the readable layout fixed that probe. Installed host coverage exercised the candidate runtime before the additive strict qualification receipt was sealed. [Installed export](evidence/installed-export-summary.json) · [Installed watcher](evidence/installed-watcher-summary.json)

The browser suite passed all three Preview cases, including the real route with a numbered link to a later fragment and its image, one App Component lifecycle case, one nine-view standalone table case, and four neutral-theme and presentation-template cases. The canonical template proof generated HTML and compiled/extracted PDF and qualified 12 Suite Default cases. The historical sealed receipt remains in the manifest. The new receipt precedes it for current strict verification, and both strict-target regressions pass. The original full suite failed only those two receipt checks before requalification. [Template proof](evidence/template-qualification/templates.json)

The final offline wheel contains the current verified-file implementation, Preview adapter, browser runtime, table stylesheet logic and the newly sealed Suite Default receipt. The corrected benchmark driver's separate [cold export smoke](evidence/candidate-cold-driver-smoke.json) and [browser marks smoke](evidence/candidate-browser-driver-smoke.json) completed. The latter was run alongside the regression suite and is excluded from the matched timing table above.

Both configured books built with local mdBook 0.5.4 and Mermaid 0.17.1. Source and rendered link checks passed. The generated Runtime page contains the adapter behavior, and the Preview procedure tells authors how to recover a missing file through Generate. The initial book invocation attempted a network download, and the same project command worked with the cached tools on PATH. The protected-path comparison found the same 49 paths. Only the mapped descriptive Runtime page changed. The maintained specifications, model definitions, decision records and catalog matched the starting snapshot.

| Check | Result |
| --- | --- |
| `npm test` | 527 plugin tests, 564 Publisher tests with 70 subtests, and 27 orchestration tests passed. Pytest reported nine warnings. |
| `npm run check` | Passed with the local environment and a writable temporary uv cache. The frozen contract checks passed all 24 vectors. |
| `npm run migration:check` | Verified 3,872 imported entries with 221 reviewed changes. |
| `npm run test:architecture` | Passed for 125 Python modules and 73 JavaScript modules, including negative controls for concrete application-to-adapter dependencies. |
| `openspec validate --all --strict` | All 15 items passed. |

## Follow-up diagnostic on 2026-12-04

In 20 warm runs per fixture through the actual Desktop Preview button handler, median time to the browser handoff was 52 ms for the small fixture and 38 ms for the heavy fixture. Median time to the first visible Slide was 1,143 ms and 945 ms, respectively. The harness intercepted the real browser opener and navigated an already running headless Chromium. In a separate warm browser comparison, the small deck opened faster as a top-level page in 11 of 12 pairs, with a median paired saving of 244 ms. Direct navigation still took 552 ms in median. These diagnostics neither qualify the installed default-browser workflow nor measure a native Logseq source edit at default watcher intervals.

## Integration review on 2026-12-04

The two modified [suite foundation requirements](../../../specs/suite-foundation/spec.md) retain their existing scenarios and add the reviewed Preview and file-verification cases. The active Faster generation and preview overlay refers to the published selected-mode first-Preview rule and keeps the History and shared Preview obligations and open timing qualification. The installed-workflow evidence is linked from that change’s current conclusion.

The [owned implementation map](../../../specs/suite-foundation/architecture/implementation-map.md#current-build-publication) now describes Desktop eligibility, the entrypoint and on-demand resource checks, and shared verified-file evidence. The App Component binding describes visible placement startup and deferred startup of the remaining apps. The referenced boundaries were checked against `_presentation_generation`, `NativePreviewService.open_publication`, `_open_resource`, `_verify_resource`, `UiCalls.processor`, `VerifiedFiles`, `GenerationPublisher.validate_target`, `verify_cache_object` and the generated runtime’s initialization path. The lifecycle contract’s `commit`, `currentBuild` and `publicationMode` descriptions still apply. The model, glossary and existing decision statuses retain their established meanings and the catalog already assigns ownership of the affected spec. The Runtime page, the user guide’s Preview recovery procedure and the Publisher README’s benchmark instructions were reviewed against the implementation and Apply evidence. The Quality requirements view points to the still-active timing qualification.

The project check passed, including frozen contracts and dependency checks. Strict OpenSpec validation passed all 15 active items before the move. Migration verification passed for 3,872 imported entries with 221 reviewed changes after refreshing the Quality requirements snapshot. Both configured books built, and the source and fresh HTML link checks passed. The archive-path check resolved 31 local links and their referenced Markdown anchors and matched both merged requirement blocks against the delta.

The [integration receipt](integration.json) fingerprints the reviewed requirements, implementation-map companion, affected references and supporting files.
