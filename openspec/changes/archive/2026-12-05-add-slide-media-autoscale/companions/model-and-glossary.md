# Model and glossary additions

Proposed definitions are in [domain-model-changes.md](../domain-model-changes.md#changed-meaning-and-terminology). Integration publishes them after the terms are reviewed. Apply does not edit the maintained files.

## `openspec/specs/suite-foundation/domain-model.md`, Publishing section

Insert both sections after *Follow preview*. The model sections are grouped by topic, not alphabetically, and Fit slide content belongs with the Preview and Presentation processes.

### Fit slide content

The Publishing process by which the Presentation runtime makes the content of the displayed Slide fit inside its content area. It starts whenever the displayed Slide's layout can change and completes when no bounded box overflows beyond the tolerance or the pass limit is reached. Media with Media autoscale are adjusted first; one uniform content scale follows only for the remaining overflow. Slides with Expand content height do not take part. The outcome is the Slide's applied content scale. The slide-content-fitting specification owns the behavior.

### Media autoscale

An author's choice, for one media content node in presentation output, of how the node takes part in Fit slide content: Off, Shrink first or Fill space. A missing value means Off. The media minimum height bounds reductions. Media autoscale never changes Document output.

## `openspec/system-architecture/glossary.md`, Publishing table

| Canonical term | Kind | Definition |
| --- | --- | --- |
| Fit slide content | Process | [Publishing process](domain-model.md#fit-slide-content) |
| Media autoscale | Value | [Publishing model](domain-model.md#media-autoscale) |

Insert both rows in case-insensitive alphabetical order: *Fit slide content* after *Diagnostic*, and *Media autoscale* after *Generation*.
