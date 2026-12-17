# Impact of counting Chapter-start slides

## Reviewed baseline

The suite foundation owns [Slide reference](../../../specs/suite-foundation/domain-model.md#slide-reference) and [Number Slides by outline position](../../../specs/suite-foundation/spec.md#requirement-number-slides-by-outline-position). The [implementation map](../../../specs/suite-foundation/architecture/implementation-map.md#diagnostics-and-slide-references) describes separate JavaScript and Python implementations. ADR-suite-005 records the original decision to count authored Slides only. The [Presentation contents specification](../../../specs/presentation-contents/spec.md) owns automatic slide eligibility and suppression. The [Title Slide Visibility overlay](../../default-title-slides-to-presentation/specs/suite-foundation/spec.md) affects which Slides can supply entries. The baseline authoring-ribbons spec owns how the plugin displays and disables reference badges.

## Owners and consumers

| Capability | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `suite-foundation` | Owns the reference and the shared contract exercised by both deployments. | Update the numbering rule and add an ongoing impact review requirement. | The established sequence gains graph-resolved automatic Chapter-start positions. |
| `authoring-ribbons` | Displays reference badges and applies plugin-local display policy. | Update the existing outline requirement. | A Chapter can now display an annotation, with or without a number. |
| `presentation-contents` | Owns effective output membership, generated lists and suppression. | Reuse the rules through references and parity tests. | Export behavior retains its current meaning. |
| `suite-distribution` and `suite-release-ci` | Bind and qualify the paired deployables. | Reuse the requirements and wire the new check into existing verification. | The same graph must produce the same references in both deployments. |

## Boundary assessment

| Process and owner | Entry point and existing boundary | Required reads and consumers | Disposition |
| --- | --- | --- | --- |
| Edit publication / Authoring | `outlineModel` and the outline render adapter use the revision-scoped `outlineReadSnapshot` and graph gateway. | Native order, kinds, parents and selected property bindings. A pure reference evaluator supplies results to the existing badge placement. | Extend acquisition and display. Reuse typed reads and inventory. Keep the existing first-authored-Slide signal distinct. |
| Capture snapshot and Plan output / Publishing | `SnapshotAcquirer._slide_references` walks the full outline before output filtering. `NativeProcessor` consumes the resulting Snapshot. | Equivalent native facts and selected graph profile data. Diagnostic Source locations receive authored Slide references via the existing `slide_references` map. | Extend the pre-filter adapter and shared calculation. Preserve target planning and the diagnostic UUID. |
| Publish generation / Publishing | `TargetPlanner`, `plan_contents` and `PresentationRenderer` generate and render the deck. | Actual template and Publisher inputs, generated placements, Reveal order and footer. | Keep export numbering independent. Use a parity test when both sides have equivalent graph inputs. |
| Review reference impact / suite foundation | Existing suite checks and pull-request CI. | Spec deltas, changed owned source paths and shared vectors. | Add a maintained dependency map and executable review gate. |

## Model, architecture, and documentation effects

Revise the shared Slide reference definition and the associated explanatory clauses of ADR-suite-005 through integration. Preserve diagnostic Source location semantics, including the nearest preceding authored Slide, and keep graph and Publication identities unchanged. The reserved Chapter-start position has no standalone Logseq node. Mapping it to the Chapter UUID provides a stable anchor for the annotation.

Extend the shared test data in `contracts/slide-reference-vectors.json` and preserve old cases as baseline examples. Update `contracts/README.md` and the foundation implementation map at integration. The selected visibility and chapter-start property bindings are reused. The plan introduces no native field, schema migration, HTTP route, export-feedback channel or storage format.

## arc42 impact

The glossary already links the authoritative Slide reference definition. Verify the link after the model changes. Map the reference reader and pure evaluator in the owned implementation map and add the proposed ADR to the existing decision index when approved. The context and deployment views retain their existing two independent deployments.

## User documentation impact

| Audience / task | Existing unit | Action |
| --- | --- | --- |
| Authors locating a Slide or Chapter-start annotation before exporting | User guide, Edit publication settings | Update the reference explanation, the example and the badge toggle behavior. Explain that authored hidden Slides remain findable and footer numbers can differ. |
| Authors looking up a Publisher diagnostic | User guide, Preview and troubleshooting | Cross-link to the reference explanation and preserve the note that diagnostics describe their captured Snapshot. |
| Authors selecting an automatic Contents mode | Presentation roadmap and Chapter contents guide | Add one example of a numbered Chapter and an explanation of the unresolved state. |
| Contributors changing Visibility or contents rules | Root README, Development | Document the impact review, both test runners and the CI check. Keep one map of the owned implementation and test paths. |

## Slide reference impact

- `openspec/changes/*/specs/suite-foundation/spec.md` changed — [Opening scenario](../../../../contracts/slide-reference-vectors.json#number-automatic-opening), [Authoring](../../../../apps/logseq-plugin/src/chapter-start-reference.js), [Publishing](../../../../apps/publisher/app/authoring/chapter_start_reference.py), and [vector test](../../../../apps/publisher/tests/native/test_slide_reference.py).
- `openspec/changes/*/specs/authoring-ribbons/spec.md` changed — [Opening scenario](../../../../contracts/slide-reference-vectors.json#number-automatic-opening), [Authoring](../../../../apps/logseq-plugin/src/chapter-start-reference.js), [Publishing](../../../../apps/publisher/app/authoring/chapter_start_reference.py), and [vector test](../../../../apps/publisher/tests/native/test_slide_reference.py).
- `apps/logseq-plugin/src/authoring-defaults.js` changed — [Opening scenario](../../../../contracts/slide-reference-vectors.json#number-automatic-opening), [Authoring](../../../../apps/logseq-plugin/src/chapter-start-reference.js), [Publishing](../../../../apps/publisher/app/authoring/chapter_start_reference.py), and [vector test](../../../../apps/publisher/tests/native/test_slide_reference.py).
- `apps/logseq-plugin/src/chapter-start-reference.js` changed — [Opening scenario](../../../../contracts/slide-reference-vectors.json#number-automatic-opening), [Authoring](../../../../apps/logseq-plugin/src/chapter-start-reference.js), [Publishing](../../../../apps/publisher/app/authoring/chapter_start_reference.py), and [vector test](../../../../apps/publisher/tests/native/test_slide_reference.py).
- `apps/logseq-plugin/src/outline-controls.js` changed — [Opening scenario](../../../../contracts/slide-reference-vectors.json#number-automatic-opening), [Authoring](../../../../apps/logseq-plugin/src/chapter-start-reference.js), [Publishing](../../../../apps/publisher/app/authoring/chapter_start_reference.py), and [vector test](../../../../apps/publisher/tests/native/test_slide_reference.py).
- `apps/logseq-plugin/src/outline-fields.js` changed — [Opening scenario](../../../../contracts/slide-reference-vectors.json#number-automatic-opening), [Authoring](../../../../apps/logseq-plugin/src/chapter-start-reference.js), [Publishing](../../../../apps/publisher/app/authoring/chapter_start_reference.py), and [vector test](../../../../apps/publisher/tests/native/test_slide_reference.py).
- `apps/logseq-plugin/src/slide-reference.js` changed — [Opening scenario](../../../../contracts/slide-reference-vectors.json#number-automatic-opening), [Authoring](../../../../apps/logseq-plugin/src/chapter-start-reference.js), [Publishing](../../../../apps/publisher/app/authoring/chapter_start_reference.py), and [vector test](../../../../apps/publisher/tests/native/test_slide_reference.py).
- `apps/logseq-plugin/src/structure-context.js` changed — [Opening scenario](../../../../contracts/slide-reference-vectors.json#number-automatic-opening), [Authoring](../../../../apps/logseq-plugin/src/chapter-start-reference.js), [Publishing](../../../../apps/publisher/app/authoring/chapter_start_reference.py), and [vector test](../../../../apps/publisher/tests/native/test_slide_reference.py).
- `apps/publisher/app/authoring/chapter_start_reference.py` changed — [Opening scenario](../../../../contracts/slide-reference-vectors.json#number-automatic-opening), [Authoring](../../../../apps/logseq-plugin/src/chapter-start-reference.js), [Publishing](../../../../apps/publisher/app/authoring/chapter_start_reference.py), and [vector test](../../../../apps/publisher/tests/native/test_slide_reference.py).
- `apps/publisher/app/authoring/slide_reference.py` changed — [Opening scenario](../../../../contracts/slide-reference-vectors.json#number-automatic-opening), [Authoring](../../../../apps/logseq-plugin/src/chapter-start-reference.js), [Publishing](../../../../apps/publisher/app/authoring/chapter_start_reference.py), and [vector test](../../../../apps/publisher/tests/native/test_slide_reference.py).
- `apps/publisher/app/logseq/snapshot.py` changed — [Opening scenario](../../../../contracts/slide-reference-vectors.json#number-automatic-opening), [Authoring](../../../../apps/logseq-plugin/src/chapter-start-reference.js), [Publishing](../../../../apps/publisher/app/authoring/chapter_start_reference.py), and [vector test](../../../../apps/publisher/tests/native/test_slide_reference.py).
- `contracts/slide-reference-vectors.json` changed — [Opening scenario](../../../../contracts/slide-reference-vectors.json#number-automatic-opening), [Authoring](../../../../apps/logseq-plugin/src/chapter-start-reference.js), [Publishing](../../../../apps/publisher/app/authoring/chapter_start_reference.py), and [vector test](../../../../apps/publisher/tests/native/test_slide_reference.py).
- `apps/logseq-plugin/src/contents-settings.js` no-impact — The extraction preserves the local legacy exclusion in the presentation preview.
- `apps/publisher/app/authoring/contents.py` no-impact — The moved list mapping preserves the mode-selected lists in the presentation plan.
- `apps/publisher/app/authoring/presentation_lists.py` no-impact — The extracted mapping preserves the existing mode-selected presentation lists and supplies the same list names to reference evaluation.
- `apps/publisher/app/authoring/planner.py` no-impact — The shared visibility predicate preserves presentation eligibility.
- `apps/publisher/app/authoring/visibility.py` no-impact — The shared visibility predicate preserves the enabled values and the Title Slide fallback in the presentation.
- `scripts/check-slide-reference-impact.py` no-impact — The gate checks review evidence for presentation eligibility without taking part in reference calculation.
- `scripts/slide-reference-impact-paths.json` no-impact — The new registry makes related presentation rules reviewable and does not participate in reference calculation.
- `.github/workflows/ci.yml` no-impact — The pull-request job checks the required presentation eligibility review and continues running both reference consumers.
- `apps/publisher/app/native_processor.py` no-impact — The consistency check compares the graph reference projection across targets and preserves presentation eligibility and artifact manifest inputs.
- `openspec/specs/suite-foundation/spec.md` changed — [Opening scenario](../../../../contracts/slide-reference-vectors.json#number-automatic-opening), [Authoring](../../../../apps/logseq-plugin/src/chapter-start-reference.js), [Publishing](../../../../apps/publisher/app/authoring/chapter_start_reference.py), and [vector test](../../../../apps/publisher/tests/native/test_slide_reference.py).
- `openspec/specs/suite-foundation/domain-model.md` changed — [Opening scenario](../../../../contracts/slide-reference-vectors.json#number-automatic-opening), [Authoring](../../../../apps/logseq-plugin/src/chapter-start-reference.js), [Publishing](../../../../apps/publisher/app/authoring/chapter_start_reference.py), and [vector test](../../../../apps/publisher/tests/native/test_slide_reference.py).
- `openspec/specs/authoring-ribbons/spec.md` changed — [Opening scenario](../../../../contracts/slide-reference-vectors.json#number-automatic-opening), [Authoring](../../../../apps/logseq-plugin/src/chapter-start-reference.js), [Publishing](../../../../apps/publisher/app/authoring/chapter_start_reference.py), and [vector test](../../../../apps/publisher/tests/native/test_slide_reference.py).
