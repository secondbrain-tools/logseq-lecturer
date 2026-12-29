# Impact of reducing editor work

## Reviewed baseline

The original comparison baseline is `e25c34acb3f6e68493e9512b3898b375c34b8861`. The combined candidate includes `main` at `03403c2`. Read the [foundation model](../../../specs/suite-foundation/domain-model.md), [implementation map](../../../specs/suite-foundation/architecture/implementation-map.md), [contract owners](../../../../contracts/README.md) and [runtime](../../../system-architecture/runtime.md) with these active changes.

- [Suite foundation](../../../specs/suite-foundation/spec.md#requirement-follow-preview) governs polling, debounce, observation, reconciliation, session checks and completed revisions. The retired Publishing timing targets stay retired.
- [Automatic Presentation before Document](../../../specs/suite-foundation/spec.md#requirement-publish-the-presentation-before-the-document-in-auto-generate) and its [binding](../../../specs/suite-foundation/architecture/implementation-map.md#ordered-automatic-publication) govern overlapping edits and completion. The editor comparison adds no authority to publish.

## Owners and consumers

| Capability under openspec/specs | Relationship | Disposition and reason |
| --- | --- | --- |
| [authoring-ribbons](../../../specs/authoring-ribbons/spec.md) | Authoring owns discovery and controls. | Add the [editor delta](specs/authoring-ribbons/spec.md). Keep guarded editing, native controls, ordered draft acknowledgment, long-page budgets and bounded read retries. |
| [suite-foundation](../../../specs/suite-foundation/spec.md) | Publishing owns observation and generation. | Add the [observation delta](specs/suite-foundation/spec.md). The existing relevant-change rule limits exports but does not by itself bound redundant reads. Reuse Edit lecture and Capture snapshot. |
| [slide-context-formatting](../../../specs/slide-context-formatting/spec.md) | Authoring resolves eligibility. | Reuse actual containment, own content, asset references and failure rules. Recheck affected descendants after moves. |
| [authoring-setup](../../../specs/authoring-setup/spec.md) | Install schema changes definitions. | Reuse native identity and installation checkpoints. Local Setup status alone cannot prove absence of remote definitions. |
| [presentation-selection](../../../specs/presentation-selection/spec.md) | Publishing chooses monitored keys. | Reuse selection and graph identity. A visible page cannot define the monitored set. |
| [generation-notices](../../../specs/generation-notices/spec.md) | Publishing reports generation outcomes. | Reuse existing reporting. Internal change notifications are separate from user-facing generation notices. |

## Boundary assessment

During Edit lecture, the native SDK and DOM observers drive Authoring through `src/main.js`, `OutlineControls`, `StyleController` and `AuthoringController`. Change refresh decisions and read sharing. Reuse the native reads and guarded writes in `LogseqGateway`, `GraphSession` and `RibbonSaves`. Preserve the existing optional change notification independently of UI eligibility. [Design](design.md#hexagonal-realization) maps the required ports and bindings.

For Auto Generate, the existing listener and poll worker drive `PageMonitor`. Keep the observation schedule. Repeated cancellations in the [worker comparison](verification.md#automatic-generation-during-repeated-moves) warrant spacing subsequent attempts inside `app/watcher/auto_generator.py`. Preserve selection, the native gateway, dependency validation, worker cancellation and the publication boundary. A change to an ordinary reference target may affect a monitored Lecture. Review `src/change-notice.js`, `src/paired-edit.js`, `app/logseq/change_notice.py`, `app/logseq/gateway.py` and `app/watcher/page_monitor.py` together. The same consumers and wire representations remain. No new service, storage, exported field, CLI flag, dependency or graph migration is planned.

## Model, architecture and documentation effects

The [model assessment](domain-model-changes.md) covers the glossary and stored names. The [decision assessment](architectural-decisions.md) preserves decision status. The API and settings references in `apps/lecturer-app/app/config.py`, the producer projections in `apps/lecturer-plugin/docs` and the packaged manifest in `apps/lecturer-app/app/contracts/manifest.json` need no semantic changes. The concrete realization and verification locations are in the design.

## arc42 impact

The runtime description needs to distinguish note editing, relevant changes and independent observation. The quality view needs the scope of the comparison. Reuse the building blocks, context, deployment views and ADR navigation because their boundaries remain intact.

The desktop rehearsal also covers the Publishing adapter in `apps/lecturer-app/app/gui.py`. Progress delivery during a locked graph check must allow the Tk thread to read published output. The change preserves the graph check, API and publication boundary.

## User documentation impact

Authors moving blocks need a warning at the editing action and help distinguishing missing source text from old output. The existing troubleshooting section focuses on exports. Operators already have Preview and automatic update instructions. Maintainers need a reproducible comparison. Use the single [publication map](design.md#publication-and-reconciliation-mapping) for whole-unit review, navigation and checks.

## Slide reference impact

- `apps/lecturer-plugin/src/api.js` no-impact — Optional attribute projections restrict the fields read for a caller. The full block read remains the default for Slide reference inputs.
- `apps/lecturer-plugin/src/main.js` no-impact — Native change notifications determine when to refresh. Unknown changes invalidate discovery, and the graph switch clears previous state. The notification does not assign a Slide reference.
- `apps/lecturer-plugin/src/outline-controls.js` no-impact — A plain paragraph can skip a control read. Structural dependencies still invalidate affected models and a reported Slide parent requires verification before reuse. The existing resolver determines the Slide reference.
- `apps/lecturer-plugin/src/outline-fields.js` no-impact — The contextual field check stops work on untagged content with no applicable formatting fields. Tagged Slides still follow the existing reference path.
- `apps/lecturer-plugin/src/outline-snapshot.js` no-impact — Shared reads require a matching projection and tag coverage. Uncovered requests use the gateway. The reference resolver retains its complete hierarchy and native ordering inputs.
- `openspec/changes/archive/2026-12-29-reduce-logseq-editor-overhead/specs/authoring-ribbons/spec.md` no-impact — The requirements limit refresh work and preserve native editing. They retain the existing Presentation eligibility and Slide numbering rules.
- `openspec/specs/authoring-ribbons/spec.md` no-impact — The requirements limit refresh work and preserve native editing. They retain the existing Presentation eligibility and Slide numbering rules.
- `openspec/changes/archive/2026-12-29-reduce-logseq-editor-overhead/specs/suite-foundation/spec.md` no-impact — Change notices and retry spacing govern when Auto Generate observes and publishes edits. They do not change Presentation selection, ordering or Slide reference formatting.
- `openspec/specs/suite-foundation/spec.md` no-impact — Change notices and retry spacing govern when Auto Generate observes and publishes edits. They do not change Presentation selection, ordering or Slide reference formatting.
