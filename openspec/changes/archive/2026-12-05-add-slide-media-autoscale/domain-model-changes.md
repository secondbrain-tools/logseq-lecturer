# Domain model and language changes: Add slide media autoscale

## Assessment

- **Publishing: change required.** Fitting a Slide's content into its content area is an existing, unnamed runtime behavior. This change gives it authored inputs and an author-visible outcome, so it needs a name. Two additions are proposed below. The user has not yet confirmed the terms; they remain proposals until integration review.
- **Authoring: reuse existing.** The new values are ordinary native fields of a Publication's content. [Edit publication](../../specs/suite-foundation/domain-model.md) and [Install schema](../../specs/suite-foundation/domain-model.md) keep their meanings.
- **Shared: not affected.** The Preview notice concerns the Slide currently displayed and does not name it. Exported HTML does not carry the [Slide reference](../../specs/suite-foundation/domain-model.md#slide-reference), and this change does not add it.
- **Follow preview: reuse existing.** [Follow preview](../../specs/suite-foundation/domain-model.md#follow-preview) keeps its scope, start and completion. The notice is a status of the displayed result, not a step of the process.
- **Diagnostic: not affected.** A [Diagnostic](../../specs/suite-foundation/domain-model.md#diagnostic) is produced by planning or generation and is attached to a source location. Content reduction is measured only in the browser and is not a generation result. It is therefore deliberately not a Diagnostic.

## Changed meaning and terminology

### Fit slide content (addition, Publishing process)

Before: not established. The behavior exists in the browser runtime without a name or a specification.

Proposed meaning: the Publishing process by which the Presentation runtime makes the content of the displayed Slide fit inside its content area. It starts whenever the displayed Slide's layout can change: the Slide becomes current, the stage is resized, media or fonts finish loading, or the content changes. It completes when no measured box overflows beyond the tolerance or the pass limit is reached. It first adjusts media that have Media autoscale enabled. Only then does it apply one uniform content scale to the whole content area. Slides with **Expand content height** do not take part. The outcome is the applied content scale of the Slide (1 when nothing was reduced). The process does not change the Publication, the Generation or the exported files. It repeats for each display and viewport. The [slide-content-fitting specification](specs/slide-content-fitting/spec.md) owns its behavior.

### Media autoscale (addition, Authoring-owned value consumed by Publishing)

Before: not established.

Proposed meaning: an author's choice, for one media content node in presentation output, of how the node takes part in Fit slide content. The values are *Off*, *Shrink first* and *Fill space*. A missing value means Off. The authored or natural size of the medium is its *preferred height*. The *media minimum height* bounds how far Shrink first and Fill space may reduce it. Invariants: the medium's aspect ratio is preserved through the existing media fit; a medium is never reduced below its minimum before the uniform content scale applies; Media autoscale never changes Document output. It has no identity of its own; it is a value of the content node.

## Consequences and open questions

- Code symbols should use the terms recognizably: `fitContent` may keep its name; new helpers use `autoscale` and `minHeight`. The native keys are `presentation_media_autoscale` and `presentation_media_min_height` with paths `media.autoscale` and `media.minHeight`. The choice keys are `off`, `shrink` and `fill`, labelled *Off*, *Shrink first* and *Fill space*.
- Compatibility: purely additive. No existing key, value or meaning changes. Old Publishers ignore the new fields if a newer plugin writes them, which matches how earlier additive extensions behave.
- Open question for integration: whether *Fit slide content* should be listed under Publishing processes or under the Reveal runtime in the implementation map only. The proposal lists it as a process because authors observe its outcome.

## Publication mapping

| Existing source / inspected basis | Proposed section or change-local draft | Maintained destination |
| --- | --- | --- |
| `openspec/specs/suite-foundation/domain-model.md` → Publishing | *Fit slide content* and *Media autoscale* sections in this file | Same file, Publishing section, alphabetical position |
| `openspec/system-architecture/glossary.md` → Publishing table | Rows: *Fit slide content* (Process), *Media autoscale* (Value), each linking to the model anchor | Same table, alphabetical order |
| Native field labels in `apps/logseq-plugin/src/ribbon-model.js` | Labels *Autoscale* and *Minimum height* in the Media group | Plugin source, applied during Apply |
