# Impact of managing presentation services

## Reviewed baseline

The [suite model](../../specs/suite-foundation/domain-model.md), [implementation map](../../specs/suite-foundation/architecture/implementation-map.md), [glossary](../../system-architecture/glossary.md) and [contract index](../../../contracts/README.md) at `42ddc334c956727fd5008e37218076881c5e6278` supply the baseline. The [Browser Pane change](../add-interactive-browser-panes/specs/interactive-browser-panes/spec.md) is a local overlay with a proposed live page decision and revision 30. Recheck its status before Apply. The project step design is a later consumer of the same session and desktop control boundaries. Reserve no future schema number for it.

App paths below are relative to `apps/lecturer-app/app`. Inspection found these constraints.

- `ui/config_ui.py` discovers presentation runtimes, saves the enabled list and shows tool and environment options. `presentation/runtime_manager.py` exposes catalog availability. Discovery does not establish executable or server readiness.
- `gui.py`, `ui/live_server_ui.py` and `artifacts/ui.py` pass globally enabled IDs toward Preview. `presentation/sessions.py:RuntimeSessionService._open_locked` rejects any ID outside the captured specification. Resolve the intended set before this check. Retain the check for unauthorized requests.
- `presentation/session_specs.py` captures the selected runtime declarations and resource hashes. `presentation/sessions.py` already allocates ports, checks HTTP readiness, launches local commands, runs tools and tracks process ownership. Its launch object, recovery and client projection assume a local process. Docker and External need different ownership evidence.
- The reviewed `template-modules/runtimes/code-server/manifest.yaml` declares a local launch with a dynamic port and a health path. The historical `serve.sh` duplicates the old Publisher script with fixed ports and a second web server. The separate personal module collection has no code-server runtime. Do not copy or execute those scripts as migration steps.

## Owners and consumers

| Capability under openspec/specs | Disposition and reason |
| --- | --- |
| `presentation-services/spec.md` | Add the [service contract](specs/presentation-services/spec.md) across the two contexts. |
| `interactive-browser-panes/spec.md` (active overlay) | Reuse editor binding, live page identity, static fallback and port handling. Add a separate opt-in destination and preset option under the new contract. |
| `suite-foundation/spec.md` | Reuse Install schema, Edit lecture, Plan output, diagnostics and the direct and history Preview rules. Extend model and implementation map companions. |
| `authoring-ribbons/spec.md` and `interactive-app-components/spec.md` | Reuse contextual editing and ordered runtime selection. An iframe service needs no in-page component registration. |
| `suite-distribution/spec.md` and `suite-release-ci/spec.md` | Apply existing public inventory, custom root, compatibility alias and paired packaging checks. No executable, image or dependency download belongs in the shipped catalog. |
| `command-line-automation/spec.md` and `generation-notices/spec.md` | Keep CLI and Document notices compatible. Check lecture remains a structural check with no service access. |
| `demo-graph/spec.md` and `product-website/spec.md` | Keep the offline example independent of services. Reconcile native coverage exclusions and verify the site consumer. |

## Boundary assessment

| Process | Boundary and impact |
| --- | --- |
| Edit lecture in Authoring | Extend the existing plugin inspector and Live Coding preset with a named destination. Reuse typed saves through the Logseq gateway. |
| Plan output in Publishing | Validate service references against the chosen composition, retain source locations and bind private inputs to the delivery. Keep machine selection outside generated output. |
| Check and Prepare presentation services in Publishing | Desktop settings and the selected Presentation drive a new application boundary. Catalog, preferences, executable discovery, Docker and HTTP adapters supply capabilities. Explicit preparation owns downloads and trial launches. |
| Run presentation services during Follow preview in Publishing | Bind the selected services to the authorized opening through native Preview and detached server control. Adapt local process ownership, add container ownership and support attachment to existing endpoints. The deck reads only session projections. |

## Architecture and documentation impact

Use the [model mapping](domain-model-changes.md#publication-mapping) for terms and process links. The [design map](design.md#publication-and-reconciliation) covers settings, private API, runtime modules, implementation map and public inventory. Runtime and Deployment need the session flow and optional host prerequisites. Reuse the current two-context Building blocks view and existing private-session concepts.

| Audience and task | Current gap and response |
| --- | --- |
| Presenter preparing a class | The Browser Pane guide assumes an independently started preview. Keep that route and link the managed pair and offline rehearsal. |
| Operator configuring services | Runtime options and the app README lack provider selection, ownership and recovery. Consolidate the desktop workflow in one guide. |
| Module author adding a service | The modular template reference describes manifests and current activation. Reconcile it with the actual service and profile contract. |

See the [reader plan](design.md#user-documentation-plan) for maintained targets and procedure checks.

## Slide reference impact

- `apps/lecturer-app/app/contracts/presentation-services-authoring-extension.json` no-impact — The service ID binds a Browser Pane to a runtime. It does not identify a Slide reference target.
- `apps/lecturer-app/app/logseq/target_snapshot.py` no-impact — Service validation checks the already planned presentation against its runtime declarations. It can reject an invalid service binding without changing which Slides are eligible for references.
