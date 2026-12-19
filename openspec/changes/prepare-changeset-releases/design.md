# Release preparation design

## Application and adapters

Release CI owns version preparation. The root npm scripts invoke the installed Changesets CLI for fragment creation and status. The plugin is the single product workspace. The private root is outside the workspace selection and the demo and two test harnesses have independent versions. The root changelog supplies the history for the workspace writer. The adapter moves the result back to the root once it checks the planned heading and package version.

The npm commands and the tag workflow enter through scripts/prepare_release.py. It passes the CLI plan and changelog text to scripts/release_policy.py. That module decides whether the proposed version and notes match the suite and imports only the regular expression library. The driver binds Git and Changesets through subprocesses. Distribution retains VERSION as its input. scripts/suite.py synchronizes npm and Python files and checks them against VERSION. The plugin build refreshes tracked output. scripts/license_inputs.py checks the dependency inventory and approval before any push.

The local preparation path stops before Git writes. The release path checks clean main, runs the project checks, stages only known version files and consumed fragments when bumping, and pushes the reviewed commit and one matching tag atomically. Explicit refspecs and disabled tag following keep unrelated tags local. An existing tag stops preparation. A failed push can leave a local commit and tag for inspection.

The release workflow verifies the pushed tag and notes before building. The existing qualification and verification jobs produce verified-release. Only the subsequent draft job has repository write access. It checks downloaded hashes and selects the current section again. The GitHub CLI receives an existing tag, draft mode, notes and the downloaded files. No product rebuild occurs in the draft job.

## Verification and documentation

| Reader and need | Basis and delivery | Check |
| --- | --- | --- |
| Contributors describe a change. | README.md and DEVELOPMENT.md point to .changeset/README.md. The workspace configuration and CHANGELOG.md show the selection and result. | Exercise status and a mixed bump with real fragments and inspect the generated headings and links. |
| Maintainers prepare, recover and publish a release. | user-doc/releases.md follows the npm commands and the release workflow, including the prepared version and failed push paths. | Run both release paths against a local remote. Check duplicate tags, dirty files, pending fragments, tag mismatch and changed checksums. Inspect the rendered instructions. |
| Architects review repository write access. | openspec/system-architecture/deployment.md describes the handoff from qualification to a draft. | Inspect the job dependency, permissions, CLI arguments and dispatch guard. Check source and rendered links in both books. |

scripts/tests/test_release_preparation.py exercises the actual CLI, Git workspace, plugin build, locks, notes and the forbidden subprocess dependency in the Python module graph. Keep real GitHub writes outside local verification.

## Integration handoff

Reconcile the prerequisite license qualification change before merging the suite-release-ci delta. Review the release policy in openspec/README.md and the suite-foundation implementation map for the new commands and the post-verification write boundary. Protected publication, references and final acceptance remain separate.
