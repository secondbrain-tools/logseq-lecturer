# Impact: simplify-authoring-ribbons

## Reviewed baseline

Reviewed checkout `24d5c21df5a7db0c04b2092a4a4d513b225ab116` on 2026-11-20, proposal.md, the foundation model/specification and implementation map, ADR-suite-001, `contracts/README.md`, and the integrated `slide-context-formatting` capability. The unrelated untracked `.gitattributes` and `.pi/` existed before this planning pass and must be preserved. Apply needs a fresh snapshot, not this planning observation.

Inspected the plugin's `config/{schema,design-schema,editor-schema,source-schema,authoring-semantics,ribbon}.js`, `src/{ribbon-model,ribbon-view,field-ui,formatting-context,formatting-presentation,outline-controls,outline-fields,main}.js`, ribbon/model and contextual-formatting tests, and compiled UI smoke harnesses. Inspected Publishing's `app/authoring/{resolver,planner}.py`, `app/renderer/presentation.py`, native resolver tests, packaged contracts and current documentation. Source inspection is evidence of mechanisms, not rendered or native-host acceptance.

Visibility's existing effective fallback is `show`; its declared ancestor default scopes are empty. SettingsResolver considers ancestor values only for declared scopes/type defaults. TargetPlanner excludes a disallowed node and its subtree. Template/publisher defaults are separate resolution candidates, not ordinary parent inheritance. The earlier proposal's concern that every default/non-inheritance label change necessarily requires new exporter semantics is therefore unproven. Preserve these contracts; specify the precise presentation of unset versus explicit values in design.md.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `authoring-ribbons` | New Authoring interaction feature; verifies existing Publishing visibility constraints. | Contract delta in `specs/authoring-ribbons/spec.md`. | Header controls, primary task homes, group/detail behavior and useful navigation become observable requirements. |
| `slide-context-formatting` | Supplies eligibility, restricted field sets, single-editor routing and guarded saves. | Unchanged with reason. | Apply reorganizes only already-permitted fields and retains ordinary-text exclusion, table-caption scope and content-loss/reparent guards. |
| `suite-foundation` | Owns Edit publication, Install schema, Plan output and deployment boundaries. | Implementation/docs only. | Retain identities, typed values and separate plugin/consumer deployments. Add descriptive ribbon bindings in a change-local map companion if modules change. |
| `suite-distribution` | Consumes rebuilt plugin bytes and packaged contracts. | Unchanged with reason. | Rebuild the plugin locally; do not publish, change application identity or claim release qualification. |
| `suite-release-ci` | Verifies distributable artifacts. | Unchanged with reason. | Existing checks remain in force. Required new ribbon checks must enter the existing check/test path rather than exist only as optional advice. |

## Boundary assessment

### Edit publication

Authoring owns field relevance, ribbon organization and guarded typed editing. The driving adapters are OutlineControls in `src/outline-controls.js` and the inspector in `src/main.js`. Both reuse `outlineModel` / `saveOutlineField` in `src/outline-fields.js`; the inspector's existing guarded save path must retain its current behavior. The ribbon model consumes schema metadata and already-derived values, not graph access. Change the pure navigation/group description and view composition, not the definition of native types or contextual eligibility.

Required external capabilities are current graph/node reads, typed writes/read-back, schema installation when already required by the existing save, and opening More settings. These remain injected gateway/installer callbacks composed by main.js; do not import the gateway into ribbon routing. Inspector delegation of node references remains a real adapter constraint, not evidence that an inline reference picker exists. List/token detail editors reuse typed validation and explicit saves, rather than bypassing application checks.

Reuse `formatting-context.js` as the eligibility/field-subset owner and `formatting-presentation.js` for entry/detail presentation. One shared field-placement description must drive outline, inspector, search and local-value markers. Add no duplicate business process or empty outbound port. Update the JS dependency check to classify any new pure presentation-model modules explicitly and prove its actual module-graph restrictions with positive and negative controls.

### Plan output

Publishing owns `SettingsResolver`, `TargetPlanner`, NativeAdapter and rendering. Reuse packaged `authoring-contract.json` and existing enums. Always is a UI label for `show`, not a new native value. No parent visibility inheritance, output-enabling override, ancestor resurrection or new reset representation is introduced. Existing explicit Publication visibility continues to affect export until the author changes that stored value through an existing recovery path. This compatibility case needs truthful UI disclosure despite removing the normal Publication selector.

Publishing regression tests must exercise normal defaults, explicit local states, ancestor exclusion, disabled outputs and an existing restricted Publication. Extend real resolver/planner/installed-pipeline tests only where needed; do not create a second resolver in Authoring to claim effective-output provenance.

### Install schema and publication

Reuse the current identity-preserving installer and frozen producer/consumer projections. UI-only captions live in the ribbon presentation layer rather than mutating native property/choice definitions. Do not run schema export or contract synchronization to obtain new display labels. If implementation requires a wire/meaning change, pause and revise this assessment with exact companion paths before changing generators. Baseline publication, graph migration, shared-store writes and deployment are excluded.

## Model, architecture, and documentation effects

| Area | Exact maintained targets / consumers | Disposition |
| --- | --- | --- |
| Process/model definitions | `openspec/specs/suite-foundation/domain-model.md` (Edit publication, Plan output); `openspec/system-architecture/glossary.md`; `contracts/README.md`. | Reuse definitions; no renamed domain concept, process or glossary entry. Presentation/Document tab names are UI navigation terms. |
| Native semantics | `apps/logseq-plugin/docs/{authoring-contract,schema-manifest,source-record-contract}.json`; `apps/publisher/app/contracts/authoring-contract.json`; `apps/publisher/contracts/drafts/`; consumers in `app/logseq/decoding.py` and `app/authoring/{native_adapter,resolver,planner}.py`. | Preserve bytes/identities and meanings. Verify with contract checks, not regeneration. Missing visibility and explicit `show` remain distinct stored states. |
| Presentation model/view | Plugin `config/ribbon.js`, `src/{ribbon-model,ribbon-view,field-ui,formatting-presentation}.js`. | Change routing, groups, header metadata, detail descriptors and navigation. Native `block_type` remains synchronized with actual tags by existing application behavior. |
| Driving adapters | Plugin `src/{outline-controls,main}.js`, and `src/ui.css` where inspector styles are shared. | Render one model; preserve saves, drafts, help, focus and delegation. Preserve mixed-media primary ownership without duplicating controls. |
| Tests and enforcement | Plugin `tests/{ribbon-model,formatting-context,outline-fields,outline-performance}.test.js`, UI smoke scripts and `tests/e2e/specs/`; `scripts/architecture-js.mjs`; Publishing `tests/native/test_{resolver,planner,slide_context_formatting}.py`. | Update substantive placement, behavioral, real-host and non-regression coverage. Extend the existing test/check entry points for required checks. |
| Descriptive reference | `apps/logseq-plugin/docs/RIBBON.md` (Navigation, search/drafts, compact labels and checks); `apps/logseq-plugin/README.md` (current editor entry guidance). | Review whole affected sections; replace obsolete shortcut/first-tab/Inherit guidance. Preserve unrelated native-display recovery and installation guidance. |
| Published user procedure | `user-doc/README.md` and `user-doc/SUMMARY.md`. | Update the existing formatting procedure and explain header/default/recovery behavior. Reuse navigation unless a concrete split is needed; no new standalone reference duplicate. |

All new authoritative feature obligations stay in the new capability delta. Domain-model-changes.md records meaning assessment; design.md owns the implementation and publication mapping. Historical documents and archives keep their original wording.

## arc42 impact

Review `openspec/system-architecture/building-blocks.md` and `runtime.md` as whole units. Their existing contextual-editing and packaged-contract descriptions remain valid. Prepare a change-local companion for `openspec/specs/suite-foundation/architecture/implementation-map.md` describing the final shared presentation binding and its module/test enforcement. Update outside-tree descriptive views during Apply only if the implementation changes their described collaboration. Preserve ADR-suite-001 status and the glossary/ADR navigation; no new architecture decision is currently required.

## Defaults and DesignProfile documentation follow-up

The current user guide describes editing and clearing local overrides but does not explain their possible sources or provide an end-to-end DesignProfile procedure. Extend its existing settings guidance with the documentation unit mapped in design.md. Explain property-specific scope, target/shared precedence, declared Chapter/Publication defaults, the referenced DesignProfile, template/preset defaults and final Publisher fallbacks using the existing resolver and packaged contract as the basis. Distinguish these from Start values written during explicit initialization/tagging, including the first-Slide Title case and the native Structure default.

No model definition, native field contract, UI provenance feature or default-value migration is added. Existing language/ADR assessments remain valid. The approved Default-label refinement additionally affects shared empty-choice presentation, both ribbon adapters, help/search/state feedback and focused compatibility tests. Native and packaged meanings stay frozen. The per-property audit must distinguish actual stored choice keys such as default/auto/none from missing and inherit states before any menu consolidation. This revision adds UI and documentation work and acceptance evidence; the earlier implementation evidence does not establish completion of the new procedure.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Authors selecting type, output visibility and formatting. No new installation prerequisite. | `user-doc/README.md` current native editing/formatting procedure. | Update task sequence and screenshots/examples to match actual final labels. Distinguish Always fallback from ancestor/output exclusion; explain any existing Publication restriction at its recovery action. |
| Authors adjusting tables, media, spacing, contents and profile configuration. | Same procedure plus plugin `docs/RIBBON.md`; dense UI documentation must not duplicate field contracts. | Keep task examples coherent, describe detail entry points and local-value markers, and link reference guidance rather than restating enum meanings in two owners. |
| Authors with long artifact lists, custom tokens or side overrides. | Existing More settings and draft/save guidance. | Explain explicit detail save/cancel and retained values; execute representative safe procedures in an isolated graph. |
| Maintainers installing/reloading, recovering native display, or releasing artifacts. | Plugin README and `docs/RIBBON.md` recovery sections; suite release procedures. | Reuse installation/recovery/release obligations. No graph conversion or shared deployment is added. Build/link checks do not qualify native editing or export. |
