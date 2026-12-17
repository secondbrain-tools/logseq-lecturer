# Verification

## Local integration on 2026-12-02

The previously merged Publish generation requirement and mapped companions match the current implementation. The user reported manual product verification on 2026-12-01 and requested local archival. The underlying generation commit and stable filesystem publication retain their separate consistency obligations.

- Compared the complete maintained requirement with the delta. The Current build definition, CLI reporting fields, destination order, readable paths and title-derived PDF entrypoint match the implementation and owned lifecycle contract. Reviewed the map against `NativeProcessor`, `OutputLifecycle`, `CurrentBuildWriter` and the real Typst workspace binding.
- Accepted ADR-suite-004 and updated the handbook index. The Current build glossary entry links to the maintained Publishing definition. Reviewed the first-export and recovery procedures, CLI and configuration references, and the existing catalog ownership.
- The previous producer-projection and migration failures cleared on the reviewed baseline. Strict specification validation, `npm run check`, migration, architecture, and both configured books' source and rendered checks passed. The current focused filesystem, lifecycle and desktop pipeline test run passed all 27 tests. The full `npm test` rerun passed 505 plugin tests, 540 Publisher tests with 58 subtests, and 25 tooling tests. The earlier isolated installed and native evidence remains bound to its recorded candidate.

## Integration attempt on 2026-12-01

The user requested archiving after the manual verification. The `suite-foundation` Publish generation requirement was merged with all delta scenarios. The Current build definition, publication bindings, draft lifecycle contract, proposed ADR and handbook navigation were reconciled against the current baseline. The ADR retains its Proposed status. The glossary definition link, configuration and CLI report references, implementation symbols and catalog entry were inspected; the configured books built and source and rendered local links and anchors passed. `openspec validate --specs --strict` passed all nine specifications, and `git diff --check` passed.

Final closure is not claimed. `npm run check` in the active checkout stopped because concurrently modified plugin sources do not match the existing bundle. In the isolated candidate source checkout, it passed the bundle check and stopped at `Unapproved producer projection revision: authoring-contract.json`. `npm run migration:check` in the active checkout found unreviewed destination changes from other work; only the hashes for this integration's mapped targets were updated. Strict validation of all OpenSpec items failed on the separate in-progress `simplify-setup-panel` change, which has no delta yet. Those other changes were preserved. Fresh completion snapshots and project-wide checks must be revisited before archiving.

## Native qualification attempt on 2026-12-01

The subsequent retry outside the sandbox succeeded on Ubuntu 22.04 with the same candidate and pinned Logseq 2.0.2. All three native tests passed: the installed production pipeline, presentation selection, and release lifecycle covering group generation, watcher, preview, graph switching and restart. `scripts/release.py native` exited successfully; the candidate-bound receipt is [native-2026-12-01.json](evidence/native-2026-12-01.json), and the local log is `/tmp/stable-native-retry.log`. This is a local native result, not a release qualification for both required installed platforms. Ubuntu 24.04 was not available on this host and was not tested by this agent. Concurrent work appeared in the main checkout after the candidate was built and is outside this result.

At clean checkout `17fd040215dc93c1700ceba112e91a5c95d51d44`, the existing `dist` candidate again failed the public catalog check. A separate copy under `/tmp/stable-build-qualification` was used to preserve the existing release artifacts and receipts. The plugin, wheel, source archive and AppImage were rebuilt against the current catalog. The Python archives used the locally cached setuptools 80.9.0 with `python -m build --no-isolation`; the AppImage used the pinned cached toolchain and offline dependencies. `scripts/release.py candidate` verified the catalog and captured candidate SHA-256 `891840e7c79c979c369b3f1c64ff95c36ab3839ba5196e73fdb58e65559a6e6f` (wheel SHA-256 `50036b0fe4c5cfc0c130cf9409597a51dd49f25d7b6406b93f2ea8ef385626d4`). This is local test evidence, not a published release candidate.

`scripts/release.py native` installed the candidate wheel and prepared the pinned Logseq 2.0.2 AppImage. In the sandbox Electron failed at `sandbox_host_linux.cc` with `shutdown: Operation not permitted`. The first retry outside the sandbox launched Logseq using a temporary profile, but `node cli.mjs init` failed with `Logseq did not initialize a DB graph` after a Logseq DB worker request timeout. The native Playwright export checks were not reached on that attempt. Logs are `/tmp/stable-native-debug.log` and `/tmp/stable-native-unsandboxed.log`.

## Title-based PDF filename on 2026-11-23

The focused pytest command ran 47 tests covering current-build publication, generation and lifecycle, desktop routing and the real desktop build fixture. It verified title changes at the same folder, the configured character cap and filesystem byte limit, unsafe titles, dependency collisions, legacy `main.pdf` replacement, and the committed PDF entrypoint. The installed wheel with SHA-256 `67bff9bc05b7f42e18fe9c3596976e138ca0989eb1c13a70403bce27cc79f797` exported actual HTML and PDF through an isolated localhost fixture. The CLI reported `Intro to Graphs.pdf`, then `Graph Theory Advanced.pdf` after renaming the publication. The former file was removed from the successful current build. The architecture graph and negative control passed, both configured books and their local anchors passed, and all 13 OpenSpec items validated. The import ledger verified 3,872 paths and 123 changed hashes. The protected snapshot matched.

The full `npm test` rerun passed 483 plugin tests, 461 Python tests and 23 subtests, and 16 script tests using the provisioned Python environment and isolated localhost fixtures.

## Cutover follow-up on 2026-11-23

The first successful Generate now populates the readable destination from the committed generation independently of the earlier output. Focused pytest covered the current-build adapter, generation and lifecycle tests, desktop routing and the production desktop rebuild fixture. It verified the earlier file identities, bytes and ownership record, compatibility for earlier readable reservations, a failed render and a failed installation followed by successful retry at the readable destination. All 44 tests passed. The dependency graph and negative control passed, both configured books and local anchors passed, and the import ledger verified 3,872 paths with 123 reviewed changes. The protected snapshot matched.

## Readable naming follow-up on 2026-11-23

The native filesystem and desktop tests passed for readable names from graph and title, Unicode and punctuation, duplicate names in the same graph, duplicate graph labels, conflicting unrelated directories, and stable paths after a rename or when using pre-existing owned ID paths. The focused final run passed 12 tests. A fresh installed wheel with SHA-256 `888979507e68709f37756b1e9f857e499df750f0f8f6098d7a3f7b860d62329c` exported and rebuilt real HTML and PDF through the CLI against an isolated native HTTP fixture. Its paths matched the graph and publication labels, and a shared asset retained its inode and modification time. The architecture graph, both books and local anchors passed again. The protected snapshot still matched. The import ledger verified 3,872 paths and 123 reviewed changed hashes.

The full suite rerun passed 483 plugin tests, 455 Python tests and 23 subtests, and 16 script tests, using the provisioned Python environment and isolated localhost fixtures.

## Initial incremental build verification on 2026-11-23

Verified on 2026-11-23 on Ubuntu 22.04.5 x86-64, Python 3.13.7 and Typst 0.15.0. Source basis is checkout `aa65953` with the existing staged and unstaged work plus this Apply. The smoke wheel was built from that working checkout in a temporary directory and installed into a fresh environment. Its SHA-256 was `b62395153ea6f29d609928e2313eac3e34d79ca6db603ae999710b87c287edff`. This was a local smoke input outside the release candidate.

## Executed checks

| Check | Result and limits |
| --- | --- |
| `npm test` | Passed with localhost fixture access and the provisioned Python environment (`UV_NO_SYNC=1`, temporary `UV_CACHE_DIR` and pytest base directory). 483 plugin tests, 452 Python tests and 23 subtests, and 16 script tests passed. The initial sandboxed attempt could not bind fixture sockets. |
| Native filesystem and composition exercises | The suite covers stable paths and unchanged file identity, legacy materialization and missing file repair, pre-commit failure, destination conflicts, asset copy isolation, stale job ordering, competing stores, carried and withdrawn targets, owned path shape changes, and retry after installation or cleanup failure. The desktop pipeline test checks group, manual and incremental routing and an explicit store override. Compiler input tests produced the same PDF through real Typst using hard links and copy fallback. |
| Isolated installed wheel | Passed through the installed CLI against a loopback fixture of the native HTTP protocol. Exported HTML and a real PDF, made a content edit, verified both files changed at the same paths, checked the static font inode and mtime, and copied the PDF. Verified output option, YAML and store fallback precedence. This exercised the actual installed app and renderer with fixture data. |
| `npm run test:architecture` | Passed over 112 Python modules and 65 JS modules. The negative control injects a concrete build-writer import into the lifecycle module supplied to the actual dependency scanner and observes the forbidden edge. |
| `npm run migration:check` and `git diff --check` | Passed. The import checker verified 3,872 paths with 122 reviewed changed hashes. Only this Apply's changed entries were refreshed in the existing destination ledger. |
| `npx --no-install openspec validate --all --strict` | Passed for all 13 changes and specifications in this checkout. |
| `sh scripts/book.sh build` and source/rendered `docs-check.py` | Passed for both configured books with the locally cached mdBook v0.5.4 and mdbook-mermaid v0.17.1 on PATH. The initial automatic tool download failed due to unavailable DNS. Checked navigation and local HTML anchors. Reviewed the complete affected first-export and troubleshooting sections, the CLI setup, output and collection sections, and the runtime view. The safe rebuild and copy procedure was exercised through the installed CLI. Opening the desktop window and executing the workflow through its buttons remain part of installed host verification. |
| `npm run check` and `npm run contracts:check` | Blocked by `Producer projection drift: schema-manifest.json` from the unrelated Authoring work already in the checkout. Authoring source and protected contracts were preserved. The architecture and documentation checks were run directly. |
| `npm run test:e2e` | Blocked before launch on the existing release wheel/source archive versus current public catalog. The installed real-Logseq test now asserts stable document paths and static file reuse. No real-Logseq or Ubuntu 24.04 outcome is claimed. |
| Protected paths | Compared contents and file inventory against initial snapshots. Foundation specs, maintained model, glossary and ADR files, catalog, and the owned lifecycle contract were preserved. |

## Repeat-build benchmark

Ran `PYTHONPATH=. .venv/bin/python scripts/benchmark_publisher.py --build-reuse` from `apps/publisher`. The two modes each seeded a cold HTML/PDF export, then rebuilt after a content edit while retaining a deterministic 3 MiB source image. The copy baseline reproduces the prior compiler-workspace copy strategy with the stable-build destination disabled. Both arms share the current generation commit checks. The generation byte count covers dependencies whose manifest storage is `copy` and excludes cache housekeeping and journal metadata.

| Metric | Copy baseline | Incremental |
| --- | ---: | ---: |
| Compiler workspace bytes copied | 9,018,988 | 0 |
| Generation closure bytes marked as copies | 10,910,689 | 10,910,689 |
| Bytes written to the stable build | No stable build | 3,247,461 across 3 files |
| Size of the complete stable build for comparison | 22,414,913 | 22,414,913 |
| Materialize compiler inputs | 0.13 s | 0.03 s |
| Total warm export | 3.652 s | 3.542 s |

About 19.2 MB of the stable file set was reused in place. The net reduction in counted payload writes against the copy baseline was about 5.8 MB. The earlier development run took 3.73 s for the baseline and 4.69 s for the incremental build before redundant verification was reduced. These sampled timings do not establish a general elapsed-time speedup.
