# Verification: speed-up-the-plugin

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `authoring-ribbons`, `authoring-setup` against the approved deltas and the adjacent requirements.

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply finished on 2026-12-14 in the worktree `logseq-publisher-suite-findings-2`, branch `fix-demo-graph-findings-2`, on top of the uncommitted changes `typeset-content-with-the-text`, `apply-settings-and-sources-as-authored` and `clarify-layouts-tools-and-keys`.

- **Delivered:** tasks 1.1 to 4.2, and on 2026-12-14 section 5: the fields of a Tag are linked with one write (P1), and the blocks outside the window are checked (P8). The scenarios of "Install the schema with few reads" are proved against the SDK fixture, those of "Decorate a long page without reading its text" by a unit test and by a test in Logseq 2.0.2.
- **Outcome for the author:** Install / update makes 5,053 instead of 14,831 calls into Logseq and 1,738 instead of 2,127 writes. In the Demo graph it took 294 seconds, against 722 seconds in `todo.md` P1 and 563 seconds after section 2 (findings 1 and 5). Every rendered block outside the window has its controls; todo.md P8 did not reproduce (finding 6).
- **Changed in Apply:**
  - The counting wrapper of the SDK uses a weak cache and runs the SDK's getters on the SDK object (finding 2).
  - The long-page test builds its page with styles and controls off; the first run exceeded its time limit while building (finding 3).
- **Limits:**
  - The call counts come from the SDK fixture; its latency is not Logseq's. The time is measured only by the Demo graph run, once.
  - The installation time was measured once per stage, in the Demo graph on one machine.
  - The long-page measurement ran once per build on one machine. The delays of todo.md P6 did not occur with either build (finding 4).
- **Protected paths:** unchanged, 56 of 56 entries match `evidence/protected-snapshot-before.sha256`. The snapshot was taken after the plugin sources had been changed; it is identical to the snapshot of `clarify-layouts-tools-and-keys`, so the protected paths had not changed before it.
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Apply results

| Task | Check | Result |
| --- | --- | --- |
| 1.1 Snapshot | `sha256sum` of `openspec/specs/**`, `openspec/system-architecture/**`, `openspec/catalog.json` | 56 entries, identical to the snapshot of the previous change. |
| 1.2 Tests first | `tests/install-round-trips.test.js` and `tests/style-read.test.js` against the unchanged sources | Install: 14,831 calls, 12,704 reads, 6,305 `App.getCurrentGraph`, 2,127 writes; the read limit fails, the test "a second install writes nothing" passes. Style read: 2 of 2 fail (no attributes requested; the query pulls `[*]`). |
| 2.1 Graph checks | `tests/graph-check.test.js` | 2 of 2 pass: the wrapper keeps getters, private fields and calls; a second check without a call in between does not ask Logseq; a graph switch after a call is detected. |
| 2.2 Batched reads | `tests/install-round-trips.test.js`; `installer.test.js`, `choices.test.js`, `tag-properties.test.js`, `inventory-bulk.test.js` | First install: 6,941 calls, 4,814 reads (2.26 per write), 2,094 graph checks, the same writes per SDK method; second install: no write. The existing tests pass unchanged. |
| 3.1 Styles | `tests/style-read.test.js`, `style-engine.test.js`, `style-stability.test.js`, `api.test.js` | Pass. |
| 3.2 Long page | `npm run test:e2e -- specs/long-page.spec.mjs` with the build of `clarify-layouts-tools-and-keys`, then with this change | Both pass. Narrow and full read return the same 700 blocks, tags and values of 240 fields; 77,495 instead of 389,686 bytes. Controls after the load: 8,439 ms before, 7,013 ms after; after reopening: 2,345 ms before, 2,911 ms after; limits 20,000 and 10,000 ms. |
| 4.1 Records | `todo.md` P1, P6, P7; `demo/README.md`; `docs/migration/destination-changes.json` | Written. |
| 4.2 Browser smokes | `setup-ui-smoke.mjs`, `ribbon-layout-ui-smoke.mjs`, `ribbon-ui-smoke.mjs`, `native-toggle-loop-ui-smoke.mjs`, `outline-performance-ui-smoke.mjs`, `media-tab-ui-smoke.mjs` against the new `dist` | All pass; Setup: 14 checks. |
| 4.2 Test suites | `npm test` | Exit 0: plugin 597 of 597, demo tools 63 of 63, app 1134 passed. |
| 4.2 Demo graph | `npm run demo:generate`, each output line with the seconds since the start | Exit 0 after 1,612 seconds (the run of the previous change: 1,912). Setup from confirmation to the end of phase 6: 563 seconds (phase 2: 51, phase 3: 93, phase 4: 231, phase 5: 181, phase 6: 6). The three Publications pass `check --strict` and `generate`; `output/demo/report.json` holds 785 information entries and no warning or error. |
| 4.2 Repository checks | `npm run check`; `npm run contracts:check`; `npm run migration:check`; `npm run test:architecture`; `npm run -s check:build` in the plugin | All exit 0. Migration: "3872 files verified, 378 reviewed changes". |
| 4.2 Documentation | `docs-check.py --source-only`; `./scripts/book.sh build`; `docs-check.py` | Sources verified; the books build; links and anchors verified. |
| 4.2 OpenSpec | `npx openspec validate --all --strict` | 40 passed, 0 failed. |
| 5.1 Real host | `npm run test:e2e -- specs/tag-field-links.spec.mjs` | Pass. `Editor.addTagProperty` is rejected with "Not a valid tag"; the 109 fields of a Slide linked with one `upsertBlockProperty` and with one per field give the same stored Tag apart from its name, and no field definition changes. One write: 1,996 ms; one write per field: 33,476 ms (307 ms each). |
| 5.2 Tests first | `tests/tag-properties.test.js` against the sources without `attach` | The 4 new tests fail (`attach` is not a function); with it 24 of 24 pass. `install-round-trips.test.js`: 5,053 calls, 3,315 reads, 946 graph checks, 1,738 writes, 19 of them `upsertBlockProperty` of the field relation, no `addTagProperty`. |
| 5.3 Installer | `installer.test.js` with the progress test naming the Tag ("Attach 3 fields: #ll.…"), the mock gateway with `addTagProperties` | 73 of 73 pass together with `tag-properties.test.js`. |
| 5.4 Long page and P8 | `npm run test:e2e -- specs/long-page.spec.mjs` | Pass after 22 minutes. Controls after the load 7,918 ms, after reopening 2,104 ms. Of the 700 blocks Logseq kept 76 in the document, 68 outside the window, all 68 rendered and with controls. |
| 5.5 Test suites | `npm test` after `npm run build` (build `904411049f85fcf6`) | Exit 0: plugin 601 of 601, demo tools 63 of 63, app 1134 passed. |
| 5.5 Demo graph | `npm run demo:generate`; then `LECTURER_DEMO_PROFILE=p1-batch-… npm run demo:graph` with the seconds since the start | `demo:generate`: exit 0 after 1,320 seconds; 785 information entries, no warning or error. `demo:graph` in a new profile: Setup from phase 1 to the end of phase 6 in 294 seconds (phase 2: 37, phase 3: 77, phase 4: 28, phase 5: 142, phase 6: 9); 1,054 blocks match the source. |
| 5.5 Repository checks | `npm run check`; `npm run contracts:check`; `npm run migration:check`; `npm run test:architecture`; `npm run -s check:build` | All exit 0. Migration: "3872 files verified, 379 reviewed changes". |
| 5.5 Documentation | `docs-check.py --source-only`; `./scripts/book.sh build`; `docs-check.py` | All exit 0. |
| 5.5 OpenSpec | `npx openspec validate --all --strict` | 40 passed, 0 failed. |
| 4.2 Protected snapshot | `sha256sum -c evidence/protected-snapshot-before.sha256` | 56 of 56 identical. |

## Findings during Apply

1. **The writes dominate the installation.** Phase 4 links 408 fields in 231 seconds, about 0.57 seconds per link, although each link now needs 6 instead of 10 calls. Fewer writes need a checked batch write, which the SDK does not offer for tag fields and choices; this was outside the change until section 5 (finding 5).
2. **The SDK's areas are getters.** A proxy that passes itself as the receiver would break getters that use private fields, and a strong cache would keep every returned object; the wrapper now reads on the SDK object and caches weakly. A unit test covers both.
3. **Building the long page is slow.** With styles and controls on, each write refreshed them; the first run stopped after 40 of 50 Slides at its 15-minute limit.
4. **P6 did not reproduce.** With the fixes of `keep-outline-controls-reliable` the controls of 700 blocks appeared within 8.4 seconds before and 7.0 seconds after this change. The page of the test has text blocks only.
5. **Logseq 2.0.2 rejects `addTagProperty` for Setup's Tags.** Found on 2026-12-14 by `tag-field-links.spec.mjs`: every field link already took the compatibility path, one `upsertBlockProperty` per field. Writing the whole relation once gives the same stored Tag; phase 4 now takes 28 instead of 231 seconds.
6. **P8 did not reproduce.** Logseq leaves blocks far from the window out of the document; every block it keeps there, inside or outside the window, had its controls. The observation of todo.md P8 was made with a build before `keep-outline-controls-reliable`.

## History

- 2026-12-14: Section 5 added after the lecturer asked to try one write per Tag and to close P8 with a test.
- 2026-12-14: Planned and applied on the same day.

## Merge into fix-demo-graph-findings, 2026-12-15

`setup-ui-smoke.mjs` failed at the scenario of an update that an expired query stops, on this branch before the merge as well. The scenario interrupted `Editor.addTagProperty`, which the installation no longer calls. It now interrupts the write of the whole field relation, and all 14 checks pass. The plugin is unchanged.
