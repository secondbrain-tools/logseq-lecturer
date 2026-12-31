# Impact: Render diagrams with Pele

## Reviewed baseline

The protected snapshot covers suite-foundation, suite-distribution, contracts, catalog and handbook. Overlay render-bermaid-diagrams for input semantics and bundle-diagram-converters for offline distribution. Both are still pending publication.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| suite-distribution/spec.md | Distribution supplies the runtime to Publishing. | Replace the pending offline converter requirement. | The engine changes, and presentation colours must also print. |
| suite-foundation/spec.md | Publish generation consumes captured Media. | Retain the pending diagram requirement. | Input and failure ownership do not change. |
| suite-release-ci/spec.md | Qualification exercises installed products. | Retain the product and license gates. | Check real Mermaid output without host tools and report missing Draw.io configuration. |

## Slide reference impact

- `apps/lecturer-app/app/authoring/planner.py` no-impact — The planner combines diagram source blocks into one Media item within a Slide. It does not change which Slides enter the Presentation or their order.
- `apps/lecturer-app/app/logseq/target_snapshot.py` no-impact — Capturing diagram source preserves the outline and the visibility rules used to select Presentation Slides.
- `apps/lecturer-app/app/native_processor.py` no-impact — Choosing the converter affects the rendered asset, not the Presentation projection used to assign Slide references.
- `openspec/changes/render-bermaid-diagrams/specs/suite-foundation/spec.md` no-impact — The diagram requirement governs content within a Slide and failure handling. It introduces no Presentation eligibility, Chapter-start or Contents rules.

## Boundary assessment

Desktop and CLI call NativeProcessor. Only the media adapter knows QuickJS and Pele. No parser, native schema, application port, process, settings or Core import changes are required.

## Model, architecture, and documentation effects

Update the pending packaging decision and the media binding during integration. Keep license evidence and installation instructions consistent.

## arc42 impact

Change the existing Deployment page only. The protected map stays unchanged until integration.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Lecturers publishing diagrams | Supported content and Troubleshooting still prescribe the previous tools. | Describe the included renderer, the wheel's external QuickJS-NG prerequisite and separate Draw.io setup for all installations. |
| Developers and distributors | Development, release, attribution and app setup guidance refer to obsolete inputs. | Update those instructions and check the resulting packages. |
