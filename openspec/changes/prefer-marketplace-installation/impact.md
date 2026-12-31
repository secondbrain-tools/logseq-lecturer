# Impact of recommending the Marketplace

## Reviewed baseline

The basis is checkout `85475d5`, the [implementation map](../../specs/suite-foundation/architecture/implementation-map.md#product-website-tooling), [contract ownership](../../../contracts/README.md), the [plugin metadata](../../../apps/lecturer-plugin/package.json) and the [listing evidence](proposal.md#decisions-and-risks). No active change modifies the website requirement. The separate paired development build proposal concerns checkout inputs. Preserve its scope and any concurrent edits to setup or upgrade guidance.

## Owners and consumers

| Capability under `openspec/specs/` | Relationship and disposition |
| --- | --- |
| `product-website` | Change the installation path requirement. Its current source-only scenario remains relevant. The example and build guarantees stay intact. |
| `suite-distribution` | Reuse the component names, coordinated release and single plugin ZIP. The packaged README changes the bytes of a future ZIP, which remains subject to ordinary qualification. |
| `suite-foundation` and `authoring-setup` | Reuse Install schema, Setup review, confirmation and status. Installing or updating the plugin does not complete graph setup. |
| `suite-release-ci` | Keep qualification and maintainer publication separate. The website consumes no candidate files. |
| `demo-graph` | Keep the explicit local build exercise in `demo/graph/tour/02-set-up.yaml`. The hosted short tour is already independent of the installation method. |

## Boundary assessment

For Find the installation path, reuse the static build, file and rendering bindings [mapped in design](design.md#hexagonal-realization). Logseq and GitHub are destinations for readers. Neither is called by the site build. Keep the existing Setup and desktop connection boundaries. The site and book tests need to distinguish the recommended route from the manual instructions.

## Model, architecture, and documentation effects

The [language assessment](domain-model-changes.md) and [decision assessment](architectural-decisions.md) find no changed definitions or contracts. There are no configuration, API, alias or translation changes.

### arc42 impact

The opening of `openspec/system-architecture/deployment.md` currently directs everyone to the ZIP. Align that paragraph with the two installation methods. The packaging and draft sections, implementation map, diagrams and indexes still apply.

### User documentation impact

| Reader and task | Current gap and response |
| --- | --- |
| First-time author | The website, root README and Install and connect disagree about which steps to skip. Lead with the Marketplace and separate the alternatives from shared setup. |
| Returning author | Update an existing graph and the packaged plugin README assume manual replacement. Branch on how the plugin was installed before returning to shared graph checks. |
| Developer or maintainer | Development describes the ZIP as universal. Keep unpacked development instructions specific to local builds and preserve release ownership. |

The [documentation map](design.md#user-documentation-plan) identifies the affected sections, links, screenshots and review scope.
