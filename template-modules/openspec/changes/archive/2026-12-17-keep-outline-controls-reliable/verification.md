# Verification: keep-outline-controls-reliable

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `authoring-ribbons` against the approved deltas and the adjacent requirements.

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply finished on 2026-12-13 on branch `fix-demo-graph-findings`, on top of changes `report-only-real-generation-problems` and `treat-linked-assets-as-media`.

- **Delivered:** tasks 1.1 to 5.1. Each scenario of the requirement is proved by an automated test: the freeze by the built plugin in headless Chromium, the handling of failed reads by unit tests of `outlineModel` and `OutlineControls`.
- **Changed in Apply:** a change of the data now also starts new repetitions (`dataChanged` resets the counter), so the scenario "Logseq stays busy" reads with repetitions again after a change.
- **Limits:**
  - The browser test replaces Logseq with the SDK fixture of the plugin tests. It proves the mutation behaviour of Chromium and of the built bundle, not of Logseq 2.0.2.
  - The repetition is proved with a fake gateway; its timers are inspected, not awaited.
  - P6 was not measured again in Logseq; P8 was examined in code only (see `proposal.md`).
  - The final `npm test`, the second Demo graph run and the repository checks ran in the shared checkout while it also held the uncommitted work of change `refresh-suite-default-slides` (Suite Default template, built-in artifacts, Demo profile and screenshots, from 19:37 on 2026-12-13). This change touches no file of that work.
- **Protected paths:** unchanged, 56 of 56 entries match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Planning evidence

| Question | Check | Result |
| --- | --- | --- |
| Why does the window freeze? | `todo.md` P2 (debugger samples in Logseq); `src/outline-controls.js`, observer and `hideDuplicates` | The chip "Show hidden properties" matches both `ROW` and `NATIVE_TOGGLE`; `classList.remove` records a class mutation even when the class is absent; the observer schedules `hideDuplicates` again. |
| Why does a block stay without controls? | `src/formatting-context.js`, `src/outline-fields.js`, `src/outline-controls.js` (`modelCache`) | A failed parent read became `parent-read-failed`, `outlineModel` returned `null`, and the controls cached that result. |
| Does the plugin limit controls to the window (P8)? | `OutlineControls.validHost`, `refresh`, `scheduleDOM` | No: every connected block host in the document is a candidate; there is no `IntersectionObserver` or window check. |

## Apply results

| Task | Check | Result |
| --- | --- | --- |
| 1.1 Snapshot | `sha256sum` of `openspec/specs/**`, `openspec/system-architecture/**`, `openspec/catalog.json` before the first edit of this change's code | 56 entries, identical to the snapshot of `treat-linked-assets-as-media`. |
| 2.1 Freeze test first | `node tests/native-toggle-loop-ui-smoke.mjs` against `dist/index.js` of `HEAD` and against the build with only `treat-linked-assets-as-media` | Both fail: "controls: no answer within 35000 ms, the page is frozen". |
| 2.2 Freeze fix | Same test after `npm run build` | Pass: the controls are mounted, a 200 ms timer answers, no attribute record within 500 ms. |
| 3.1 Read tests first | `node --test --test-name-pattern="busy\|repeated reads stop" tests/outline-fields.test.js tests/outline-performance.test.js` against the unchanged sources | 3 of 3 fail. |
| 3.2 Read handling | Same tests | 3 of 3 pass; the counter reset on a data change is part of "repeated reads stop …". |
| 4.1 Records | `todo.md` P2, P6, P7, P8 and two table rows | Written and read as whole entries. |
| 5.1 Plugin | `npm test` in `apps/lecturer-plugin` after `npm run build`; `tests/native-toggle-loop-ui-smoke.mjs`; `tests/outline-performance-ui-smoke.mjs` | 585 of 585; both smokes pass. |
| 5.1 Test suites | `npm test` (final run of the branch) | Exit 0: plugin 585 of 585, demo tools 63 of 63, app 1109 passed, scripts 72 tests OK. |
| 5.1 Repository checks | `npm run check`; `npm run migration:check`; `npm run test:architecture` | All exit 0. Migration: "3872 files verified, 375 reviewed changes"; the changed imported files are declared in `docs/migration/destination-changes.json`. `src/formatting-context.js` is not an imported file. |
| 5.1 Documentation | `docs-check.py --source-only`; `./scripts/book.sh build`; `docs-check.py` | Sources verified; the books build; links and anchors of the built HTML verified. |
| 5.1 OpenSpec | `npx openspec validate --all --strict` | 37 passed, 0 failed. |
| 5.1 Protected snapshot | `sha256sum -c evidence/protected-snapshot-before.sha256`; `git status` on the protected paths | 56 of 56 identical; no change under the protected paths. |
| 5.1 Commit state alone | A separate worktree with the three changes of the branch and nothing else, the plugin built from its sources (bundle identical to the checkout's): `npm run check`; `npm run migration:check`; `npm test`; both outline smokes | All exit 0: plugin 585 of 585, demo tools 63 of 63, app 1109 passed, scripts 72 tests OK; both smokes pass. |

## History

- 2026-12-13: Planned and applied on the same day, after the lecturer chose to fix `todo.md` P2 and P7 and to analyse P6 and P8.
