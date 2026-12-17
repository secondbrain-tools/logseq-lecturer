# Impact of stabilizing ribbon text saves

## Reviewed baseline

Reviewed the integrated ribbon and contextual formatting requirements, the foundation [Authoring model](../../../specs/suite-foundation/domain-model.md), [implementation map](../../../specs/suite-foundation/architecture/implementation-map.md), and [ADR-suite-001](../../../specs/suite-foundation/architecture/ADR-suite-001.md). Read the working-tree outline, inspector, field-save application boundary, installer and Logseq adapter. The installer rejects overlapping exclusive operations with “Another Publisher operation is running.” Adjacent active ribbon deltas for chapter contents, heading numbering, Title Slide visibility and appearance address other requirements. The App Component work adds ordinary ID text fields and an explicit artifact-list editor to the same surfaces. The reported interaction has source-level risk evidence and awaits reproduction in the installed host.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `authoring-ribbons` | Primary author-facing workflow | Contract delta | Update guarded editing to cover focus-departure commits, local ordering and recoverable drafts. |
| `slide-context-formatting` | Contextual consumer of the ribbon workflow | Contract delta | Permit the new commit trigger under the existing native checks. |
| `suite-foundation` | Owns Edit publication and the source dependency policy | Implementation map companion | Record the new application collaboration and check coverage. Established process meaning and source-dependency obligations still apply. |
| `suite-release-ci` | Runs the plugin checks | Reuse existing gates | Extend the existing test entry points. |
| Publishing export and native projection consumers | Consume the resulting typed fields | Reuse existing contracts | The native field shapes, identity, default semantics and publication outputs retain their established contract. |

## Boundary assessment

For Edit publication, Authoring changes the outline event handlers in `src/outline-controls.js` and the inspector handlers in `src/main.js`. Add a shared application coordinator for ribbon commit requests, wired at the plugin composition root. It calls the injected guarded field operation in `src/outline-fields.js` for the eligible fields. Reuse the Authoring-owned native read/write boundary and its `LogseqGateway` adapter in `src/api.js`, and `SchemaInstaller.exclusive` with its graph session. Other existing ribbon mutation paths participate in ordering through the same coordinator and retain their own application guards. No new cross-context call is needed.

## Model, architecture, and documentation effects

The existing Edit publication process, its glossary link and native property definitions cover this change. Draft revisions are application state. The user-visible commit rules belong to the ribbon delta, with contextual preconditions at their existing owner. The owned implementation map needs a binding and checks update. No new or changed public API, configuration key, translation, data format or schema projection is identified in the [contract index](../../../../contracts/README.md).

## arc42 impact

Update the Authoring paragraphs in `openspec/system-architecture/runtime.md` and `building-blocks.md`. Existing navigation, glossary and decision index remain applicable.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Authors editing several text settings or resolving a save issue in a Logseq DB graph | `user-doc/README.md`, Edit publication settings and Format content inside a Slide | Update both sections in place. Put general save and recovery guidance with ribbon editing and link to it from contextual examples. |
| Authors using DesignProfiles or artifact lists | `user-doc/defaults.md` and `user-doc/app-components.md`, linked from the existing summary | Reuse. Their explicit selection, reference and list commits remain applicable. |
