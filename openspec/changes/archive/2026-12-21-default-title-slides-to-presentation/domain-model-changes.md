# Domain model and language changes: Title Slide visibility

## Assessment

| Scope | Disposition | Basis |
| --- | --- | --- |
| Publishing, Plan output | Reuse existing | The foundation model already distinguishes native values and target eligibility. The new policy combines existing Slide Type and Visibility values. |
| Authoring, Edit publication | Reuse existing | The native contract already distinguishes unset and explicit values, including Title, `presentation` and `show`. The ribbon presents a different fallback for one type. |
| Capture snapshot and Publish generation | Reuse existing | Snapshot inputs, target plan boundaries and commit semantics are sufficient. |

## Changed meaning and terminology

The meanings and stored identities of Title, Presentation only and Always are unchanged. The Plan output delta specifies the new eligibility of a Title Slide with unset Visibility.

## Consequences and open questions

Published documents can omit existing Title Slide branches that previously used the generic fallback. An author can explicitly select Always to include the branch again. Existing references to the foundation model remain valid. No new terms, aliases or unresolved model decisions were identified.

## Publication mapping

The existing model and glossary remain sufficient. Publish the behavior through the owning specification deltas.
