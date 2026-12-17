# Domain model and language changes: add-inverse-slide-variant

## Assessment

| Scope | Disposition | Source and reason |
| --- | --- | --- |
| Publishing, terms **Template** and **Theme** | Reuse existing | A Template "supplies structure" and a Theme "supplies appearance for a compatible Template" (`openspec/specs/suite-foundation/domain-model.md`). The Template declares which variants exist; the Theme supplies their colours. |
| Publishing, term **Theme token** | Reuse the proposal of `declare-theme-tokens` | The three inverse colours are tokens of the type `color`. |
| Authoring, processes **Edit publication** and **Install schema** | Reuse existing | One more typed field is edited and installed by the existing rules. |
| Publishing, processes **Plan output** and **Publish generation** | Not affected | Scope, start and completion stay as defined. |
| A model term for the variant | Not added | The model has no term for the Title Slide style either, which is the same kind of thing: a named presentation choice that a Template supports. The requirement owns the meaning. |

## Language

- **No model term and no glossary entry is added or changed.**
- **Slide variant.** A named colour treatment of a whole Slide in the Presentation, with the stable IDs `standard` and `inverse`. The requirement "Render a Slide in a variant that the Template supports" owns the meaning.
- **Distinction.** A Slide variant is not the Slide type (Standard, Title), not the Title Slide style (Plain, Banner), and not the View or Tone of an element. The user guide states the difference where the control is explained.
- **Dark Slide.** A Slide whose text colour is lighter than its background colour. The same requirement defines it. An inverse Slide is dark with a light Theme and light with a dark Theme.

## Consequences and open questions

- New public names: the field keys `slide_variant` and `chapter_start_variant` with the choices `standard` and `inverse`, the manifest key `slide-variants`, the tokens `inverse-background`, `inverse-text` and `inverse-accent`, and the attributes `data-slide-variant` and `data-slide-scheme`. The field keys and their choices are identities under ADR-suite-011.
- No open question.

## Publication mapping

None. No model or glossary target changes.
