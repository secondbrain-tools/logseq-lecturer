# Impact of paired development verification

## Reviewed baseline

The [suite implementation map](../../specs/suite-foundation/architecture/implementation-map.md) maps Edit publication to the plugin and Plan output to the packaged Publisher. The [contract ownership index](../../../contracts/README.md) identifies the producer projections and packaged runtime manifest. The [roadmap verification](../archive/2026-12-02-add-presentation-roadmap/verification.md) records the adopted local candidate and the [integration record](../archive/2026-12-02-add-presentation-roadmap/integration.json) describes the published contract. At the start of this assessment, `scripts/suite.py` contained a change-specific workaround controlled by an ignored marker. Roadmap integration retired that workaround after it activated the packaged schema.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `suite-foundation` | Owns development orchestration and the paired Authoring and Publishing inputs. | Contract delta. | The development entry points must enforce compatibility and identify their exact pair. |
| `suite-release-ci` | Builds and qualifies distributed artifacts. | Reuse existing obligations. | Continue checking packaged resources and exact artifact bytes through the current release checks. |
| `authoring-ribbons` | Exposes fields for Edit publication. | Reuse existing behavior. | Plugin field relevance and save behavior do not change. |
| `presentation-contents` in the active roadmap change | Supplies the incident fixture. | Reuse existing behavior. | Roadmap generation and integration status do not change. |

## Boundary assessment

The npm scripts drive `scripts/suite.py`, which composes the existing schema projection generator, bundle verifier, Publisher contract loader and isolated native release harness. Filesystem staging and process launching are orchestration concerns. The producer contract is serialized across the Authoring and Publishing boundary. No cross-context application source dependency or new runtime port is required. The installed Publisher continues to start through the packaged Python entry point.

## Model, architecture, and documentation effects

Reuse existing definitions of Install schema, Edit publication and Plan output. A development manifest or digest is engineering evidence. The owned implementation map needs a paired development binding prepared as a companion. The root README Development section needs one supported workflow and the meaning of startup evidence. Existing user and release procedures retain their roles.

## arc42 impact

The handbook already links the owned implementation map. Review that link and the affected deployment and integration guidance against the proposed map companion. The application context and building block views require no structural changes.

## User documentation impact

| Audience / task | Existing unit | Action |
| --- | --- | --- |
| Developers building and running both components | Root README Development | Document selection, exact startup identity, mismatch recovery and the isolated graph procedure. |
| Authors using a distributed version | User guide and release procedure | Reuse current instructions for matching installed packages. |
