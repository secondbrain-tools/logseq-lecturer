# Architectural decisions: refresh-suite-default-slides

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Change the look of Suite Default in place instead of adding a second Template or Theme | No ADR required | A design choice inside one catalog artifact. It is reversible by a later change of the same files, and the baseline already guarantees that committed generations and user copies keep their bytes. Recorded in the proposal; status: proposed. |
| Keep every changed rule inside the template and override three renderer rules there | No ADR required | Applies the existing boundary: the renderer's resources serve every Template, a Template owns its look. Recorded in design. |
| Read the canvas scale from the published Reveal instance in the template's `layout.js` | No ADR required | The script already uses that instance; no new dependency or interface is introduced. Recorded in design. |

## Records and publication mapping

None.

## Consistency and unresolved decisions

No open decision. The accent colour of the Theme `default` is decided (proposal, "Decisions and risks") and is no architectural decision.
