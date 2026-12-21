# Impact

Publishing owns Auto Generate scheduling, the individual publication jobs and Follow preview. AutoGenerator currently calls `UiCalls.generate_incremental` with a snapshot of the desktop selection. That path uses changed-only export, and `OutputLifecycle.publish` stages all requested results before it commits. The existing per-target export operations can carry a completed target with its existing freshness semantics.

| Area | Impact |
| --- | --- |
| Publishing application and composition | Order the selected target exports and fence the follow-on Document request against newer work. Keep dependency monitoring and debounce behavior. |
| Direct Output and Generation History | Each successful phase uses the normal publication boundary. A change to both targets can produce two direct revisions or two retained Generations. |
| Preview | Reuse commit notifications and authoritative pointer recovery. A Document-only publication should leave the same Slide and fragment displayed. |
| Authoring and contracts | Reuse native data, job/manifest shapes and delivery routes. Review the lifecycle contract's description of events and target freshness and reconcile references if the implementation requires it. |
| Existing work | Review the active `accelerate-generation-and-preview` overlay and capture the outcome in its qualification handoff. Its Task 4.2 remains the owner of the default installed latency budgets. |
| Documentation | Update the Auto Generate procedure and Runtime view. Prepare the owned implementation-map addition during Apply. |

## Slide reference impact

- `apps/lecturer-app/app/native_processor.py` no-impact — Publication scheduling reuses the accepted Presentation plan. Slide selection, reference numbering, eligibility, Source location binding and visibility remain unchanged.
