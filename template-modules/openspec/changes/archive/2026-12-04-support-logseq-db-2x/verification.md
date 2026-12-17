# Verification: Support Logseq DB 2.x

## Current Apply conclusion

The Publishing gateway applies the 2.x admission rule and establishes a desktop session with the tested Linux x86_64 Logseq 2.0.2 and 2.0.3 builds. The gateway fixture covers the other version examples and failure paths in the requirement. The rendered installation guide states the compatible range and connection prerequisites.

Integration is complete in the local checkout. The suite foundation requirement and implementation-map binding incorporate the reviewed change. The migration ledger matches the current imported bytes. The native release qualification retains its pinned artifact.

## Integration and closure on 2026-12-04

The user authorized sync and archive. The merged Capture snapshot and plan output requirement matches the delta by statement and by all five scenarios. It retains the installed Publisher scenario and reflects the tested gateway behavior. The published implementation-map row matches the companion. Its bindings were checked against `UiCalls`, the CLI and the production HTTP gateway.

The catalog already registers the requirement and implementation-map owners. The documentation checks rebuilt both configured books and verified local links and anchors. Inspection of the rendered output confirmed the Capture snapshot binding, the existing glossary link and model heading, and the installation guide's version range. The handbook constraints and release guide still describe pinned release qualification. The retired diagnostic is absent from the current Publisher runtime, user guide and main specifications.

The migration ledger records the three scoped hashes and 29 outstanding hashes from the previously archived Setup change. Those 29 paths were changed by commit `2eae17b` and their worktree bytes match that commit. Existing ledger entries for pending preview work and the original import manifest were preserved. `npm run migration:check` verified 3,872 imported files and 211 declared differences. `openspec validate --all --strict` passed all 15 entries before archive. The integration receipt fingerprints the merged requirement, companion publication, and reviewed dependent files. The project close wrapper checks that receipt before the archive move.

## Apply evidence on 2026-12-04

The worktree was based on `2eae17b5c491dca1708a438a3961d37ba064e9c1` with unrelated preview edits. Checks used Python 3.13.7 and Node 24.15.0.

| Check | Result |
| --- | --- |
| `python -m unittest discover -s tests/native -p test_gateway.py` from the Publisher root | The new tests failed against the old gate. All 13 tests passed after implementation. |
| `python -m pytest -q tests/native/test_gateway.py tests/native/test_http_transport.py tests/native/test_repository.py tests/native/test_selection.py tests/native/test_snapshot.py` | 31 tests and 14 subtests passed. |
| Production desktop adapter on loopback | The real `UiCalls` and `http_transport` sent authenticated POST requests to a loopback server replaying captured native responses. A reported 2.0.3 host established a session and returned the requested page. A reported 3.0.0 host returned NATIVE_HOST_INCOMPATIBLE. A wrong token returned NATIVE_AUTH_FAILED. |
| Isolated Logseq 2.0.2 AppImage | SHA-256 `1335725626f6cbfbf3b00b7743a60356d2d7dad123cf00bbf974a9beef556870`. The desktop connection flow read the DB graph UUID and a seeded page through authenticated native HTTP. |
| Isolated Logseq 2.0.3 AppImage | SHA-256 `d01f5dfc0c0eda998e4b9ce3affc12495735c52f26611dee5b530ca8c5b8d4ac`, matching the [official release asset](https://github.com/logseq/logseq/releases/expanded_assets/2.0.3). The desktop connection flow read the DB graph UUID and a seeded page through authenticated native HTTP. |
| `npm run test:architecture` | Passed the production Python and JavaScript dependency checks and 25 supporting tests, including architecture negative controls. |
| `npm test` | Passed 527 plugin tests, 541 Python tests with 70 subtests, and 25 orchestration tests. Pytest reported deprecation and temporary-file cleanup warnings. |
| `npm run contracts:check` and `npm run check` | Passed using the existing Python environment and writable uv cache. |
| `openspec validate --all --strict` | Passed all 15 active changes and specifications. |
| `./scripts/book.sh build` and `docs-check.py` with source and rendered checks | Both configured books built with cached mdBook 0.5.4 and mdbook-mermaid 0.17.1. Source and fresh local HTML links and anchors passed. The connection guidance was reviewed in the complete Install and connect unit and checked in rendered HTML and Markdown. |
| `npm run migration:check` | At Apply it reported three scoped destination hashes and 29 paths outside this change. The scoped candidate patch matched the file hashes and passed `git apply --check`. Integration resolved the recorded differences. |
| Protected paths and dirty work | The pre-Apply and post-Apply path/hash snapshots match for the specification tree, system architecture and catalog. The staged diff and pre-existing unrelated unstaged hunks match the pre-Apply snapshot. The user guide edit adds a separate installation hunk. |

The real host smoke reused the suite harness in a temporary directory, with separate graph profiles, the archived authoring fixture and a random loopback port per run. It exercised the production desktop connection method with test configuration. The other version examples and unsupported hosts were checked via fixtures.
