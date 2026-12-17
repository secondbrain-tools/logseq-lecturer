# Architectural decisions: Unify media sizing

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Retire and revise fields through authoring extensions | New ADR: [ADR-suite-011](architectural-decisions/adr-suite-011.md), Accepted by the user on 2026-12-05 | The established extension chain accepts only additions, and `contracts/README.md` states that revisions are additive. Allowing non-additive revisions changes a contract rule that both contexts rely on, so it needs a durable rationale. |
| Reuse the retired-input handling for replaced fields | Reuse existing | Retirement with preserved values and `RETIRED_INPUT` warnings already exists in the frozen contract, the plugin and the Publisher. |
| No backwards compatibility, Fit to slide as default | No ADR required | These are product decisions made by the user on 2026-12-05 and recorded in the proposal. They change requirements, not architecture. |
| Fit content in the browser runtime; Document sizing at generation time | Reuse existing | `add-slide-media-autoscale` keeps fitting in the runtime. The Document has no runtime, so its sizing stays in the Typst renderer, as today. |
| Template-declared preferred and maximum heights | No ADR required | These are theme values within the existing template composition ([ADR-suite-003](../../system-architecture/adr-suite-003.md)). User-owned copies can change them like other theme values. |
| [ADR-suite-004](../../specs/suite-foundation/architecture/ADR-suite-004.md), [ADR-suite-010](../../specs/suite-foundation/architecture/ADR-suite-010.md) | Reuse existing | Generation, staging and current-build behavior are unchanged. Invalid values keep the current build. |

## Records and publication mapping

| Existing record / inspected basis | Change-local record | Maintained target / supersession |
| --- | --- | --- |
| `contracts/README.md` and `app/contracts/extensions.py` (additive rule; no prior ADR) | [architectural-decisions/adr-suite-011.md](architectural-decisions/adr-suite-011.md) | `openspec/specs/suite-foundation/architecture/ADR-suite-011.md`, an include stub `openspec/system-architecture/adr-suite-011.md`, and an entry in `openspec/system-architecture/architectural-decisions.md`. It supersedes no record. |

## Consistency and unresolved decisions

- The user accepted ADR-suite-011 on 2026-12-05. Integration publishes it with status Accepted.
- The user accepted decisions 3 and 4 of the proposal (Document maximum height 50 %, Presentation preferred height 500 px) on 2026-12-05. They are product defaults and need no ADR.
- No decision remains open.
