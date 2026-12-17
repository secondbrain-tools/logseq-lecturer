# Impact

## Reviewed baseline

The [foundation model](../../../specs/suite-foundation/domain-model.md) owns Publication and Publishing identity. The [implementation map](../../../specs/suite-foundation/architecture/implementation-map.md) maps native acquisition and export composition. The [artifact lifecycle contract](../../../../apps/publisher/contracts/drafts/artifact-lifecycle-contract.json) treats hierarchy as display metadata. The active publish-stable-build-artifacts change concerns output paths and supplies no picker rules.

NativeRepository already resolves outline parents during discovery. NativeSelection retains ancestry labels for disambiguation, and the desktop picker filters its flat results by label. The Logseq DB schema exposes native parent and containing-page references. Page moves and block ancestry through the supported host HTTP API still require verification.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `presentation-selection` | Publishing owns Select presentations | New requirement | Specifies optional parent-page browsing and selection continuity. |
| `suite-foundation` | Owns Publication, Capture snapshot and Publish generation | Existing requirements apply | Selection sends the existing graph/publication keys downstream. |
| `authoring-ribbons` | Authoring controls edit Publication fields in Logseq | Existing requirements apply | Users manage hierarchy using native Logseq controls. |

The Tk picker and its saved selection consume the projection. Desktop Generate and auto-generation continue to use the selected keys through `UICalls.selected_keys`. Document and Publication Group modes keep their existing behavior. CLI discovery shares the repository but gains no command or output. No plugin-owned projection, runtime contract, configuration key, or artifact format needs a revision.

## Boundary assessment

Select presentations belongs to Publishing. The Tk controls drive NativeSelection, which already applies target eligibility and supplies discovery options. Extend this projection to carry page ancestry for grouping. Reuse NativeRepository as the discovery boundary and NativeGateway as the authenticated external adapter. The native reads depend on Logseq DB relationships in the active host session. Use the existing generation composition only after the picker returns publication keys.

## Model, architecture, and documentation effects

Use the existing Publication meaning. The change-local model assessment owns proposed selection terminology and identifies its glossary consumers. The owned implementation map needs the projection, adapter, and test bindings. Preserve the foundation decision and contract records. Technical names for native fields remain adapter details.

## arc42 impact

The Runtime view already starts from selection, and the handbook's implementation-map page includes the owned map. The existing model view can include the published selection requirement to give the glossary a local rendered definition target.

## User documentation impact

| Audience and task | Existing unit and gap | Action |
| --- | --- | --- |
| Desktop operators finding a presentation before generation | `user-doc/README.md`, First export explains selection without the hierarchy option. | Extend the existing procedure with the toggle, search and refresh behavior. Review adjacent export instructions and the guide navigation as a whole. |
| Authors and operators installing or connecting Publisher | The same guide covers the native graph and HTTP API prerequisites. | Reuse the existing Install and connect guidance. |
