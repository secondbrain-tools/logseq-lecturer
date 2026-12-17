# Domain model and language changes: improve-pdf-readability

## Assessment

| Scope | Disposition | Source and reason |
| --- | --- | --- |
| Publishing, terms **Template**, **Theme**, **Document** | Reuse existing | The change sets values of a Template for one output; no concept changes. |
| Publishing, term **Theme token** (proposed by `declare-theme-tokens`) | Reuse existing | Three tokens are declared under the definition of that change. |
| Authoring | Not affected | No field is added. |

## Language

- **No model term and no glossary entry is added or changed.**

## Consequences and open questions

- New public names: the tokens `document-font`, `document-text-size` and `document-page-margin` of Suite Default. A Theme refers to them by name; renaming them later breaks such a Theme.
- No open question of the model.

## Publication mapping

None. No model or glossary target changes.
