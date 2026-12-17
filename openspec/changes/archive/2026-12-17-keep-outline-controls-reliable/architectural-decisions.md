# Architectural decisions: keep-outline-controls-reliable

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Repeat a timed-out refresh in `OutlineControls`, not every read in `LogseqGateway` | No ADR required | A local choice of one component; the gateway contract and its time limit stay as they are. |
| Raise a failed parent read from `outlineModel` instead of returning "no controls" | No ADR required | Corrects a result inside one module boundary; callers already handle read errors. |

## Records and publication mapping

None.

## Consistency and unresolved decisions

No open decision.
