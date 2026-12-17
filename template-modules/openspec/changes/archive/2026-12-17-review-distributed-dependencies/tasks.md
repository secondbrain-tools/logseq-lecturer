# Tasks: Review distributed dependencies

## 1. Review every dependency change

- [x] 1.1 Preserve existing dirty work and snapshot protected paths including missing, added and generated files before running builds or generators. Reconcile the current catalog and toolchain against the design's inspected basis.
- [x] 1.2 Write the dependency-change cases from the design verification strategy. Implement the pure suite review comparison and prove production module coverage with the forbidden import controls.
- [x] 1.4 Bind the input and product adapters to the local suite commands and pull request workflow. Demonstrate rejection and correction of a new indirect package and a changed vendored file through real builds.

## 2. Supply notices and sources

- [x] 2.1 Test and generate scoped notices for the wheel, sdist, plugin and AppImage. Check independently copied scripts and fonts in a generated presentation using the design's actual packaging checks.
- [x] 2.2 Implement the desktop Help reader. Prove offline lookup, explicit external access and recovery on the installed packages using the recipient access checks.
- [x] 2.3 Build the corresponding source archive with verified inputs and scripts. Follow its instructions from a clean directory, including retrieval and comparison of covered MPL files.
- [x] 2.5 Align first-party app and plugin grants on GPL-3.0-only. Check packaged metadata, full texts, plugin source access and retained third-party notices.

## 3. Verify preview materials

- [x] 3.1 Generate the external notices and CycloneDX inventory. Validate the schema, dependency paths, artifact scopes and material digests against independently inspected product bytes.

## 4. Document and prepare integration

- [x] 4.1 Deliver the mapped contributor, deployment, installation and release guidance. Review whole pages and navigation, run both configured book builds and source and rendered checks, and record safe procedure results and exceptions.
- [x] 4.2 Prepare the change-local implementation map update and check actual bindings. Compare protected snapshots and verify that no unrelated changes were overwritten.
- [x] 4.3 Record revisions, commands, results, unresolved checks and limitations in verification.md. Prepare integration.json with pending integration states and references to the design, model and decision assessments.

## Scope transfer on 2026-12-17

The maintainer accepted a separate release qualification change. Original tasks 1.3, 2.4 and 3.2 remain open as tasks 1.1, 2.1 and 3.1 in `complete-release-license-qualification`. Their evidence and remaining limits are recorded in verification.md. This handoff grants no release approval.

## Integration handoff

The two requirement deltas and implementation map cover the reviewed tooling and distribution behavior. See integration.json for the maintained targets and verification.md for the scope of acceptance.
