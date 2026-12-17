# Domain model and language for readable hierarchical output paths

## Assessment

| Scope | Disposition | Basis |
| --- | --- | --- |
| Publishing Publication identity and Generation | Reuse existing | A graph and Publication UUID identify a Publication independently of labels. A Generation still has immutable closure and existing provenance. Its stored location is a filesystem representation. |
| Publishing Current build | Change required | The existing definition anchors a persistent readable location and names earlier ID-based directories. The allocation now has configurable hierarchy and may have prior readable output as well. |
| Publishing Capture snapshot, Publish generation and Follow preview | Reuse existing | Placement acquires native labels through the existing graph session. The triggers, output guarantees, preview lease meaning and process completion criteria remain with the suite foundation requirements. |
| Authoring | Not affected | Native page and block identities and editing behavior retain their meaning. |

## Proposed Current build text

### Current build

The generated file set exposed for filesystem use for a graph and Publication identity. A completed Current build represents the available target closures of one committed Generation. Publisher assigns a location in the selected output directory under its output layout policy. That assignment persists across ordinary rebuilds, label changes and moves in Logseq. Earlier output folders may remain as separate copies. A carried target can retain earlier provenance, and an empty file set can represent a Publication with no available targets. An interrupted filesystem update can leave the directory pending reconciliation.

## Consequences and open questions

The same Publication can have a Current build in more than one selected output directory. The graph label, ancestor labels, numeric suffixes and Generation directory name are location representations. Ownership checks compare native identities from metadata. Internal path components, recorded assignments and graph names gain no identity semantics. The existing glossary entry remains linked to its definition. The suite foundation delta owns the observable allocation and upgrade policy.

## Publication mapping

| Existing basis | Proposed section | Maintained destination |
| --- | --- | --- |
| Existing Current build definition | Current build above | `openspec/specs/suite-foundation/domain-model.md#current-build` |
| Existing glossary link | Verify unchanged definition anchor | `openspec/system-architecture/glossary.md`, Publishing |
