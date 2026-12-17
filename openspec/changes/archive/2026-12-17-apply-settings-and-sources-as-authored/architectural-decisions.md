# Architectural decisions: apply-settings-and-sources-as-authored

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Revise `document_heading_numbering` through a new authoring extension | Applies ADR-suite-011 (accepted) | The ADR provides `reviseFields` for changed semantics of a field of an earlier layer. |
| One recycle predicate in the native graph adapter | No ADR required | A rule of reading the graph, local to `app/logseq`. |
| Limit block defaults to text blocks | No ADR required | A resolution rule inside Authoring; its owner is `block-type-defaults`. |

## Records and publication mapping

None.

## Consistency and unresolved decisions

No open decision.
