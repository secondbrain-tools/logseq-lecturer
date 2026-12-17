# Architectural decisions: Remove the Publisher transition features

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| Temporary transition features and their removal | No ADR required | The archived change `rename-to-logseq-lecturer` decided them as temporary and scheduled this removal (proposal and design, "Transition features (temporary)"). This change applies that decision. |
| ADR-suite-001 and ADR-suite-002 | Reuse existing | The deployment split and the packaged contract boundaries are unchanged. |
| Architecture-check allowances for the transition | No ADR required | They were scoped exceptions with the removal trigger "remove-publisher-transition"; the trigger is reached and the allowances are deleted. |

## Records and publication mapping

No records or ADR index entries require publication or supersession.

## Consistency and unresolved decisions

The three spec deltas own the removed and changed behavior; the domain model assessment owns the retired term; the design owns the deletions and checks. No decision is open.
