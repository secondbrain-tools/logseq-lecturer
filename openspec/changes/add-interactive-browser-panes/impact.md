# Impact of interactive Browser Panes

## Reviewed baseline

The basis is `42ddc33`, the fetched `origin/main` on 2026-12-31. The [implementation map](../../specs/suite-foundation/architecture/implementation-map.md), [contract index](../../../contracts/README.md) and packaged `apps/lecturer-app/app/contracts/manifest.json` establish the two deployments and ordered extensions through Figure captions. Recheck the chain against the actual Apply base.

- In `apps/lecturer-plugin/config/schema.js`, Browser Pane owns URL, domain preset, project directory, port and icon. `config/design-schema.js` already defines Group and layout choices. The existing `browser-pane` type has UUID `91d989da-da19-5d52-a7db-55446dc4f137`.
- In `apps/lecturer-app/app/renderer/`, `browser.py` emits the label and iframe, `resources/native.css` fixes its height, and `composition_static.py` treats browser-mounter as intrinsic. The Publisher toolbar is historical design input. Its module is not a Lecturer runtime dependency.
- `app/native_processor.py` collects browser data by source. `app/presentation/sessions.py` resolves a URL, domain or port and passes project text through as metadata. The existing code-server manifest starts in session work. Selecting a project folder and keeping live frames across Slides are unproven.
- The active `add-arrange-to-outlines` proposal covers native grouping and an editor-only name. Its proposed field is unsuitable for a public tab caption. Coordinate the shared Layout surface and schema revision without assuming that proposal is integrated. Check the current `simplify-views-and-expand-tones` and `refresh-suite-default-slides` work when styling the frame. The newly merged diagram changes share the planner and supported-content guide.

## Owners and consumers

| Capability under openspec/specs | Relationship and disposition |
| --- | --- |
| `interactive-browser-panes` | Add the [feature contract](specs/interactive-browser-panes/spec.md). Authoring supplies the stored inputs and Publishing consumes them. |
| `suite-foundation` | Reuse Install schema, Edit lecture, Plan output, both publication modes and Follow preview. Prepare the model and binding updates separately. |
| `authoring-ribbons`, `slide-context-formatting` | Reuse one contextual editor, native save guards, existing layout names and output precedence. |
| `interactive-app-components` | Keep its module lifecycle and key routing. Browser Panes remain separate URL frames, including in Embed. |
| `slide-content-fitting`, `media-sizing` | Reuse the bounded Slide and cell geometry. Browser viewports have no intrinsic image ratio. No new media category or change to media fitting order is proposed. |
| `generation-notices`, `content-typesetting` | Retain static Browser Pane information, ordinary reading order and existing Document layout fallbacks. |
| `demo-graph`, `product-website` | Reconcile the offline coverage exclusions and check the existing website example. Neither should require a runtime service. |
| `suite-distribution`, `command-line-automation` | Exercise packaging and the common planner. Keep the existing CLI and external runtime prerequisites. |

## Boundary assessment

| Process and owner | Entry and dependency assessment |
| --- | --- |
| Edit lecture in Authoring | Extend the outline and inspector through the shared ribbon model and guarded Logseq gateway. Extend the versioned producer projection. No session or server dependency belongs here. |
| Plan output and publish in Publishing | Extend TargetPlanner after visibility resolution. Adapt the existing renderer and private runtime specification capture. Keep native input decoding behind the packaged contract. |
| Follow preview in Publishing | Reuse the live and pinned delivery checks and session ownership. Extend project resolution in RuntimeSessionService. Exercise startup failure and cleanup through the real process adapter. |
| Present browser panes in Publishing | Add a pure interaction model, a command boundary and a deck adapter for focus, sizing and frame lifetime. Bind them in the captured native runtime. |

## Model, architecture and documentation effects

The [language assessment](domain-model-changes.md) covers definitions and process navigation. The [design map](design.md#publication-and-reconciliation) covers exact schema, configuration, implementation and handbook targets. Existing native identities and historical freezes stay intact.

### arc42 impact

The Runtime chapter needs the interaction between a displayed Slide and its private session. Building blocks already locates both deployments. Crosscutting concepts already identifies private sessions. Reuse those views and update the decision index only through the mapped handoff.

### User documentation impact

Authors need a single route from the existing layout and supported-content pages to the new procedure. Presenters need a way to return keyboard control to the deck. Operators need explicit runtime prerequisites and failure recovery. The [reader plan](design.md#user-documentation-plan) separates those tasks from the current App Component tutorial and PDF guidance.

## Slide reference impact

- `apps/lecturer-app/app/authoring/planner.py` no-impact — Browser planning runs on visible children. Omitting empty Browser containers and their empty Groups leaves the enclosing Slide and its presentation eligibility intact.
- `apps/lecturer-app/app/contracts/browser-panes-authoring-extension.json` no-impact — The extension defines Browser blocks and pane settings. It introduces no Slide reference target or selection rule.
- `apps/lecturer-app/app/contracts/manifest.json` no-impact — The two new reader entries pin the pane and service extensions. Existing Slide reference contracts retain their hashes.
- `apps/lecturer-plugin/config/authoring-semantics.js` no-impact — Activation depends on pane height and source settings. It leaves presentation visibility and Slide eligibility unchanged.
- `apps/lecturer-plugin/config/design-schema.js` no-impact — The Browser tag describes content inside an existing Slide. Pane properties do not participate in Slide reference resolution.
- `apps/lecturer-plugin/src/api.js` no-impact — The gateway reads Browser children and appends pane blocks. It leaves Slide reference queries unchanged.
- `apps/lecturer-plugin/src/main.js` no-impact — The Live Coding action creates two children of the selected Browser. It leaves the enclosing Slide and its presentation eligibility unchanged.
- `apps/lecturer-plugin/src/outline-fields.js` no-impact — The outline inspects the parent Browser and guards placement and lock writes. Neither operation changes Slide reference choices.
