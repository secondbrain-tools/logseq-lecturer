# Impact: keep-outline-controls-reliable

## Reviewed baseline

- Branch `fix-demo-graph-findings`, on top of changes `report-only-real-generation-problems` and `treat-linked-assets-as-media`.
- `openspec/specs/authoring-ribbons/spec.md`: "Preserve guarded editing and accessible feedback" covers saving and feedback; no requirement covers when the controls of a block appear or how a failed read is handled.
- Code, all in `apps/lecturer-plugin/src/`:
  - `outline-controls.js`: the `MutationObserver` calls `scheduleDOM` for a block when a `class` attribute of a native toggle changes; `hideDuplicates` called `classList.remove` on every native toggle that is also a property row; `refresh` keeps every model result in `modelCache` and reports a failure with `reportRefreshError` only;
  - `formatting-context.js`: `resolveFormattingContext` turns any error of a parent read into `{kind:'unavailable',reason:'parent-read-failed'}`;
  - `outline-fields.js`: `outlineModel` returns `null` ("no controls") for every unavailable context;
  - `api.js`: `LogseqGateway` limits a read to 8000 ms and repeats reads only during Setup (`readRetryDelaysMs`);
  - `async.js`: `isTimeoutError` recognizes the timeout of the gateway and of the host's plugin bridge.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `authoring-ribbons` | Owner of the controls in the outline | Contract delta | Adds "Keep the controls of a block available". |
| `slide-context-formatting` | Consumer: contextual controls depend on the parent read | Unchanged | Which content gets fields is unchanged. |
| `authoring-setup` | Unrelated: Setup keeps its own repetitions | Unchanged | — |

## Boundary assessment

- **Observer and DOM.** `hideDuplicates` writes no class that is already in the wanted state on a native toggle. Logseq's elements otherwise get the same classes as before.
- **Reads.** The gateway, its time limit and the number of reads per refresh are unchanged. A refresh that failed with a timeout schedules another refresh with a delay; the reads of that refresh are the same as those of any refresh.
- **Callers of `outlineModel`.** `src/main.js` (inspector) and `src/outline-controls.js` (saving) now receive the read error instead of `null` when a parent read fails. All these calls run in paths that already report a read error.

No port, contract file, stored value or app code changes. No template receipt is affected.

## Model, architecture, and documentation effects

- Domain model, glossary and process definitions: not affected; see `domain-model-changes.md`.
- `openspec/specs/authoring-ribbons/spec.md`: one requirement added during integration.

## Slide reference impact

- `openspec/changes/keep-outline-controls-reliable/specs/authoring-ribbons/spec.md` no-impact — The delta covers when controls appear and how reads are repeated; the meaning of an Outline reference is unchanged.
- `apps/lecturer-plugin/src/outline-controls.js` no-impact — A read that timed out is repeated and a class is changed only with effect; the Slide reference labels are unchanged.
- `apps/lecturer-plugin/src/outline-fields.js` no-impact — A failed read of the parent is reported instead of being kept; the Slide reference context is read as before.

## arc42 impact

No view changes.

## User documentation impact

None. The user guide does not describe when the controls appear, and the message "Inline controls paused" is unchanged. `todo.md` P2, P6, P7 and P8 are updated.
