# Impact: Review distributed dependencies

## Reviewed baseline

At 1bf0c86 the suite foundation implementation map, ADR-suite-001/002/003, LICENSES.md, contracts/README.md and the distribution and release CI specs establish separate deployments and exact-byte qualification. Account for the active changes slim-the-appimage, ship-fonts-with-themes and animate-demo-dice. Derive actual inclusions from the selected build. The local 0.10.0 AppImage predates some catalog edits and the local plugin hash differs from candidate.json. Neither qualifies a new pair.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| suite-release-ci | PR checks and release workflow consume review records. | Contract delta | Review dependency changes and reject unverified materials. |
| suite-distribution | Packages and users consume license information. | Contract delta | Extend release names and supply inventory, sources and offline access. |
| suite-foundation | Authoring and Publishing supply build inputs. | Implementation and map only | The product model and native schema stay stable. |
| interactive-app-components | Exported assets can contain bundled code. | Verification only | Existing asset declarations carry required files. No browser interface change is proposed. |

## Boundary assessment

- Add a suite release check driven by scripts/suite.py and both CI workflows. Suite tooling owns pure comparison of reviewed records with observed contents. Filesystem, archive, lockfile and native inspection adapters supply facts. Extend scripts/release.py candidate, qualification, assembly and check with the same comparison. Preserve the existing receipt and checksum consumers.
- Extend distribution packaging through scripts/appimage.py, the wheel package data and the plugin's existing LICENSE payload. Reuse scripts/builtin_inventory.py for approved catalog paths. Extend the installed checks and scripts/tests/test_release.py. A wheel dependency resolved by an installer can differ from the AppImage's locked copy.
- Extend the desktop Help menu in apps/lecturer-app/app/gui.py. The installed resource reader and user-initiated URL opener belong to desktop delivery. No CLI, Logseq API, schema, output ownership or configuration key changes are needed. Check exported resources via the real Publishing renderer and catalog materializer.

## Model, architecture, and documentation effects

The existing glossary leaves release metadata with the release procedure. No definition, translation, alias, shared contract or model revision follows. Reconcile the implementation map's contract and qualification ownership and required checks. Keep release policy in the two deltas.

## arc42 impact

Update the deployment page for companion delivery and its link to qualification. The existing views of independent packages, constraints, diagrams and ADR index still apply.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Contributors reviewing new libraries | README.md links LICENSES.md, which only names the grants. | Extend that route to the review procedure. |
| Maintainers verifying a candidate | user-doc/releases.md lists four files and a catalog review. | Update the whole sequence through manual upload and reconcile the inventory instructions. |
| Recipients inspecting licenses offline | user-doc/README.md covers installation and Help. | Add access and source retrieval in the existing guide. Retain the current book navigation. |
