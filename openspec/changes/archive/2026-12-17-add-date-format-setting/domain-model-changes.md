# Domain model and language changes: add-date-format-setting

## Assessment

| Scope | Disposition | Source and reason |
| --- | --- | --- |
| Publishing, term **Publication** | Reuse existing | The date is metadata of a Publication; its meaning does not change, only its written form. |
| Authoring, processes **Edit publication** and **Install schema** | Reuse existing | One more typed field is edited and installed by the existing rules. |
| Publishing, processes **Plan output** and **Publish generation** | Not affected | Scope, start and completion stay as defined. |

## Language

- **No model term and no glossary entry is added or changed.**
- **Date format.** The setting that chooses the written form of a generated or fixed date. The requirement "Show the date of a Publication in its date format" owns the meaning and the list of formats.
- **Date mode.** The existing setting Date with its modes Generation, Fixed, Custom text and None. The requirements keep "date mode" and "date format" apart.

## Consequences and open questions

- New public names: the field key `date_format` with the choices `numeric`, `iso`, `long-de`, `long-en`, `month-year-de` and `month-year-en`, and the metadata member `dateIso`. The field key and the choices are identities under ADR-suite-011.
- No open question.

## Publication mapping

None. No model or glossary target changes.
