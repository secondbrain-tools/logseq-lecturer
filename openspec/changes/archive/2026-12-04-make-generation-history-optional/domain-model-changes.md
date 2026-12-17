# Domain model and language for direct exports

## Assessment

| Scope | Disposition | Basis |
| --- | --- | --- |
| Publishing Generation | Reuse existing | History mode retains immutable closure, identity, leases and retention. A direct revision is a delivery token scoped to the Current build. |
| Publishing Current build | Change required | The readable-path proposal describes the Current build as a projection of a committed Generation. Direct mode publishes the build as the current result. |
| Publishing Publish generation | Reuse existing with optional selection | History mode uses the established process. |
| Publishing Publish direct output and Follow preview | Change required | Introduce the direct publication process and allow live Preview to observe a completed direct build. |
| Authoring | Not affected | Native content, source identities and editing remain unchanged. |

## Proposed model text

### Current build

The generated file set exposed for filesystem use for a graph and Publication identity in a selected output directory. In direct mode a completed Current build is the published result. In history mode it represents the available target closures of a committed Generation. The assigned readable location persists across ordinary rebuilds, label changes and moves. A retained target may carry earlier provenance. An empty set can represent a Publication with no available targets. An interrupted update can leave the destination pending reconciliation.

### Publish direct output

The Publishing process that stages and validates the requested output closures, then installs their available files at the assigned Current build location. The export request starts the process. Publication of a completed build is its success boundary. The suite foundation requirement defines retention of unrequested targets, recovery and Preview visibility.

### Follow preview

Retain the active Preview overlay's process definition and extend it to observe the latest completed direct build or current Generation. A live Preview follows publication events and a pinned Preview refers to a retained Generation. Use the owning requirements for position, availability and revision behavior.

## Consequences and open questions

The proposed setting is a publication policy. It determines the export and retention behavior without changing native Publication identity. A direct revision marker is technical metadata for delivery, reporting and recovery. It grants no access to an older result. Apply must reconcile the previous readable-path companion's Current build text with this proposal before publication.

## Publication mapping

| Existing basis | Proposed section | Maintained destination |
| --- | --- | --- |
| Current build baseline and readable paths companion | Current build above | `openspec/specs/suite-foundation/domain-model.md#current-build` |
| Publish generation and the new mode requirement | Publish direct output above | `openspec/specs/suite-foundation/domain-model.md`, Publishing processes |
| Active Preview model addition | Mode-aware Follow preview above | `openspec/specs/suite-foundation/domain-model.md#follow-preview` after reconciling the active overlay |
| Publishing glossary | Retain Current build and Generation links and add Publish direct output in alphabetical order | `openspec/system-architecture/glossary.md`, Publishing |
