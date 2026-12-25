# Domain model and language for faster generation and preview

## Assessment

| Scope | Assessment | Basis |
| --- | --- | --- |
| Publishing Generation and Publish generation | Reuse existing | Delivery and verified reuse operate on the existing immutable closure. The pointer is authoritative across renderer, stable build and preview boundaries. |
| Publishing Capture snapshot | Reuse existing | Session validity and captured bytes retain their meaning when the capture adapter can prove reuse. |
| Publishing Follow preview | Reuse existing | The maintained Publishing model now defines the process for both Direct Output and Generation History. The glossary already links to the definition. |
| Authoring | Reuse existing | Native edits, schema and projections retain their meanings. The optional plugin message is a technical observation for Publishing. |

## Publication mapping

Reuse the [Follow preview process](../../specs/suite-foundation/domain-model.md#follow-preview) and its [Publishing glossary entry](../../system-architecture/glossary.md#publishing). These cover live selection and retained pins. The earlier proposed definition predates Direct Output and would narrow that coverage. Delivery tokens, file versions, resource sets and cache entries remain technical representations.
