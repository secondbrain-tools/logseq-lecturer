# Domain model and language changes: Unify media sizing

## Assessment

- **Publishing: change required.** The maintained model (`openspec/specs/suite-foundation/domain-model.md`) and the glossary (`openspec/system-architecture/glossary.md`) define no media sizing term today; this was checked by search for "media" on 2026-12-05. The active change `add-slide-media-autoscale` proposes *Fit slide content* (a process) and *Media autoscale* (a value) as change-local drafts that are not yet published. This change:
  - adds three value terms;
  - withdraws the *Media autoscale* draft;
  - changes which media take part in *Fit slide content*.
- **Authoring: reuse existing.** Retired inputs, Setup and the contextual menu keep their meaning. The native field keys are storage representations, not domain terms: `media_fit` stays the key of Media cropping, and `presentation_media_width` keeps its key as the width of a Fixed size.
- **Not affected:** Slide, Publication, Presentation, Document, Diagnostic and the background media values.

## Changed meaning and terminology

### Media size (addition, proposed)

- **Before:** not established. Size resulted from Media fit, the width and height fields, template rules and, in the draft, Media autoscale.
- **Proposed meaning:** an author's choice, for one media content node and one output, of how large the medium renders.
  - **Presentation choices:** Fit to slide, Fill free space, Fixed size and Original size. A missing value means Fit to slide.
  - **Document choices:** Text width, Original size and Fixed size. A missing value means Text width.
- **Invariants:**
  - The two outputs never share a Media size value.
  - Fixed size uses only the output-specific width and height of the same output.
  - In the Presentation, only Fit to slide and Fill free space take part in *Fit slide content* before the uniform content scale.
- **Behavior:** [media-sizing](specs/media-sizing/spec.md) and [slide-content-fitting](specs/slide-content-fitting/spec.md).

### Preferred media height (addition, proposed)

- **Before:** not established. In effect it was the authored height, or a hidden template cap of 500 px.
- **Proposed meaning:** the height at which a medium with Fit to slide starts before Fit slide content. It is the author's value when one is set. Otherwise it is the template's declared value: 500 px in Suite Default. It is always limited by the column width at the picture's proportions.

### Media cropping (addition, proposed; replaces the user-facing meaning of Media fit)

- **Before:** *Media fit*, an undefined field term with Contain, Cover and Natural. It decided both the frame size and how the picture fills the frame.
- **Proposed meaning:** an author's choice, shared by both outputs, of how a picture fills a Fixed size frame whose proportions differ from the picture's: Show whole image or Fill frame and crop edges. It has no effect for other Media size choices. The storage key `media_fit` with the values `contain` and `cover` is kept. The value `natural` is retired; its meaning moves to the Media size choice Original size.

### Media autoscale (withdrawn draft)

The draft term from `add-slide-media-autoscale` is not published. Its choices map to Media size as follows:
- Shrink first becomes Fit to slide.
- Fill space becomes Fill free space.
- Off becomes Fixed size or Original size, depending on intent. Stored values are not converted (user decision, 2026-12-05).

### Fit slide content (meaning change of a draft process)

The process keeps its scope, start and completion criteria. The media that give up or take height are now those with Presentation Media size Fit to slide or Fill free space, instead of those with Media autoscale Shrink first or Fill space. Fixed size and Original size media keep their size, and only the uniform content scale applies to them.

## Consequences and open questions

- **Requirements:** the new `media-sizing` capability, and the removed and modified requirements of `slide-content-fitting`.
- **Code symbols:**
  - The modes `shrink` and `fill` in `content-fit.js` become `fit` and `fill`.
  - `media_autoscale_attrs` is replaced by a size-mode function in `block_renderer.py`.
  - Comments in `native-runtime.js`, `content-fit.js` and `native_preview.py` use *Fit slide content* and keep it.
- **Current docs:** `user-doc/README.md` (see [impact.md](impact.md#user-documentation-impact)).
- **Compatibility:** stored values of retired fields stay in graphs and are ignored with the existing `RETIRED_INPUT` warning. Configuration and API compatibility is not required (user decision, 2026-12-05).
- **Translations and aliases:** none exist for these terms.
- **Open:** whether *Original size* should stay a separate Presentation choice or become Fixed size without values. The proposal keeps it, because "the size of the file" is a distinct author intent. The specs treat it as decided unless the user objects in review.

## Publication mapping

| Existing source / inspected basis | Proposed section or change-local draft | Maintained destination |
| --- | --- | --- |
| `add-slide-media-autoscale/companions/model-and-glossary.md` (draft *Fit slide content* and *Media autoscale*) | `companions/model-and-glossary.md` (created in Apply): replaces *Media autoscale* with *Media size*, *Preferred media height* and *Media cropping*, and revises the *Fit slide content* paragraph | `openspec/specs/suite-foundation/domain-model.md`, Publishing section, after *Fit slide content* |
| `openspec/system-architecture/glossary.md`, Publishing table | Same companion: rows *Media cropping*, *Media size* and *Preferred media height*, with links to the model sections, inserted alphabetically. No row for *Media autoscale*. | `openspec/system-architecture/glossary.md` |

If `add-slide-media-autoscale` is integrated first and publishes *Media autoscale*, the integration of this change removes that section and its glossary row.
