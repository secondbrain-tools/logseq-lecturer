# Warm Direct Output checks on 2026-12-21

These tests exercised local changes over 007d890. Automatic updates used the existing complete generation path until the installed Direct Output covered all enabled targets. Warm updates reused the empty, owned replacement directory under the writer lock. Each candidate still had a private directory. The checks of retained files and the current job ran concurrently. The final session check, candidate validation and rollback journal remained active.

## Installed comparison

Using the native harness setup with a dependency-only Python environment, run `node tests/e2e/measure-preview.mjs --notices --default-poll --profile-slides` from the plugin directory for each wheel with fresh isolated profiles. The baseline wheel digest was `30152d68c961d0da667833ce264c9088eb3e7d239b91cab5d901d7c3e315d525`. The updated wheel digest was `ca906fc47c933edfe38d10dd72b8f36ddd341893bd8843146ba4081b02dd3114`. Both ran the same plugin build c97d4b6cac7a9c28, Logseq 2.0.2, Chromium 149.0.7827.55, Python 3.13.18 and Typst 0.15.0. Each run primed one edit, then checked ten edits to a two-slide fixture with 200 ms polling and 100 ms debounce. The driver verified SDK readback, both publications, visible text and changed PDF bytes.

The table reports medians in milliseconds except where it counts operations. Nested phases overlap. The batches ran sequentially, so machine load and host variation limit comparisons.

| Measure | Before | After |
| --- | ---: | ---: |
| Edit to worker start | 288.5 | 246.0 |
| Edit to visible slide | 2157.0 | 1619.0 |
| Edit to worker completion | 3550.0 | 2597.0 |
| Publish Presentation | 714.1 | 435.2 |
| Publish Document | 1357.2 | 917.6 |
| Direct receipt schema validations per edit | 7.0 | 2.0 |
| Job checks during slide publication | 6.0 | 6.0 |
| Time in job checks | 159.5 | 134.6 |
| Verify retained Document | 17.5 | 5.1 |
| Validate candidate | 67.8 | 55.0 |
| Install Presentation | 86.8 | 49.8 |

All 20 edits replaced only the Presentation HTML, the Typst source and the named PDF. A separate earlier trial during concurrent testing showed no clear improvement in overall latency. These samples do not establish a performance guarantee.

## Local output replay

An isolated copy of a 213-file Direct Output build was read using the two installed wheels in baseline, candidate, candidate, baseline order. Each process warmed the reader and measured 12 repeated calls per operation. The two baseline and two candidate medians in milliseconds were respectively 34.94 and 59.36 versus 6.78 and 6.66 for a metadata read, 25.68 and 40.88 versus 6.11 and 7.34 for schema validation, and 21.02 and 16.72 versus 3.40 and 6.27 for retained Document verification. The live graph was not exercised.

## Automated coverage

From the app directory, the virtual environment ran `python -m pytest -q` on test_automatic_publication, test_output_lifecycle, test_current_build, test_generation_publisher and test_performance under tests/native. All 106 tests passed with four existing multiprocessing deprecation warnings. Coverage included concurrent verification and graph switch, same-size damage with restored modification time, parent directory replacement, cancelled jobs, stale staging files, manifest changes and retry. A broader run before the last directory and file checks passed 167 tests. Root `npm run test:architecture` passed the production module checks and 108 tests. `UV_NO_SYNC=1 npm run check` passed. No maintained specification, model or decision was published.
