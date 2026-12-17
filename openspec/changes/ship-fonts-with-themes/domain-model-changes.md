# Domain model and language changes: ship-fonts-with-themes

## Assessment

| Scope | Disposition | Source and reason |
| --- | --- | --- |
| Publishing, terms **Template**, **Theme**, **Base theme** | Reuse existing | A Theme "supplies appearance for a compatible Template" (`openspec/specs/suite-foundation/domain-model.md`). Font files are one more kind of appearance resource, beside the cover, the logo and the stylesheet that a Theme already supplies. |
| Publishing, term **Theme token** | Reuse the proposal of `declare-theme-tokens` | That change defines a token with "the type of the value". The type `font` is a further value type; the definition needs no new sentence. The definition is not yet published; this change depends on it. |
| Publishing, processes **Plan output** and **Publish generation** | Not affected | Their scope, start and completion stay as defined. |
| Authoring | Not affected | The field **Theme font** keeps its meaning: the author names a family, and Publishing decides what is available. |

## Language

- **No model term and no glossary entry is added or changed.**
- **Font family, font file, face.** The requirements use these words in their ordinary typographic sense: a family is a named group of faces, a face is one weight and style, and a font file holds a face. They are not terms of the model.
- **Available family.** A description used by the requirement "Use the font families that a Template or Theme ships", which states when a family is available. It is not a model term.
- **Bundled family.** DejaVu Sans and DejaVu Sans Mono, which the Lecturer app ships with its own hash manifest (`apps/lecturer-app/app/fonts/manifest.json`). The word follows the user guide ("packaged font families").

## Consequences and open questions

- The user guide's sentence "Supported packaged font families are `DejaVu Sans` and `DejaVu Sans Mono`" changes its content, not its terms (`impact.md`, "User documentation impact").
- No public key, command or stored value is renamed. The manifest key `fonts` is new.
- No open question.

## Publication mapping

None. No model or glossary target changes.
