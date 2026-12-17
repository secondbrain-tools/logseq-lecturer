# Architectural decisions: speed-up-the-plugin

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Answer a graph check from the previous one when the gateway made no call in between | No ADR required | An implementation detail of the plugin's gateway; the rule "check the graph before and after each write" is unchanged. |
| Batch reads of entities of one kind; pull only the decoded attributes for the styles | No ADR required | Uses existing gateway queries (`blocks`, `taggedNodes`) with the same validation. |

## Records and publication mapping

None.

## Consistency and unresolved decisions

No open decision.
