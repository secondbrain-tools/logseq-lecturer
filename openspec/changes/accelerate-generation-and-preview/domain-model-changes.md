# Domain model and language for faster generation and preview

## Assessment

| Scope | Assessment | Basis |
| --- | --- | --- |
| Publishing Generation and Publish generation | Reuse existing | Delivery and verified reuse operate on the existing immutable closure. The pointer is authoritative across renderer, stable build and preview boundaries. |
| Publishing Capture snapshot | Reuse existing | Session validity and captured bytes retain their meaning when the capture adapter can prove reuse. |
| Publishing Follow preview | Change required | The implementation map already names this process, while the model has no corresponding entry. The proposal makes its boundary explicit. |
| Authoring | Outside the change | Native edits, schema and projections retain their meanings. |

## Proposed model text

### Follow preview

Follow preview is the Publishing process through which a browser displays the Presentation for a selected Publication and observes subsequent committed revisions. It starts when the browser opens the Publication's live preview link and ends when the browser stops following it. A pinned preview selects a particular Generation. The behavior of live and pinned previews is specified by the foundation Follow preview requirement.

## Consequences and compatibility

Short links, render-ready measurements, file versions, resource sets and browser cache entries are technical representations. Publication identity continues to scope previews within a graph. The live browser state tracks freshness and the displayed Generation. A carried Presentation retains its original build identity. Legacy preview paths remain valid as specified in the foundation delta.

## Publication mapping

| Existing basis | Proposed section | Maintained destination |
| --- | --- | --- |
| Publishing Follow preview row in the owned implementation map | Follow preview text above | `openspec/specs/suite-foundation/domain-model.md`, Publishing |
| Established Publishing glossary order | Follow preview process entry linking to its model heading | `openspec/system-architecture/glossary.md`, Publishing |
