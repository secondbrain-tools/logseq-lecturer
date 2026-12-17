# Domain model and language changes: retire-image-text-fields

## Assessment

| Scope | Disposition | Source and reason |
| --- | --- | --- |
| Authoring, processes **Edit publication** and **Install schema** | Reuse existing | Fields change their status; the processes and their rules are unchanged. |
| Publishing, processes **Capture snapshot**, **Plan output** and **Publish generation** | Not affected | Fewer inputs are read; scope, start and completion stay as defined. |
| Publishing, term **Diagnostic** | Reuse existing | The warnings are diagnostics with a source location, as defined. |
| Publishing, term **Chapter contents** and **Presentation roadmap** | Not affected | The lists keep their meaning; only an accompanying image input goes. |

## Language

- **No model term and no glossary entry is added or changed.**
- **Retired.** Used as the authoring contract and the requirement "Disclose retired inputs without offering them for editing" use it: the field keeps its identity, is not offered, and its stored values are kept and ignored.
- **Image address.** A text that names an image by a path, a file name, an asset reference or a web address. The word is used by the requirements of this change and by ADR-suite-019; it is not a model term.
- **Slide background block, Block background block.** The existing block types `Slide.Background` and `Block.Background`.

## Consequences and open questions

- The label of `slide_background` changes to "Slide background color". Its key and path stay.
- A new warning code, `RETIRED_VALUE`, joins `RETIRED_INPUT`, `RETIRED_CHOICE` and `RETIRED_TYPE`.
- No open question about language.

## Publication mapping

None. No model or glossary target changes.
