# Architectural decisions: treat-linked-assets-as-media

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Tell a figure reference from a media link by the asset block's own Caption | No ADR required | A content rule with one home in `slide-context-formatting`; both programs implement it locally. |
| Let the plugin read the blocks that a block's text refers to | No ADR required | Extends an existing read of the outline model (backgrounds already do it); no new port. |

## Records and publication mapping

None.

## Consistency and unresolved decisions

No open decision.
