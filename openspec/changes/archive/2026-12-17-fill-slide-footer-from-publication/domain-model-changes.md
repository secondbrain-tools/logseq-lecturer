# Domain model and language changes: fill-slide-footer-from-publication

## Assessment

| Scope | Disposition | Source and reason |
| --- | --- | --- |
| Authoring, process **Edit publication** | Reuse existing | Three more typed fields are edited by the same process; its rule on native typed values applies unchanged. |
| Authoring, process **Install schema** | Reuse existing | The fields are installed by the existing process and its additive rules. |
| Publishing, terms **Template**, **Design profile**, **Publication** | Reuse existing | A Template supplies defaults for fields already (`authoring-defaults`); a Design profile and a Publication set them. |
| Publishing, passage on the presentation footer number (`domain-model.md`, "Slide reference") | Reuse existing | "A presentation footer number identifies a position in a rendered deck." The placeholder `{slide}` shows exactly this number. |
| Publishing, processes **Plan output** and **Publish generation** | Not affected | Scope, start and completion stay as defined. |

## Language

- **No model term and no glossary entry is added or changed.**
- **Footer text.** One of the three texts — left, center, right — that a Presentation shows in the footer of a Slide. The requirement "Fill the footer of a Slide from the Publication" owns the meaning. It is a setting, not a concept of the model.
- **Placeholder.** A name in braces inside a footer text that Publishing replaces. The same requirement lists the placeholders and owns their meaning. The user guide uses the same word.
- **Slide number.** The requirements use "the number of the Slide in the generated Presentation" for the model's "presentation footer number" and keep it apart from **Slide reference**.

## Consequences and open questions

- New public names: the field keys `footer_left`, `footer_center`, `footer_right`, their labels, and the placeholder names. They are identities under ADR-suite-011 and cannot be renamed after release.
- No open question. The lecturer accepted the name `{none}` for an empty slot on 2026-12-14.

## Publication mapping

None. No model or glossary target changes.
