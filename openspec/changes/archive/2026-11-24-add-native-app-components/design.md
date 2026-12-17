# Design: Native App Components in presentations

## Approach and decisions

Represent placement as the native `app-component` block with local,
non-inheriting `app_component_app_id` and `app_component_id` string
properties. The outline and inspector show **App ID** and **Component ID**.
Use the current typed editor with exact IDs and native read-back. Child blocks
carry the fallback. The first editor uses ID fields because the effective
Publisher catalog is resolved at export time, including desktop overrides.

Extend app manifests with a `components` declaration containing
`version: 1`, an app-relative `entry` and an ordered list of `ids`. Reuse
existing manifest client injection for dependencies such as CSS and import
maps. The entry is loaded once per app in a deck containing a placement.
Its optional startup hook and required placement mount are described in the
[app module contract](../../../../apps/publisher/MODULAR_TEMPLATES.md#declare-a-native-app-component).
The mount may return a promise and a handle with optional `setVisible(visible)` and `dispose()`
callbacks. An individual host is the instance boundary. The app may share
deliberate deck-scoped state separately. The initial contract has no
author-supplied prop bag. See the
[architectural decision](architectural-decisions.md) for the ownership rationale.

## Hexagonal realization

### Install schema and Edit publication / Authoring

- Driving adapters and entry points are the existing plugin Setup, native type
  picker, outline and inspector. Bind the schema definition in
  `apps/logseq-plugin/config/schema.js` and the controls in existing editor
  and ribbon descriptors. Reuse the installer and guarded typed saves in
  `apps/logseq-plugin/src/outline-fields.js` and existing inspector wiring.
- The Logseq SDK adapter owns writes and native read-back. The producer
  projection supplies the additive type, fields, contexts and choices.
  Package a matching consumer revision using the existing additive extension
  mechanism in `apps/publisher/app/contracts/extensions.py`. Prepare any
  maintained projection updates in the integration handoff. Reproduce the
  archived freeze independently.
- Schema and editor policy consume native data and the owned schema. The
  application binds the SDK. The plugin has no source dependency on
  Publishing, the catalog or the apps. Validate a real upgrade and edit in
  the isolated Logseq harness.

### Plan output and Publish generation / Publishing

- Desktop, manual and automatic export, and CLI enter through
  `apps/publisher/app/native_processor.py::NativeProcessor`. Reuse
  `validate_model`, `NativeAdapter`, `build_publication`,
  `TargetPlanner.plan` and `OccurrenceIdentity` for normalization,
  containment and placement identity. Plan Document fallback in the existing
  content hierarchy. Reject placements in notes explicitly, since Slide
  ancestry alone permits notes within a Slide.
- Extend `apps/publisher/app/template_architecture/models.py::ArtifactManifest`
  and `catalog.py::TemplateCatalog` with the versioned declaration. Reuse
  `TemplateCompositionResolver` for target selection and
  `TemplateMaterializer.capture` for resources and provenance. The composition
  boundary binds immutable declarations and accepted resources to visible
  Presentation placements, before conversion. Core model and planning consume
  normalized values and never import catalog, renderer or SDK adapters.
- Pass resolved placements to `PresentationRenderer` as rendering inputs.
  Render the occurrence's host and fallback in ordinary block position via
  `block_renderer.py`. Reuse path and ownership checks in
  `renderer/composition_static.py::staged_composition`. Preserve ordering of
  import maps before component module loading. Include declaration and runtime
  bytes in existing fingerprints and generation provenance. Keep the legacy
  diagnostic for packages still using the unqualified `mounts` shape.
  Requested-target failures use the existing `DiagnosticReport` and atomic
  commit boundary. A Document-only export uses only its planned static content.
- Bind instance mounting from `renderer/resources/runtime/native-runtime.js`
  after native Reveal has established slide and fragment visibility. Reuse
  the runtime's initial update and subsequent slide and step updates. Key
  instance tracking by the planned host, including hosts moved into generated
  sequence frames. Recheck visibility when an asynchronous mount resolves.
  Retain successful instances through navigation, notify visibility changes
  idempotently, and dispose at deck teardown. Keep the fallback visible until
  mounting succeeds, and surface startup failure locally. DOM callbacks
  and browser modules stay in the renderer/runtime, and the app imports only
  its own code and qualified captured dependencies.

## Delivery slices and risks

1. Wire one native Logseq placement through the supported catalog and a real
   LLM Architecture export. Replace LLM's root lookup and legacy Reveal/Notes
   imports with the passed host and deck. Reuse its Preact rendering and
   shared model signals where appropriate. Keep Architecture usable with the
   checked-in resources.
2. Expose the ten LLM registry IDs using their existing `slide-*` names and
   mount into the specific host rather than searching the whole DOM for a
   first matching slot. Move UI state and DOM identity to the instance while
   retaining intentional deck-wide computation state. Verify the absent-model
   path with the checked-in catalog. If the configured ONNX and tokenizer are
   provisioned, verify actual local inference separately. Leave an explicit
   evidence gap for inference if those inputs are unavailable.
3. Expose the five ANN registry IDs (`PhysicsPhase`, `SpamPhase`,
   `SpamAdvancedPhase`, `SpamNonlinearPhase` and `SpamHiddenPhase`). Bind
   each instance directly to its passed host. Keep the existing preset ID
   and dependency declarations under the local catalog delta. Its selected
   slot mounter module can load without mounting any host. The legacy ANN
   browser entry imports a
   root-level `slot-mounter.js`, while the selected plugin stages under
   `libs/slot-mounter/`. The new host-bound adapter eliminates that mismatch.

Manual graph migration is outside Apply. The authored placement preserves the
slot's location and fallback, while the known LLM slot string becomes the
component ID. Use a disposable fixture for verification and carry real-app
evidence to the pending local catalog acceptance task. Existing generations
retain captured bytes and can still be opened after an upgrade.

## Publication and reconciliation mapping

| Inspected basis | Action or change-local draft | Maintained target | Required check |
| --- | --- | --- | --- |
| Native producer projections and packaged extensions | Prepare the additive App Component contract and matching projection provenance | `apps/logseq-plugin/docs/authoring-contract.json`, `apps/publisher/app/contracts/` and `contracts/README.md) | Contract gate, freeze reproduction, and native read-back |
| `ArtifactManifest`, materialization contract and static client staging | Prepare manifest and browser interface companion and refresh affected contract references | `apps/publisher/contracts/drafts/capability-materialization-contract.json` and its packaged counterpart. Reference the versioned app interface from the owned catalog guide. | Declarations, asset ownership, target applicability, examples and anchors |
| Suite implementation map and arc42 runtime view | Prepare a concrete implementation-map companion. Update the runtime collaboration view with a link to its owner. | `openspec/specs/suite-foundation/architecture/implementation-map.md` and `openspec/system-architecture/runtime.md) | Source graph and runtime wiring. Check navigation again after publication. |
| Model assessment and decision record | Publish definitions and the decision under explicit integration authority | Model and glossary targets listed in `domain-model-changes.md`. ADR target and index listed in `architectural-decisions.md`. Reconcile `openspec/catalog.json`. | Review meaning, anchors, accepted status and catalog references |

## Verification strategy

| Behavior, boundary or risk | Test level and concrete check | Scope or limitation |
| --- | --- | --- |
| Native authoring and target planning | Verify additive installation, placement validation, read-back, hidden placements, and no app binding for Document. Exercise pure planning in `apps/publisher/tests/native` and native authoring in the isolated plugin harness. | Test existing graph values and pinned supported Logseq DB host. |
| Captured app ownership and atomic export | Native export tests use actual resolver, materializer and generation adapter. Exercise unselected app, unknown component, invalid entry, and modified app bytes. Assert old pointer on failed requests and generated identity changes on valid input changes. | Fixture sources stay isolated. |
| Reveal interaction and real modules | Add a production E2E spec under `apps/publisher/tests/e2e/production-specs`. Serve the committed file closure. Test LLM Architecture, all declared IDs, unavailable model state, ANN repeated instances, focus, fallback and continued navigation after a startup error. Check boot assets and unexpected resource failures. | Exercise model-backed behavior with provisioned assets when available. Record the distinction between declared coverage and exercised interactions. |
| Document and independent design | Compile a Document-only fixture without the app. Inspect fallback and absence of empty placeholders. Exercise real desktop override export with the existing Theme and App Preset paths. | Check both local presets and preserve existing target selection behavior. |
| Deployment boundaries and packaging | Run `npm test`, `npm run test:architecture`, `npm run contracts:check` and `npm run migration:check`. Prove a Publishing core-to-renderer import and an Authoring-to-outside-package import fail the actual source graph checks. Verify installed output using the existing isolated qualification wiring. | Scan real changed modules and projections. Keep local app catalog packaging distinct from the installed public catalog. |

## arc42 views

Use the publication mapping above. The runtime view describes how the
Publishing boundary hands resolved placements to the Reveal deck. The owned
implementation map retains concrete imports, contracts and adapters.

## User documentation plan

| Audience, need and prerequisite | Inspected basis | Action and maintained target | Checks and review signals |
| --- | --- | --- | --- |
| Author installing the revision and migrating a slot | `user-doc/README.md` describes native Setup. `user-doc/themes.md` describes App Presets. | Add the placement procedure in `user-doc/app-components.md` and the book navigation in `user-doc/SUMMARY.md`. Link it from the preset section and reuse the Setup instructions. | Perform one manual migration on a disposable graph and check resulting Reveal and PDF. Review the complete affected units and rendered links. |
| App maintainer declaring a supported component | `apps/publisher/MODULAR_TEMPLATES.md`, `apps/publisher/README.md` and the legacy Slide Data Blocks example in `apps/publisher/docs/presentation-document-options.md) | Update native status and current examples. Link the manifest and module interface from the catalog guide, and label the legacy example for migration. | Validate examples against both real app packages. Review for stale overlap, run both configured book builds and the source and rendered documentation checks. |

## Artifact editing refinement

Both driving adapters (`src/main.js` and `src/outline-controls.js`) share
the list control in `src/artifact-list-control.js`. The control translates
between rows and the existing draft string passed to `saveOutlineField`.
Inherit clears the local value. Removing the last entry leaves the explicit
empty list. Invalid stored lists remain recoverable through Inherit and are
never rewritten merely by opening the field. Keep retained IDs in order.

`src/outline-fields.js` and the inspector consume the same read-only
suggestion resolver. It reads enclosing Publication ancestry and the typed
Design Profile reference through injected graph reads and uses the existing
artifact-list validator. Outline refresh uses its normal snapshot and model
signature. Inspector reads suggestions on open and focus. The editable App ID
offers suggestions without constraining manual entry. Only graph-authored choices
are available in Logseq.

Verify the artifact states and suggestion precedence with unit and rendered
editor tests, the guarded saves with the existing outline and inspector
checks, and dependency direction with the suite architecture checks. Refresh
the rebuilt plugin and the imported-file hash review. Update the existing
user procedure and verify its configured book and related links.

Use the existing App Component block decoration and ribbon heading for recognition. Derive the readable name from the exact Component ID and retain the editable ID. Verify the outline and inspector headings with a saved component.

## Document fallback guidance

Show **Document fallback** with visibility guidance in both editing surfaces.
In the inline outline, place the cue at the start of an App Component block's
own native child area when available, and in the component's controls when
the area is unavailable. Keep the cue owned by the controls and reattach it
on native DOM replacement. Remove it when the controls are removed or the
block changes type. The inspector shows the same guidance alongside the
App Component heading. Both surfaces reuse the existing Visibility choice.
No guard, native tag, or stored property is added.

Verify placement, DOM replacement, and ordinary blocks in the compiled
Logseq fixture. Verify Document-only and Always child content through the
existing Publishing plan and output tests. Update the App Component user
procedure and check the rebuilt plugin and configured books.

## App Component title hierarchy

Use one title component in the inline outline and inspector. Show the
existing plug glyph beside the semibold readable name, with App Component
on a quieter line below. Use App Component as the title when no name is
available. Let long names wrap at narrow widths. Keep the exact Component
ID in its existing editor field and use the existing border and Document
fallback cue.

Verify the separate lines and existing glyph in the compiled outline and
inspector. Check long names, narrow widths, and light and dark host
surfaces. Rebuild the plugin and refresh evidence and integration inputs.

## Architecture diagram layout

Keep the frame and detail panels in the diagram's local coordinate system.
Reserve room for the lower frame edge and the details inside the measured
diagram. Anchor Transformer details under the full stack and Head details
under the Head card. The existing Reveal host fits the resulting component
within the Slide. This app-local rendering correction uses the existing
component and mount contracts.

## Large app resources

The generation job acquires the existing collection lease before
`NativeProcessor` invokes `TargetSnapshotBuilder`. Its configured
`TemplateMaterializer` streams selected large App files into the existing
`ImmutableResourceCache` in fixed-size blocks. It uses disk backing for App
files above 16 MiB or when they would exceed the remaining inline budget.
Source descriptor size and timestamps are checked across the read. SHA-256
still determines identity. A successful capture records the read-only cache
object, size and digest. Existing manifest path filters continue to select
the files. Rendering receives lazy access for the resources it interprets.
Bulk staging, validation, retained copies and Preview delivery use bounded
reads for static resources. The same generation lease protects capture and
publication. The cache collector retains its existing ownership. The
Template Monitor hashes files in blocks and reuses hashes between polls while
device, inode, size, modification time and status-change time match. This
reduces polling I/O. Capture snapshot independently hashes the accepted bytes.

Verify the real materializer, NativeProcessor and filesystem publication
adapter with a generated large-resource fixture, a path selection, an input
replacement preserving modification time, and copy and cache-link output.
Verify Preview range responses and the architecture dependency checks.
Document actual model compatibility evidence separately from file export.

## Deck startup

Start each app represented by a placement after the Publisher Reveal deck is
ready. The runtime shares the module and optional initialization promise
across all placements of the app. LLM Explainer starts its shared state then,
and begins inference preparation in the background when the deck contains an
inference-dependent placement. Resource checks and inference use the
selected model from the shared catalog. Individual hosts mount on visibility.

## Feed-forward layout in Firefox

Keep the Feed-Forward hint out of the component layout because the panel
does not display it. This prevents the hidden hint from contributing scroll
overflow to Reveal's content fit. Give the network a 640 CSS pixel minimum
scene height. Check the current Esslingen presentation
with the corrected app stylesheet and the existing Reveal runtime.

## Initial demo results

Complete the initial prompt pipeline without a mounted Plotly host. The app
prepares shared embeddings, attention, layer coordinates, and next-token
predictions once the model is available. Embeddings and Layer Progression
draw the prepared state when their individual placements become visible.
Later prompt edits refresh the visible plot from the same shared state.
Apply the word prediction filter before counting the requested results so
leading punctuation cannot empty the initial predictions.
