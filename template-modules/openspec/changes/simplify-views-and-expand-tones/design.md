# Design: Simplify Views and expand Tones

## Approach and decisions

Use the ordered mapping in block-tones as the acceptance reference. Add a single build input at template-modules/tone-icons/ with a manifest keyed by Tone and licensed Tabler SVGs. Reuse matching artwork, verify paths against the intended shapes and retain attribution. Generate a static plugin icon module and package matching paths with the renderer and Suite Default. Check keys, view boxes and path parity at build time. Reject external references, scripts and missing assets. Ship self-contained resources with no runtime cross-package reads. The picker uses its own light and dark palette because outputs can select different Themes.

## Hexagonal realization

### Install schema and Edit publication in Authoring

Under apps/lecturer-plugin, config/schema.js, config/design-schema.js and config/authoring-semantics.js own installable tags, choices, defaults and scope. Keep existing API keys and UUIDs for retained values across all targets. Remove obsolete presets' tag references, styles, help and preview branches. Preserve Info's key and established Information label. Generate a versioned projection using the extension pattern in contracts/README.md. Use reviseFields in app.contracts.extensions.extend_authoring for complete revised fields. Retain every prior choice and field identity in the contract under ADR-suite-011, including legacy types and their allowedTypes references. Derive a read-only diagnostic lookup and a filtered installable schema from that projection. Do not remove historical records from the extension chain. Resolve old values by field and identity before normal validation. A removed explicit value remains inspectable until explicit correction. Unrelated unknown inputs retain existing errors.

src/main.js composes src/installer.js SchemaInstaller with native SDK and settings adapters. Both editors use src/ribbon-model.js and src/ribbon-view.js with existing guarded saves. Replace the 12 px dot with an 18–20 px currentColor SVG in each button. Preserve target size, tooltip, accessible name, pressed state and fallback caption. Tint hover and frame selection. Use two grid rows with a single tab stop, nearest-column vertical moves and no empty seventh button below Tip. Reflow adjacent fields first, then scroll the group locally if necessary, bringing keyboard focus into view. Preserve per-output editing and reset behaviour.

### Plan output and publish in Publishing

Under apps/lecturer-app/app, native_processor.py NativeProcessor binds logseq/decoding.py NativeDecoder and authoring/native_adapter.py NativeAdapter to the packaged contract and snapshot. Recognise retired identities before unknown-field rejection and preserve source locations. authoring/planner.py TargetPlanner and authoring/resolver.py keep current precedence. Extend supported Tone validation and palette resolution through renderer/presentation.py and renderer/typst_renderer.py, including captured Theme resources and default fallbacks for older Themes. Check light, dark and inverse surfaces independently.

PresentationRenderer uses renderer/block_renderer.py and template-modules/templates/suite-default/template/native-adapter.css. Wrap the status text separately for visual hiding. Expose one accessible name and hide decorative paths. Scope styles to each node's own marker. Use a relative inset and first-line alignment without turning the body and its children into unrelated grid cells. Preserve alternative Template labels and check tables, Browser panes and App Components that share appearance handling.

DocumentRenderer uses renderer/resources/native.typ and template_architecture/native_resources.py. Pass Suite Default's marker treatment explicitly to the shared surface function. Render the captured, colour-resolved SVG with a Typst image alternative and relative sizing. Share the marker with the linearised pagination branch without wrapping page controls in a block. Keep page-breaking content breakable. Include assets in both staged resource closures and fingerprints.

## Delivery slices and risks

Qualify the revised contract and resource set together before distributing the plugin and app. Earlier consumers may reject new values. Test a disposable upgraded graph before recommending upgrade. Preserve historical manifests. Restore matching package versions together for rollback and use a pre-edit graph backup if new choices have been saved.

## Publication and reconciliation mapping

During Apply prepare change-local companions for the suite-foundation model and architecture/implementation-map.md, glossary links, owned contract references and any protected palette definitions. Generate runtime projections from the revised producer without rewriting frozen history. Integration must reconcile the overlays identified in impact.md, authorise publication of companions separately, update dependent references and check the catalog if present. No ADR status change.

## Verification strategy

Use real plugin builds, SDK-backed disposable graph reads and saves, packaged projection decoding, offline HTML and Typst compilation. Compare SVG geometry and accessibility trees, tagged PDF alternatives, first-line positions, wrapping, nested markers and page boundaries. Test all Tone keys and both targets, unknown values and mismatched versions. Extend scripts/architecture-js.mjs and scripts/architecture.py checks with forbidden adapter imports and a cross-package dependency as negative controls. Check missing or mismatched generated icons separately.

## arc42 views

Review openspec/system-architecture/building-blocks.md against the packaged-resource boundary and verify implementation-map.md and domain-model.md includes after integration. The existing context and deployment boundaries still apply.

## User documentation plan

| Reader and need | Basis and delivery during Apply | Check |
| --- | --- | --- |
| Authors upgrading or selecting Tone | Update user-doc/README.md and defaults.md from the schema and ribbon deltas. Place the old-value warning before Setup and explain reset and output overrides. | Follow the procedure on a disposable graph and reopen both editors. |
| Presenters exploring the demo | Update demo/graph/short-tour.yaml, tour/05-views-tones-text.yaml under that graph, exclusions.yaml and user-doc/demo.md. Use Question for the bet and demonstrate the other choices. | Run coverage and generate both demo targets offline. |
| Theme authors | Revise user-doc/themes.md from the Suite Default delta, including accessible names and colour fallback. | Compare an older Theme and a custom override in Slides and PDF. |

Review whole pages, navigation and examples. Run both configured books and source and rendered checks independently of procedure tests.
