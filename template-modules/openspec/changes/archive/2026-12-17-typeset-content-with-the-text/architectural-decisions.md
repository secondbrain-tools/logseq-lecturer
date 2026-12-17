# Architectural decisions: typeset-content-with-the-text

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Use MathJax's own SVG and its em extent instead of the Typst page | No ADR required | A rendering detail inside Publishing's media adapter; the engine (Typst with m-jaxon, no Node) is unchanged. |
| Keep a block's own text with its first child through `block(sticky: true)` | No ADR required | A local typesetting rule of the document renderer. |

## Records and publication mapping

None.

## Consistency and unresolved decisions

No open decision.
