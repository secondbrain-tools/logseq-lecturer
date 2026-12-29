# Impact

Publishing owns Auto Generate scheduling, the individual publication jobs and Follow preview. The desktop supplies a completion callback through `UiCalls.generate_automatic`. Each request still uses the changed-only export path and the existing per-target freshness rules.

| Area | Impact |
| --- | --- |
| Publishing application and composition | Order the selected target exports and fence the follow-on Document request against newer work. Keep dependency monitoring and debounce behavior. |
| Direct Output and Generation History | Each successful phase uses the normal publication boundary. A change to both targets can produce two direct revisions or two retained Generations. |
| Preview | Reuse commit notifications and recovery from the completed Current build or Generation pointer. A Document-only publication should leave the same Slide and fragment displayed. |
| Authoring and contracts | Reuse native data, job/manifest shapes and delivery routes. Review the lifecycle contract's description of events and target freshness and reconcile references if the implementation requires it. |
| Existing work | Preserve the [automatic update defaults](../../../specs/suite-foundation/spec.md#requirement-schedule-automatic-updates-promptly) and [Preview delivery decision](../../../specs/suite-foundation/architecture/ADR-suite-008.md). The earlier timing targets were retired. |
| Documentation | The Auto Generate procedure, Runtime view and implementation map cover the ordered workflow. |

## Slide reference impact

- `apps/lecturer-app/app/native_processor.py` no-impact — Publication scheduling reuses the accepted Presentation plan. Slide selection, reference numbering, eligibility, Source location binding and visibility remain unchanged.
- `openspec/changes/refresh-auto-preview-before-pdf/specs/suite-foundation/spec.md` no-impact — Scheduling the Presentation before the PDF preserves Slide eligibility and reference numbering.
- `openspec/changes/archive/2026-12-29-refresh-auto-preview-before-pdf/specs/suite-foundation/spec.md` no-impact — Archiving the scheduling requirement preserves the same Presentation plan and Slide reference sequence.
- `openspec/specs/suite-foundation/spec.md` no-impact — Splitting publication into jobs changes when slides become available. Presentation selection, Slide reference numbering and source locations stay unchanged.
