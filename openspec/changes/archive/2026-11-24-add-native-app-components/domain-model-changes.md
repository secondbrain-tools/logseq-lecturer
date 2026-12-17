# Domain model and language changes: Native App Components

## Assessment

**Change required** in Authoring and Publishing. Native schema and planner
support Browser Pane content, which identifies a URL or runtime destination.
There is no comparable native concept for placing a component from a selected
app. The local app manifests and registries supply evidence of existing legacy
placement intent. Their slot names have no shared, native authoring meaning.

**Reuse existing** Publication, Slide, App Preset, Snapshot, Generation and
Occurrence Identity. The scope and completion of **Install schema**,
**Edit publication**, **Capture snapshot**, **Plan output** and **Publish
generation** remain as described in the
[foundation model](../../../specs/suite-foundation/domain-model.md). The
[feature delta](specs/interactive-app-components/spec.md) supplies the new
operations within these processes.

## Changed meaning and terminology

### App Component

In Authoring, an App Component is a native block that places a particular
component supplied by an app inside a Slide. The block UUID identifies the
authored placement. The pair of exact app ID and component ID identifies the
requested definition. Multiple blocks may request the same definition. Each
placement may carry ordinary authored content that represents the demo in
static output or while the interactive view is unavailable. The App Preset
determines which app definitions are available to the publication.

### Component declaration

In Publishing, a component declaration is the selected app's versioned
description of the components it supplies and its browser entry point. A
component ID is scoped to its declaring app. A placement resolves to a
declaration in the effective Presentation composition. The declaration and
its captured resource closure are part of the Generation input. A mounted
instance is a browser realization of one output occurrence. Its transient
state is independent of the stored graph properties.

## Consequences and open questions

Legacy slot keys remain meaningful in historical export sources. Where the
same exact ID is exported by an app, authors can manually use it as the
component ID on a native block. The app namespace disambiguates overlapping
keys. App authors can implement a component with Preact, browser custom
elements, or DOM code. Those technologies do not enter the stored placement.
The native type and interface are additive. The two local app bundles migrate
as described in the design. Availability of the optional LLM model and
tokenizer affects inference acceptance, as recorded in the proposal.

## Publication mapping

| Existing source or inspected basis | Proposed section | Maintained destination |
| --- | --- | --- |
| `apps/logseq-plugin/config/schema.js` and the legacy Logseq slot intent | App Component | `openspec/specs/suite-foundation/domain-model.md`, Authoring |
| `apps/publisher/app/template_architecture/models.py` and the two legacy app registries | Component declaration | `openspec/specs/suite-foundation/domain-model.md`, Publishing |
| `openspec/system-architecture/glossary.md` | Entries linking to the two definitions above | Authoring and Publishing sections in alphabetical order at integration |

## Assessment of the artifact editing refinement

Reuse the existing App Component, Publication, and Design Profile meanings
and the established artifact list presence semantics. Suggestions are
transient editor data and do not change the App ID or effective composition.
No definition or glossary changes are required for this refinement.

The Document fallback cue names the existing relationship between a
placement and its static child blocks. Visibility retains its existing meaning.
No additional model or glossary change is required.

The title hierarchy reuses the existing App Component meaning. Its readable
name is derived for presentation in the editor. No definition changes.

The large-resource refinement preserves the existing Snapshot and Generation
meanings. A Snapshot can refer to accepted immutable bytes in the existing
resource cache.
