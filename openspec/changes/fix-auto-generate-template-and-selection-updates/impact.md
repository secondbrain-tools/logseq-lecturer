# Impact on Publishing

## Reviewed baseline

The basis is `1a97c33` on PR #3. The earlier Auto Generate changes are archived. The active changes do not own these corrections. The [implementation map](../../specs/suite-foundation/architecture/implementation-map.md) and accepted ADR-suite-023 retain their current roles.

## Owners and consumers

| Capability | Disposition | Affected boundary |
| --- | --- | --- |
| `suite-foundation/spec.md` | Modify two existing requirements. | Auto Generate selects Lectures and captures their template resources for Publish direct output and Publish generation. |
| `presentation-selection/spec.md` | Reuse the selection contract. | The desktop already distinguishes selected Lectures and groups. Clearing either leaves no work. |

## Boundary and documentation assessment

The desktop drives the existing worker. Resource capture uses the filesystem and a bounded cache. The worker holds advisory locks under the artifact root. The [design](design.md) maps both bindings and the affected reading paths. Follow preview still observes committed output. CLI selection, the Logseq plugin, configuration, packaged contracts and the publication sequence remain unchanged. No new glossary entry, translation, diagram or installation step is needed.
