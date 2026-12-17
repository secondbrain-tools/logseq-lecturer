# Impact: Native App Components in presentations

## Reviewed baseline

The [suite foundation](../../../specs/suite-foundation/spec.md) supplies the
installation, editing, target planning and atomic generation guarantees. Its
[domain model](../../../specs/suite-foundation/domain-model.md) and
[implementation map](../../../specs/suite-foundation/architecture/implementation-map.md)
establish the two owning contexts. The
[contract index](../../../../contracts/README.md) assigns native schema ownership
to Authoring and generated output contract ownership to Publishing. The
[active local catalog delta](../2026-11-24-migrate-local-template-designs/specs/neutral-default-theme/spec.md)
adds independent Theme and App Preset selection. Its verification records
rejection of the two legacy apps after selection.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `interactive-app-components` | Authoring and Publishing feature | Contract delta | Adds native placement, output planning, app declaration and Reveal mounting. |
| `suite-foundation` | Schema and generation guarantees | Unchanged | Native definitions are additive. Existing request and commit semantics apply. |
| `authoring-ribbons` and `slide-context-formatting` | Editor and containment consumers | Implementation and regression checks | Place controls in the existing editor for an explicit type. Preserve other blocks and contextual controls. |
| `neutral-default-theme` plus the active local catalog delta | Composition and appearance | Evidence dependency | Keep preset identity, target selection and Theme precedence. Supply real app evidence to the local catalog change. |
| `suite-distribution` and `suite-release-ci` | Installed product and gates | Implementation and regression checks | Package the new contracts and native runtime through existing wiring. Local demos keep their current catalog classification. |

## Boundary assessment

- **Install schema and Edit publication.** The Logseq plugin setup, outline
  and inspector drive the existing installation and shared typed save
  boundaries. The native adapter remains the Logseq SDK. Extend the owned
  producer schema, editor and native contract projections with a new type and
  its local properties. Authoring has no dependency on the Python catalog or
  on an app's browser code.
- **Plan output and Publish generation.** Desktop, CLI and watcher use
  `NativeProcessor`. The packaged native decoder, `NativeAdapter` and
  `TargetPlanner` produce target-specific placements. The catalog resolver
  and materializer provide accepted component declarations and captured
  resources. Reuse `GenerationPublisher` and the Preview/generation delivery
  boundary. Extend the Publishing manifest and capability contracts with
  component declaration, target and ownership information.
- **Reveal runtime.** HTML and its captured modules drive instance mounting
  through the Publisher deck. Add a Published app-facing module interface.
  The LLM and ANN packages consume it through package-local adapters. The
  in-page runtime owns mounting and visibility. The app owns rendering and
  demo state. Typst consumes the ordinary static output plan. Runtime services
  and Browser Pane URL embedding retain their existing contracts.

## Model, architecture, and documentation effects

The [model assessment](domain-model-changes.md) identifies the new concept
owners and glossary destinations. The affected producer projections include
`apps/logseq-plugin/config/schema.js`, editor and ribbon descriptors, and
`apps/logseq-plugin/docs/authoring-contract.json`. Publishing consumes a
packaged additive revision; current behavior is mapped in the authoring,
template architecture, renderer and native pipeline modules. An app's
manifest and browser adapter declare its component IDs. Their local migration
replaces legacy mount declarations. No installed native type or property is
renamed. The maintained export and catalog references that explain the legacy
gate need reconciliation.

## arc42 impact

Update `openspec/system-architecture/runtime.md` where Publish generation
hands captured components to the native Reveal deck. Keep the concrete
implementation map and the app interface with their owners. Reconcile the
glossary and the ADR index at integration.

## User documentation impact

| Audience / task / prerequisite | Existing unit / gap | Action |
| --- | --- | --- |
| Publication author placing a demo, with the additive native schema installed | `user-doc/themes.md` explains App Presets and currently describes LLM and ANN as blocked | Update the preset section and link to a short placement and manual migration procedure. |
| Author exporting and troubleshooting interactive and static output | `user-doc/SUMMARY.md` is the navigation for the configured book | Add the procedure to the book. Cover the two IDs, output behavior and missing-app recovery together. |
| App maintainer declaring and testing an app | `apps/publisher/MODULAR_TEMPLATES.md` describes selection separately from the old mount and `apps/publisher/README.md` describes the rejection | Update the active catalog examples and link one authoritative contract. Identify legacy instructions in `apps/publisher/docs/presentation-document-options.md` as migration context. |

## Artifact editing refinement

Authoring owns the two editor surfaces and reads the app suggestion context
through existing native graph adapters. The feature delta adds the editor
obligations. Publishing consumes the same ordered JSON values, including
the existing distinction between missing and empty. Schema identities,
maintained projections, App Preset resolution, and runtime wiring are reused.
Extend the procedure in `user-doc/app-components.md` for authors editing
Publication or Design Profile composition. No additional handbook view is needed.

The App Component decoration and editor heading use the existing Logseq styling and navigation surfaces. The readable name is display-only.

## Document fallback guidance

Authoring adds a read-only cue in the app block's outline and inspector.
Publishing already applies child visibility to both outputs. Reuse the
native visibility choices and verify their interaction with App Component
fallback. Update the existing App Component user procedure.

## App Component title hierarchy

Both Logseq editors reuse the same display-only title and existing plug
glyph. Reuse the existing border and fallback guidance. The stored Component
ID and both exports continue to follow their existing contracts.

## Large app resources

Publishing owns the change across Capture snapshot and Publish generation.
The existing filesystem cache and generation lease already provide storage
and collection boundaries. App manifests can use the existing explicit
resource path selection. The change preserves the format of manifests,
fingerprints, committed generations and cache object names. Existing author
procedures apply. The implementation bindings are recorded in the design.
