# Measured generation improvements on 2026-12-25

The starting point was the working tree over `007d890` after task 6.60. The Linux tests used Python 3.13.18, an isolated native fixture, temporary artifact roots and the public catalog. They did not read the author's graph, measure the installed plugin, control processor frequency or reproduce the reported power settings. Times are wall-clock medians in milliseconds. Phase measurements overlap and cannot be summed.

## Iterations

| Operation | Earlier | Revised | Method and observation |
| --- | ---: | ---: | --- |
| FFmpeg and Chromium tool descriptors | 575.5 | 180.75 | Each of three sequential runs used a fresh processor per call and one shared cache. Six samples followed the first probe. Digest reuse alone measured 270.9 ms. Removing unnecessary process scans brought the median to 180.75 ms. The versions and hashes matched throughout. |
| Converter cleanup including launch | 42.8 | 1.1 | Ten calls to `run_converter(['/bin/true'])` after warmup scanned the process table ten times before the change and zero times after it. |
| Two target preparations with 19 nodes | 163.25 | 169.55 | The revised implementation won 13 of 20 pairs. The small fixture showed no consistent timing gain. |
| Two target preparations with 169 nodes | 476.05 | 321.2 | The revised implementation won 15 of 20 pairs. Each target used the same captured rows for both implementations. |
| Public catalog discovery | 17.6 | 2.75 | The revised implementation won all 20 pairs with identical manifest bytes. Both implementations read the files on every scan. |
| Unchanged combined generation on the small fixture | 515.95 | 547.15 | The revised implementation won 11 of 20 pairs. There was no demonstrated overall speedup without external media. |
| Unchanged combined generation with an SVG containing HTML labels | 1443.4 | 834.75 | The revised implementation won 19 of 20 pairs using the Chromium 1228 headless shell. All 40 exports preserved the revision. |

The paired comparisons alternated order after a warmup pair. The earlier preparation functions were restored in memory for the reference run. They rebuilt the accepted structure, checked eligibility per occurrence and used the original settings reuse policy. The catalog reference decoded the file each time. The SVG reference also read the executable bytes on every check and used the previous process cleanup. These comparisons isolate the changed paths in one process. They are not independent cold starts. The larger fixture added 150 distinct ordered text siblings under the original text block's parent. Both preparation comparisons checked plans, reports and accepted fingerprints for equality on each pair. The small fixture reduced outline normalizations from four to two and field eligibility calls from 43,739 to 4,626 across both targets.

The tool probe used FFmpeg 4.4.2 and Google Chrome for Testing 149.0.7827.55 with the SVG fixture and one MP4 descriptor. That Chrome build returned its version but timed out printing the synthetic SVG with an isolated profile. A first automatic export previously attempted the same conversion twice with a 90-second limit per attempt. After the handoff change, an eight-second limit produced one Document build and a located timeout. The Presentation was available after 3.45 seconds. The failure was reported after 12.25 seconds. The full Chrome print failure remains unresolved. The separate headless shell printed the SVG successfully. No browser choice or timeout default changed.

## Reproduction and checks

From `apps/lecturer-app`, run the following commands with a local Chromium headless shell executable assigned to `CHROMIUM`. The benchmark creates a new processor and build cache for each export in one process. It keeps the catalog decoding cache, fixture graph, installed output and derivative store. It separately reports the initial combined export and checks the revision for each repeat.

```sh
.venv/bin/python scripts/benchmark_publisher.py --unchanged-generation --samples 5
.venv/bin/python scripts/benchmark_publisher.py --unchanged-generation --samples 5 --chromium "$CHROMIUM"
```

The final smoke runs preserved the revision in all ten repeats. The small and diagram medians were 585.2 ms and 1114.6 ms respectively. The initial exports, which generated new PDFs, took 7.52 s and 7.37 s. These short runs illustrate the variation between runs and do not establish an end-to-end budget.

The first regression command passed 225 tests and 16 subtests after the media, catalog and preparation iterations. The second passed eight tests after the first Document handoff changed. It covers the actual publication sequence, failure, explicit retry, the Preview wait, edits during compilation and repair of a missing retained Document. The timeout regression substitutes a failed conversion inside the actual export. The separate Chromium experiments exercised the external adapter.

```sh
.venv/bin/python -m pytest -q --basetemp="$(mktemp -d)/runs" \
  tests/native/test_performance.py \
  tests/native/test_runtime_sessions.py \
  tests/native/test_svg_pdf.py \
  tests/native/test_diagrams.py \
  tests/native/test_assets.py \
  tests/native/test_media_rendering.py \
  tests/native/test_media_sizing.py \
  tests/native/test_target_snapshot.py \
  tests/native/test_boundary.py \
  tests/native/test_planner.py \
  tests/native/test_resolver.py \
  tests/native/test_cli_catalog.py \
  tests/native/test_paired_updates.py \
  tests/native/test_automatic_publication.py::test_confirmed_text_edit_reuses_both_committed_snapshots \
  tests/native/test_automatic_publication.py::test_edit_during_pdf_replays_only_confirmed_rows_from_last_commit \
  tests/native/test_automatic_publication.py::test_graph_change_blocks_manual_publication \
  tests/native/test_automatic_publication.py::test_manual_checks_once_even_for_unchanged_output \
  tests/native/test_automatic_publication.py::test_history_checks_graph_once_before_pointer \
  ../../scripts/tests/test_architecture.py --tb=short
.venv/bin/python -m pytest -q --basetemp="$(mktemp -d)/runs" \
  tests/native/test_automatic_publication.py::test_first_document_timeout_runs_once_after_presentation_and_retries_on_request \
  tests/native/test_performance.py::test_first_preview_joins_auto_start_and_opens_before_pdf \
  tests/native/test_automatic_publication.py::test_deferred_document_build_failure_keeps_new_slides_and_prior_pdf \
  tests/native/test_automatic_publication.py::test_deferred_unchanged_document_restores_freshness_without_compiling \
  tests/native/test_automatic_publication.py::test_confirmed_text_edit_reuses_both_committed_snapshots \
  tests/native/test_automatic_publication.py::test_edit_during_pdf_replays_only_confirmed_rows_from_last_commit \
  tests/native/test_automatic_publication.py::test_missing_retained_document_uses_combined_repair \
  tests/native/test_automatic_publication.py::test_document_preparation_failure_after_confirmed_edit_retains_pdf --tb=short -x
```

The project architecture check resolved 165 modules with the existing 39 legacy edges and no new violations. The regression selection includes the architecture negative controls. Strict change validation, the local documentation source check, the protected snapshot comparison and `git diff --check` passed. No change to a maintained definition, handbook procedure or deployment is required.

## Media cache compatibility on 2026-12-25

The subsequent desktop run wrote the Presentation at 20:29:23 and the Document at 20:29:36 local time. File timestamps establish when those outputs were written. They do not measure browser readiness. The five derivative records from the earlier run and the five new records had matching source digests and tool metadata. Recomputing the v2 keys showed that changing the tool verification implementation alone invalidated the entire set, including the 19,178,156-byte presentation video.

After the fix a read-only check reconstructed both v2 keys for each operation and verified all ten records against the stored output digests and permissions. Verification of the newer video took about 20 ms in that sample. This excludes acquisition, rendering and publication. The personal lecture was not regenerated during verification.

The following selection passed 119 tests and 11 subtests. It covers both historical key formats, conversion changes, irrelevant source changes, corrupt media, actual subprocess timeout and cancellation, progress messages, Preview handoff, Document failure and architecture controls.

```sh
.venv/bin/python -m pytest -q --basetemp="$(mktemp -d)/runs" tests/native/test_media_cache.py \
  tests/native/test_diagrams.py \
  tests/native/test_svg_pdf.py \
  tests/native/test_assets.py \
  tests/native/test_content.py \
  tests/native/test_media_rendering.py \
  tests/native/test_performance.py::test_warm_media_verifies_once_and_rejects_stale_builds \
  tests/native/test_performance.py::test_warm_render_joins_tool_verification_before_acceptance \
  tests/native/test_performance.py::test_reaped_converter_skips_process_scan_and_honors_cancellation \
  tests/native/test_performance.py::test_first_preview_joins_auto_start_and_opens_before_pdf \
  tests/native/test_automatic_publication.py::test_first_document_timeout_runs_once_after_presentation_and_retries_on_request \
  ../../scripts/tests/test_architecture.py --tb=short
```

A separate adapter check generated a half-second 128 × 72 WebM color clip with FFmpeg. A fresh NativeMediaProcessor encoded the presentation video, extracted the poster and converted the test_svg_pdf SVG with the installed Google Chrome executable. A second processor using the same temporary store returned the same three derivatives and reported all three cache hits. Installed Google Chrome completed the PDF conversion in 2.56 seconds. This is a different executable from the Chrome for Testing binary that timed out in the earlier experiment.

The architecture check resolved 166 modules with the same 39 legacy edges and no new violations. The extra module contains the byte-producing media transformations.

## Unchanged saves on 2026-12-25

The last saved text of the reported block matched a whole text node in the existing Presentation and occurred in the Document source. A read-only comparison found matching asset digests for both targets. The two rows whose raw digests differed were the block and the Publication root, which had the same new update time. The prior raw rows were unavailable. This is consistent with a timestamp-only save, but does not establish which events reached the running desktop. With a different previous title supplied in memory, a scoped notice check and a complete dependency scan each invalidated the worker once. No live graph writes or live exports were performed.

The native fixture test advances an outline block's update time with identical content. It checks the desktop message, suppresses repeats and proves that a subsequent title change with the same timestamp wakes the worker. A root-only timestamp change remains silent. From `apps/lecturer-app`, the following selection passed 77 tests and two subtests.

```sh
.venv/bin/python -m pytest -q --basetemp="$(mktemp -d)/runs" tests/native/test_watcher.py \
  tests/native/test_paired_updates.py \
  tests/native/test_automatic_publication.py::test_confirmed_text_edit_reuses_both_committed_snapshots \
  tests/native/test_automatic_publication.py::test_edit_during_pdf_replays_only_confirmed_rows_from_last_commit \
  tests/native/test_ui_pipeline.py::test_desktop_auto_generate_refuses_second_monitor_and_releases_on_switch \
  ../../scripts/tests/test_architecture.py --tb=short
```
