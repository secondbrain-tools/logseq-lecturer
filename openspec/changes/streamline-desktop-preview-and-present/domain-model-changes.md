# Domain model and language assessment

## Assessment

Reuse the Publishing model for [Follow preview](../../specs/suite-foundation/domain-model.md#follow-preview), Current build, Presentation and Generation. Window identity is temporary desktop state. Single Window and Browser are display choices. Neither is a publication mode, service, Lecture property or new domain entity.

## Changed meaning and terminology

| Desktop wording | Current meaning | Proposed owner |
| --- | --- | --- |
| Preview | Opens a live Presentation in the default browser. | [Choose where Preview opens](specs/suite-distribution/spec.md#requirement-choose-where-preview-opens) adds a remembered destination to Follow preview. A Browser Pane named Preview retains its existing meaning. |
| Present in Publish | Opens previously generated slides. | [Generate and present one Presentation](specs/suite-distribution/spec.md#requirement-generate-and-present-one-presentation) becomes the default. Generate and Present remains its explicit menu name. |
| Present existing slides | The old Present behavior has no distinct label. | [Present the generated slides](specs/suite-distribution/spec.md#requirement-present-the-generated-slides) retains the existing opening operation under a precise label in Publish and Artifacts. |

## Consequences and publication mapping

Ctrl+Shift+P changes meaning. Ctrl+Shift+Enter remains an alias for the incremental action. Update the desktop controls, bindings, help, tests and English procedures together using the [design map](design.md#publication-and-reconciliation-mapping). No stored Lecture, published data, external API or configuration key is renamed. The new private preference is additive.

The [Publishing glossary](../../system-architecture/glossary.md) already indexes Follow preview via the included domain model. Keep its entry and target. The two existing desktop operations retain their owning requirement names and anchors in `openspec/specs/suite-distribution/spec.md`. These UI labels introduce no additional named domain process or glossary definition. No protected model companion is needed.
