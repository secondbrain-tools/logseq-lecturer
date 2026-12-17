# Design for paired development verification

## Approach and decisions

Use one preparation and verification path from both `npm run dev:plugin` and `npm run dev:publisher`. With no change selection, verify the integrated checkout. Accept an explicit `--change CHANGE` selection for a checkout with matching staged companions. The two commands use the same validated inputs to report the pair. Replace the unplanned roadmap-specific launcher and ignored activation marker after the verified general path is available.

Declare staged runtime inputs in a change-local machine-readable file. Resolve only files inside the selected change and validate their digests, target package, base manifest and explicit registrations. Reject invalid paths, duplicate registrations with differing bytes and stale or missing companion files. Preserve published manifests and their existing extension order. Stop on incompatible concurrent changes and identify the conflicting inputs.

## Hexagonal realization

### Verify paired development builds / suite foundation

- Bind the two npm commands in `scripts/suite.py` to a shared preparation operation. Keep CLI flags for the harness separate from arguments forwarded to the Publisher.
- Reuse the source projection generation and comparison in `scripts/contracts-check.mjs`, adding an explicit effective runtime manifest location for the developer check. Compare the full producer projections and the consumed field and choice identities against the selected contract. Preserve the existing integrated distribution check and frozen-contract verification.
- Stage staged registrations in temporary packages for the existing runtime loader. Validate with `app.contracts.load_contracts(verify_hashes=True)` inside the same source, module search path, working directory and Python environment that the Publisher start will use. Obtain the manifest digest from the package actually resolved. Keep packaged application startup independent of OpenSpec, Node and development scripts.
- Reuse `apps/logseq-plugin/scripts/verify-build.mjs::verifyBuild` on the bundle actually handed to Logseq. Check the producer and consumer first on the plugin path. Build and verify the plugin before printing its load path. On the Publisher path, fail early for a stale bundle or manifest. Print selection, plugin path and fingerprint, and effective Publisher manifest digest. Compare the loaded build fingerprint on the two components during native verification.
- On failed verification, exit nonzero before launch or plugin handoff. Keep maintenance and release writes behind their existing commands. Discard temporary overlays on process exit.

## Delivery slices and risks

First make baseline and selected-change verification executable through the shared wrappers. Add CI negative controls where failures at the wrapper level are observable. Then replace the local workaround and exercise the real Logseq graph fixture. The roadmap companion's projection digests date to an earlier source state. If concurrent authoring changes invalidate them, use a coherent isolated source selection and establish fresh reviewed evidence. Do not waive the check or substitute newly computed digests for declared inputs.

## Publication and reconciliation mapping

| Basis | Action | Maintained target | Check |
| --- | --- | --- | --- |
| Suite foundation delta | Merge the verified development obligation during integration. | `openspec/specs/suite-foundation/spec.md` | Preserve all existing requirements and compare the adopted behavior. |
| Development composition above | Prepare a focused change-local implementation map companion. | `openspec/specs/suite-foundation/architecture/implementation-map.md` | Verify symbols, module dependencies and the handbook link. |
| Local startup decision | Publish the reviewed ADR and index entry during integration. | `openspec/specs/suite-foundation/architecture/` and `openspec/system-architecture/architectural-decisions.md` | Confirm identifier availability, links and approved status. |

## Verification strategy

| Behavior | Check | Scope |
| --- | --- | --- |
| Baseline and selected pair resolve exactly | Run both development wrappers in an isolated checkout with integrated inputs and with selected staged inputs. Compare bundle fingerprint and the manifest resolved by the launched Python process. | Real bundle, loader and wrapper. |
| Incomplete and stale pairs are rejected | Omit registration, change one choice identity, change a bundle input, and supply conflicting companion registrations in separate fixtures. For each, require a specific failure and no launch or plugin handoff. | Run these tests via the existing `npm test` CI entry point. |
| Roadmap incident is covered | Reuse the isolated Logseq fixture and normal selected startup to install the paired schema and export a publication with a Chapter-only roadmap. Retain the paired input fingerprints and committed artifact evidence. | Real Logseq read-back and Publisher export. |
| Dependencies and frozen inputs | Run `npm run test:architecture`, including its prohibited import controls, and the scoped contract checks. Review that the development harness adds no installed runtime dependency. Compare the protected path snapshot. | Actual source graphs and staged versus baseline bytes. |

## arc42 views

The existing handbook continues to link the owned implementation map. Stage the implementation map and ADR links for integration under the mapping above.

## User documentation plan

| Audience / need | Basis | Action | Checks |
| --- | --- | --- | --- |
| Developers starting the suite and diagnosing incompatible inputs | Root README Development and existing bundle guidance | Update the whole Development section with the integrated and selected paths, identity comparison and disposable graph verification. | Run every documented command in its applicable checkout and check local links. |
| Authors using installed packages | User guide and release procedure | Reuse the established matching-package guidance. | Review for overlap and ensure the development option does not appear as an end-user requirement. |
