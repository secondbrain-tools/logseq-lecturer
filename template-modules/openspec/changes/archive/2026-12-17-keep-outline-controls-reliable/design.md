# Design: keep-outline-controls-reliable

## Approach and decisions

- **No class write without an effect (P2).** On a native toggle that is also a property row, `hideDuplicates` uses `classList.toggle('ll-outline-native-duplicate', false)` instead of `classList.remove`. In Chromium `toggle(name, false)` records no mutation when the class is absent, while `remove` records one for every element that has a `class` attribute. The observer keeps watching native toggles, so a click on Logseq's own toggle still refreshes the block.
- **A timeout is not an answer (P7).** `resolveFormattingContext` returns the reason `parent-read-failed` together with the error. `outlineModel` raises that error. The job of the block in `OutlineControls.refresh` rejects, so `modelCache` gets no entry and the next refresh reads the block again. Settled answers (`parent-unavailable`, `structural-boundary`, `depth-limit`, `parent-cycle`, `unsupported-node`) stay `null`.
- **Bounded repetition (P7).** `refresh` remembers the first error of a host. When it is a timeout (`isTimeoutError`), `retryBusyRead` schedules the next refresh after 2, 5, 10 and 20 seconds (`BUSY_READ_RETRY_DELAYS_MS`), without marking the data as changed. A refresh without an error, and every change of the data (`dataChanged`), set the counter back. Any other error is reported once by `reportRefreshError`, as before, and not repeated.
- **P6 and P8 are recorded, not changed.** See `proposal.md`.

## Hexagonal realization

### Controls in the outline (Authoring)

- Entry point: `OutlineControls.refresh` and `scheduleDOM` in `apps/lecturer-plugin/src/outline-controls.js`, driven by the `MutationObserver` and by `schedule`.
- Domain rules: `outlineModel` (`src/outline-fields.js`), `resolveFormattingContext` (`src/formatting-context.js`).
- Port and adapter: `LogseqGateway` (`src/api.js`) and the per-refresh `outlineReadSnapshot` (`src/outline-snapshot.js`), both unchanged. A failed shared read is already evicted from the snapshot.
- Dependency direction: `outline-controls.js` imports `isTimeoutError` from `async.js`, which the gateway already uses; no new module dependency.

## Delivery slices and risks

1. P2: browser test first, then the class write.
2. P7: unit tests first, then the error in `outlineModel` and the repetition in `refresh`.
3. `todo.md`.

Risk: a block whose reads keep timing out is read up to five times in about 37 seconds. Each read is the same batch read a normal refresh makes.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/authoring-ribbons/spec.md` | Add the requirement | `openspec/specs/authoring-ribbons/spec.md` | `openspec validate --all --strict` after merge |

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| A block opened as its own view does not freeze the page | `apps/lecturer-plugin/tests/native-toggle-loop-ui-smoke.mjs`: the built plugin in headless Chromium with the SDK fixture; a Slide host whose only native toggle is the chip "Show hidden properties" as a property pill; a timer must answer and no attribute record may follow within 500 ms | Real Chromium mutation semantics and the built bundle; Logseq itself is replaced by the fixture |
| A failed parent read is an error, a missing parent is not | `tests/outline-fields.test.js`: "a parent read that fails while Logseq is busy …" with the memory gateway | Model level |
| A timed-out block read is not kept and is repeated with growing delay | `tests/outline-performance.test.js`: "a block read that fails while Logseq is busy …" | `OutlineControls` with a fake gateway; the timers are inspected, not awaited |
| Repetitions are bounded; another error is not repeated; a data change starts again | `tests/outline-performance.test.js`: "repeated reads stop …" | Same |
| Existing refresh behaviour | `tests/outline-performance-ui-smoke.mjs` and the whole plugin suite | — |

## arc42 views

No view changes.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Author | `user-doc/` (controls, message "Inline controls paused") | None: the behaviour the guide describes is unchanged | — |
| Maintainer | `todo.md` P2, P6, P7, P8 | Add **Implemented** lines and table rows; add the findings of the analysis to P6 and P8 | — |
