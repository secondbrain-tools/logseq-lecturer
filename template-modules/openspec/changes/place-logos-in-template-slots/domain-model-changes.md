# Domain model and language changes: place-logos-in-template-slots

## Assessment

| Scope | Disposition | Source and reason |
| --- | --- | --- |
| Publishing, term **Theme token** | Reuse the proposal of `declare-theme-tokens` | A logo slot is a token of the type `image`. The definition names "the type of the value" and needs no new sentence. |
| Publishing, terms **Template**, **Theme**, **Base theme** | Reuse existing | A Theme already "supplies appearance for a compatible Template", including image files. |
| Publishing, term **Snapshot** and process **Capture snapshot** | Reuse existing | A snapshot is the captured input of a generation. The Logo blocks of the Design profile become part of that input; the term's meaning does not change. |
| Authoring, processes **Edit publication** and **Install schema** | Reuse existing | One more block type and two fields are edited and installed by the existing rules. |
| A model term for the logo or the slot | Not added | The model has no term for a Slide background block or a cover either. The requirements own the meaning. |

## Language

- **No model term and no glossary entry is added or changed.**
- **Logo slot.** A place in an output where a Template shows a logo. In the requirements a slot is an image token whose name begins with `logo-`. Suite Default has the slots Title Slide and corner.
- **Logo block.** A block with the type Logo directly under a Design profile, holding one image. The requirement "Take a logo from the Design profile" owns the meaning.
- **Dark Slide.** As defined by `add-inverse-slide-variant`: a Slide whose text colour is lighter than its background.

## Consequences and open questions

- New public names: the token type `image`; the tokens `logo-title`, `logo-title-dark`, `logo-corner`, `logo-corner-dark` and `logo-corner-height`; the block type key `logo` (name `DesignProfile.Logo`); the field keys `logo_use` and `logo_slides` with their choices. The type key, the field keys and the choices are identities under ADR-suite-011.
- No open question. The lecturer accepted the two fields of the Logo block and the corner at the top right on 2026-12-14.

## Publication mapping

None. No model or glossary target changes.
