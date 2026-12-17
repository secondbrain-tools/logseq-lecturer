# Architectural decisions: Streamline the content ribbons

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| ADR-suite-001, Snapshot monorepo with owned deployment boundaries | Reuse existing | Accepted. All changes stay inside the plugin deployment and inside Authoring. |
| ADR-suite-011, Retire and revise authoring fields through versioned extensions | Reuse existing | Accepted. It governs any later change to the fields behind the linked settings. This change retires and revises no field, which is why the schema candidates are non-goals. |
| Pure presentation model with a separately checked view and save boundary | Reuse existing | Established by the implementation map sections "Task-oriented Edit publication binding" and "Enforced dependencies". The new linking module joins the existing pure subset under the same executable rule. |
| Linked and split presentation instead of a global output switch or tabs per output | No ADR required | A reversible presentation choice within one context. The comparison is recorded in `design.md`, and the behaviour is specified in the delta. |
| Completing a plain number with `em` in the input path | No ADR required | An input convenience in Authoring. The stored grammar and the unit meanings in Publishing are unchanged. |

## Records and publication mapping

No record is created, superseded or published. The ADR index keeps its entries.

## Consistency and unresolved decisions

The delta in `specs/authoring-ribbons/spec.md` owns the behaviour. `design.md` owns the field mapping, the Join order and the module placement. `domain-model-changes.md` records that the new terms are presentation wording.

One author confirmation is open and blocks the Layout part of the linked settings only: whether the document diagnostics that a shared Centered stack or Rows layout produces are acceptable. A later decision to merge or retire layout, alignment, font or cropping fields falls under ADR-suite-011 and needs its own change.
