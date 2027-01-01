# Dependency review design

## Approach and decisions

Keep the exact SHA-256 of `licenses/review.json` as the approval input. Move the owned source paths to `licenses/project-sources.json` in one reviewed migration. Bind them to their existing component at inspection time. Retain the component terms, notices and third-party digests in the reviewed inventory. Roll back the reader, both input files and the approval record together.

## Hexagonal realization

### Review every dependency change in Release CI

The PR workflow and `scripts/suite.py` call `scripts/license_inputs.py:records`. The adapter reads the checkout, source list, approved records and optional Git base. The pure `scripts/license_review.py` functions validate the declared ownership and compare observed paths and dependency fingerprints. Invalid ownership fails before approval. The existing `require_review` and `approval_problems` checks continue to bind approval to the dependency inventory. `check_entries` checks source bytes against the checkout and libraries against their pins. Candidate qualification still binds the product and companion hashes.

The core imports no adapters. Run the wrapper tests, including their negative architecture controls, the base comparison, the installed wheel check and the project's documented build checks.

## Publication and reconciliation mapping

| Basis | Action and target | Check |
| --- | --- | --- |
| [Requirement delta](specs/suite-release-ci/spec.md) | Integrate the modified requirement in openspec/specs/suite-release-ci/spec.md when authorized. | Retain the existing scenarios and verify the new ownership cases. |
| Ownership binding above | Add the source list read and validation to the dependency paragraph of openspec/specs/suite-foundation/architecture/implementation-map.md at integration. | Reconcile names, CI entry points and tests with the actual modules. |

## User documentation plan

Update LICENSES.md and user-doc/releases.md for maintainers changing project files. Check the commands against real inventory and product inputs and build both configured books. The existing deployment view needs no new navigation.
