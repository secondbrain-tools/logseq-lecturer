# Contract ownership

Authoring owns the native schema and projections in apps/lecturer-plugin/docs. Publishing owns output/lifecycle contracts in apps/lecturer-app/contracts/drafts and packaged runtime copies in apps/lecturer-app/app/contracts. These existing paths remain authoritative. No competing editable copy is introduced here.

Run `npm run contracts:check` to verify the frozen baseline and published producer projections. Changes require an explicit OpenSpec delta and new qualification. Runtime access uses packaged resources only.

Authoring owns the Theme, Title Slide style, document heading numbering,
App Component, [Presentation contents](../apps/lecturer-app/app/contracts/presentation-contents-authoring-extension.json),
[Slide media autoscale](../apps/lecturer-app/app/contracts/slide-media-autoscale-authoring-extension.json),
[Media sizing](../apps/lecturer-app/app/contracts/media-sizing-authoring-extension.json),
[Compatibility retirement](../apps/lecturer-app/app/contracts/compatibility-retirement-authoring-extension.json),
[Date format](../apps/lecturer-app/app/contracts/date-format-authoring-extension.json),
[Slide footer](../apps/lecturer-app/app/contracts/slide-footer-authoring-extension.json),
[Slide variant](../apps/lecturer-app/app/contracts/slide-variant-authoring-extension.json),
[Logo](../apps/lecturer-app/app/contracts/logo-authoring-extension.json),
[Image reference retirement](../apps/lecturer-app/app/contracts/image-reference-retirement-authoring-extension.json),
[Document heading numbering scope](../apps/lecturer-app/app/contracts/document-heading-numbering-scope-authoring-extension.json)
[Layout names](../apps/lecturer-app/app/contracts/layout-names-authoring-extension.json),
[Lecture names, revision 28](../apps/lecturer-app/app/contracts/lecture-names-authoring-extension.json)
and [Figure captions, revision 29](../apps/lecturer-app/app/contracts/figure-captions-authoring-extension.json)
revisions. The packaged [runtime manifest](../apps/lecturer-app/app/contracts/manifest.json)
identifies the active projections in their application order. The Lecture names revision changes displayed names while preserving the `publication` and `publication-group` keys. The caption revision uses `insertProperties` to extend earlier types without rewriting their frozen definitions. Revisions add types and
fields; since Media sizing, a revision may also replace the record of an earlier field
(`reviseFields`) to retire it, retire a choice, or change its labels, placement and
activation. Revisions never remove a field or choice and never change its identity or
scope ([ADR-suite-011](../openspec/specs/suite-foundation/architecture/ADR-suite-011.md)). The contract
check compares the final state of every added or revised field with the producer
projection, validates the latest approved projection hashes and reproduces the
archived freeze independently.

Publishing owns the [App Component browser interface](../apps/lecturer-app/MODULAR_TEMPLATES.md#declare-a-native-app-component).
The versioned interface extends the frozen Publishing capability and
materialization contract through the app manifest declaration and captured
module entry. The existing frozen contract remains the basis for historical
vectors.

The suite foundation owns the shared vectors for the *Number Slides by outline position* requirement. They cover authored Slide positions, Chapter-start outcomes and first authored Slide identity. The Authoring and Publishing test suites each execute every case. [Requirement](../openspec/specs/suite-foundation/spec.md#requirement-number-slides-by-outline-position) · [Shared vectors](slide-reference-vectors.json)

The suite foundation also owns the path registry used by the pull-request impact check. Its entries identify rule and implementation paths for review. The development guide describes the review workflow. [Path registry](../scripts/slide-reference-impact-paths.json) · [Development guide](../DEVELOPMENT.md#review-slide-reference-impact)
