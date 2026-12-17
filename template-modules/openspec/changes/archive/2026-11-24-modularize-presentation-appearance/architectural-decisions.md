# Architectural decisions: modularize-presentation-appearance

## Assessment

| Choice | Disposition | Reason |
| --- | --- | --- |
| Installed and local Theme composition and captured resources | Reuse existing proposed ADR-suite-003 from the prerequisite change | The edge stylesheet follows the same ownership, validation and capture. Verify actual decision status when integrating. |
| Typed Title Slide style and Theme-owned edge region | No new ADR required | Both are additive contracts under the existing Theme and Template arrangement. The scoped behavior and compatibility decisions belong to the specs and design. |

## Records and publication mapping

No new ADR or status change. Reconcile references to the existing catalog decision at integration.

## Consistency and unresolved decisions

The shared renderer owns the frame, visibility and title structure. The Theme owns the visual treatment and any edge asset declarations. The existing Table and layout controls retain their meanings. Full legacy Standard Vscode Reveal migration remains a separate acceptance decision.
