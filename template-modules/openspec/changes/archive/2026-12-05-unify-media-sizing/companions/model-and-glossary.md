# Model and glossary changes

Proposed definitions and their assessment are in [domain-model-changes.md](../domain-model-changes.md#changed-meaning-and-terminology). Integration publishes them after `add-slide-media-autoscale` has been integrated. Apply does not edit the maintained files.

## `openspec/specs/suite-foundation/domain-model.md`, Publishing section

Replace the section *Media autoscale* (published by `add-slide-media-autoscale`, if it was integrated first) with the three sections below. Insert them after *Fit slide content*, and revise the *Fit slide content* paragraph as shown.

### Fit slide content (revised paragraph)

The Publishing process by which the Presentation runtime makes the content of the displayed Slide fit inside its content area. It starts whenever the displayed Slide's layout can change and completes when no bounded box overflows beyond the tolerance or the pass limit is reached. Media whose Presentation Media size is Fit to slide or Fill free space are adjusted first; one uniform content scale follows only for the remaining overflow. Slides with Expand content height do not take part.

### Media size

An author's choice, for one media content node and one output, of how large the medium renders. Presentation: Fit to slide, Fill free space, Fixed size or Original size; a missing value means Fit to slide. Document: Text width, Original size or Fixed size; a missing value means Text width. The two outputs never share a value. Fixed size uses only the width and height of the same output. Only Fit to slide and Fill free space take part in Fit slide content.

### Preferred media height

The height at which a Presentation medium with Fit to slide or Fill free space starts before Fit slide content: the author's value, or the template's declared value (500 px in Suite Default). It is limited by the column width at the picture's proportions.

### Media cropping

An author's choice, shared by both outputs, of how a picture fills a Fixed size frame with both width and height whose proportions differ from the picture's: Show whole image or Fill frame and crop edges. It has no effect for other Media size choices. Its storage key remains `media_fit`.

## `openspec/system-architecture/glossary.md`, Publishing table

Insert in case-insensitive alphabetical order, and remove a *Media autoscale* row if one was published:

| Canonical term | Kind | Definition |
| --- | --- | --- |
| Media cropping | Value | [Publishing model](domain-model.md#media-cropping) |
| Media size | Value | [Publishing model](domain-model.md#media-size) |
| Preferred media height | Value | [Publishing model](domain-model.md#preferred-media-height) |

*Media cropping* and *Media size* follow *Generation*; *Preferred media height* follows *Plan output*. The row *Fit slide content* from `add-slide-media-autoscale` stays.
