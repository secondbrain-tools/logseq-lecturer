# Verification for command-line automation

## Current conclusion

Checked on 2026-12-12 on branch `add-command-line-automation`. The basis is commit `19928a3` (planning) plus the Apply edits listed under *Apply write boundary*.

- **Apply outcome:** All Apply tasks 1.1–3.3 are implemented and checked by automated tests in the local checkout, with the limitations below.
- **Decisions:** The maintainer accepted D1–D5 and ADR-suite-014 as proposed on 2026-12-12, decided Q1 (the PDF sits beside `index.html` in an Explicit build location) and Q3 (no further scope; keep it a non-goal). Integration published ADR-suite-014 as Accepted.
- **Checks:** The full test suite, the static checks, the architecture check with its negative controls, strict OpenSpec validation, the migration check and both documentation checks pass (see *Results*).
- **Not run:** The installed-wheel Logseq end-to-end specs that call the command line (`pipeline-native`, `presentation-selection` and the plugin's `installed-export.py` users) need a running isolated Logseq host and were not run. Q4 (which read-only host call reports the installed plugin version) was not verified in the harness; see *Remaining limitations*.
- **Integration:** Completed on 2026-12-12 after the maintainer authorized it ("yes, go please"). See *Integration record*.
- **Acceptance:** This record does not grant acceptance.

## Checked basis

- **Code:** Commit `19928a3` plus the uncommitted Apply edits. `app/cli.py` is replaced by the package `app/cli/`; the console entry point `app.cli:main` is unchanged.
- **Selected deltas:** `specs/command-line-automation/spec.md` (ADDED), `specs/presentation-selection/spec.md` (MODIFIED) and `specs/suite-foundation/spec.md` (ADDED), overlaid on the current baseline. Model revisions: [domain-model-changes.md](domain-model-changes.md). Decision: [ADR-suite-014](architectural-decisions/ADR-suite-014.md).
- **Environment:** Linux, the app's Python 3.13 environment `apps/lecturer-app/.venv`, Tk on display `:0`, Node from the repository's `npm` scripts.
- **Inspection versus execution:** Every row in *Results* was executed unless its method says "Review".

## Results

| Behavior / boundary / mapped target | Command or review method | Actual result |
| --- | --- | --- |
| V1 Publication references | `pytest tests/native/test_cli_references.py` | 8 passed: key, UUID, normalized title, qualified path, ambiguous (exit 4 with candidates), not found, foreign graph, no prefix match |
| V2 Listings equal the desktop sets | `pytest tests/native/test_cli_queries.py` | 7 passed: lists equal `UiCalls.get_publish_pages`, rows, `--by-parent` tree, group order, ambiguous exit 4, `publications show` |
| V3 Catalog listings and Copy template | `pytest tests/native/test_cli_catalog.py` | 4 passed: Theme, Template and App Preset sets equal `UiCalls.get_desktop_composition_choices` for both outputs over the public and fixture catalogs; `catalog show`; `templates copy --add-root` followed by `templates list` |
| V4 Generate request parity and outcomes | `pytest tests/native/test_cli_generate.py` | 15 passed: the CLI request equals the desktop request for the same choices (progress callable excluded); `--force`; direct build fields; group with `--keep-going` and readable problems; stop on first failure; `incomplete`; six usage-error combinations; `--into` with history; `--report`; run overrides not saved |
| V4 Readable problems after a failed generate | `pytest tests/native/test_cli_problems.py` (ported from `export`) | 1 passed: per-Publication `EXPORT_FAILED`, Source location, `problems` with summary, location and technical code, same text line in text mode |
| V5 Check writes nothing | `pytest tests/native/test_cli_check.py` | 2 passed: error exits 1 with the readable problem and an unchanged output tree; warnings pass unless `--strict` |
| V6 Explicit build location | `pytest tests/native/test_explicit_build.py` | 8 passed: flat install, update keeping `CNAME`, readback, foreign and unowned directories refused unchanged, Typst failure keeps bytes, interrupted install rolled back, history rejected before any write |
| V7 Dependency rule | `npm run test:architecture`; `python3 -m unittest scripts.tests.test_architecture` | Passed (20 tests). Negative controls inject an aliased `import tkinter`, `from app.ui import publish_page` and a re-export of `app.ui.ui_calls` through `app.application`; each yields `toolkit-in-cli` and `check()` fails. Without injections only the reviewed lazy `app.cli` → `app.gui` edge remains |
| V8 Watch and Preview | `pytest tests/native/test_cli_follow.py` | 3 passed: `watch` reports started, completed and failed events, keeps going and exits 130 on SIGINT; `preview` prints the ticket URL and exits 143 on SIGTERM with the service closed |
| V9 Settings | `pytest tests/native/test_cli_settings.py` | 9 passed: `--config` > `LOGSEQ_LECTURER_CONFIG` > desktop file; missing default means defaults, missing named file exits 2; token from the named variable; invalid setting exits 2 before connecting and creates nothing; five rejected `set` values leave the bytes unchanged; set/unset keep other keys and the desktop reads the value; token from standard input and never printed; atomic replace; shared layout and watcher rules |
| V10 Retired commands and collection | `pytest tests/native/test_cli_retired.py tests/native/test_cli_collect.py` | 9 passed: `export`/`collect` exit 2 with no standard output, no connection and the replacement command, also after global options; `--help` lists only current commands; `outputs collect` keeps three Generations, `--dry-run` removes nothing, a running job makes it busy (exit 1); `outputs list/show` equal the Artifacts store entries |
| V11 Output contract | `pytest tests/native/test_cli_contract.py` | 14 passed: one `logseq-lecturer/cli-v1` document for ten offline commands, no token in any output, exit 3 without Logseq for four commands, usage errors as JSON with exit 2, text table, `--version` |
| V12 Installed offline smoke | `cli_smoke` in `scripts/release.py`, run against the development environment | Passed: `--version` equals the release version; `version`, `paths` and `themes list` return `cli-v1` documents with status `ok`; no output directory is created. The release workflow runs it for the wheel, the embedded Python and the relocated AppRun |
| V13 Versions and schema state | `pytest tests/native/test_cli_version.py` | 3 passed: complete, outdated (missing media-sizing fields) and not-installed states with the Setup action; offline report; `--check` exits 0, 1 and 3 |
| Desktop behaviour after the moves | `pytest test_ui_pipeline test_gui_async test_performance test_list_grouping test_current_build test_output_lifecycle test_preview test_artifacts_page test_config_editor test_publish_page` | Passed |
| Full suites | `npm test` | Passed: plugin suite, 1053 Python tests and 136 subtests, 72 script tests. Rerun after the Settings dialog delegation: `test_config_editor`, `test_publish_page`, `test_ui_pipeline`, 129 passed |
| Static checks | `npm run check` | Passed: version sync, built-in inventory, plugin checks and build, contracts, Python and JavaScript architecture, documentation |
| OpenSpec | `npx --no-install openspec validate --all --strict` | Passed: 31 items |
| Imported files | `npm run migration:check` | Passed after declaring the reviewed changes and the removal of `apps/publisher/app/cli.py` in `docs/migration/destination-changes.json` |
| Slide references | `python3 scripts/check-slide-reference-impact.py --base main --head HEAD` | Passed after adding the no-impact assessment for `app/native_processor.py` to [impact.md](impact.md#slide-reference-impact) |
| Books | `./scripts/book.sh build`; `docs-check.py --source-only`; `docs-check.py` | Passed; one broken rendered link from the new page to a repository file was found and replaced by a path in text |
| User guide examples | Review against the implemented `--help` texts and the tests above | Each command and option in `user-doc/command-line.md` exists; the settings and retired-command examples were run against a scratch settings file |

## Defects found during Apply

- `--help` listed the retired commands as `==SUPPRESS==`. Fixed; `test_help_lists_only_current_commands`.
- A retired command after a global option (`--config X export …`) gave a generic usage error, and the suggested replacement placed `--config`, `--endpoint` and `--token-env` after the command, where they are not accepted. Fixed; `test_global_options_before_the_retired_command_move_in_front_of_the_replacement`.
- The first CLI `generate` lost the outcomes of earlier Publications when one failed. `generation.generate(record_failures=True)` keeps them; covered by the group tests in V4.

## Deviations from the design

- **V4 depth:** Parity is proven at the request level with a processor double that records `NativeProcessor.export` calls; build bytes from the real renderers and Typst are not compared between desktop and CLI in this suite. The real-host production specs that do compare installed builds were moved to `generate` but not run (see *Not run*).
- **Check publication depth:** `NativeProcessor.plan` captures the snapshot and prepares the target snapshots; it does not run the HTML renderer or Typst. Problems that only these stages find are reported by `generate`. The user guide says so.
- **AutoGenerator:** Kept unchanged; `watch` passes a `Session` facade with the attributes `AutoGenerator` reads instead of changing its constructor to take a request source.
- **Theme rules of the publish page:** The per-output Theme rules of `app.ui.publish_page` remain in the Tk module. The CLI applies the catalog's output compatibility (`desktop_choices`) and its own usage rules. The listings are proven equal (V3).
- **Publisher-not-migrated state in `version`:** Not implemented; the app no longer contains legacy publisher code that could detect it. At integration the state was removed from the requirement *Report component versions* so that the merged spec states only what the app can report.
- **Explicit build location symbol:** Implemented as the `ExplicitBuildWriter` subclass with metadata under `.lecturer`; design, impact, tasks and the model consequences were aligned to it.
- **Architecture exceptions:** Eight `application-concrete` edges from `app.application` to existing adapters (catalog, contracts, config, artifact status, template models) are recorded with owner, rationale and removal trigger in `docs/migration/architecture-exceptions.json`, plus the lazy `app.cli` → `app.gui` desktop start under the new rule `toolkit-in-cli`.

## Apply write boundary

- **Protected paths:** `evidence/protected-snapshot-before.sha256` lists 53 files (`openspec/catalog.json`, `openspec/specs/**`, `openspec/system-architecture/**`). Comparison after Apply with `sha256sum -c`: 51 files unchanged; only the two mapped descriptive pages `building-blocks.md` and `runtime.md` differ. No file was added to or removed from the protected paths (`git status`).
- **Mapped descriptive pages:** `openspec/system-architecture/building-blocks.md` and `runtime.md` changed as mapped in the design. They are descriptive handbook pages, not model, ADR or catalog content.
- **Companion drafts:** [companions/implementation-map.md](companions/implementation-map.md) and [companions/artifact-lifecycle-contract.md](companions/artifact-lifecycle-contract.md). Model and glossary text is staged in [domain-model-changes.md](domain-model-changes.md).
- **Consumers moved:** `apps/lecturer-plugin/tests/e2e/installed-export.py`, `apps/lecturer-app/tests/e2e/production-specs/pipeline-native.spec.mjs` and `presentation-selection.spec.mjs`, `apps/lecturer-app/scripts/migration/check_release_package.py`, `scripts/release.py`.

## Remaining limitations

- Q4 is open: the installed plugin version is reported as `unknown` with reason `HOST_PLUGIN_INFO_UNAVAILABLE`. No read-only host call was verified in the Logseq 2.0.2 harness.
- The installed-wheel end-to-end specs listed under *Not run* must pass in the native release run before the release is qualified.
- Windows signal handling for `watch` and `preview` was not tested.

## Integration record

Authorized by the maintainer on 2026-12-12. Performed on branch `add-command-line-automation` against the baseline of `main` at `1b57788`.

| Step | Target | Result and review |
| --- | --- | --- |
| Requirement merge | `openspec/specs/command-line-automation/spec.md` (new), `openspec/specs/presentation-selection/spec.md` (MODIFIED requirement replaced), `openspec/specs/suite-foundation/spec.md` (requirement appended) | Merged by hand in delta order. Before the merge the presentation-selection delta was corrected: its scenario *Report an unresolved parent* had lost the THEN line that the baseline has; the line was restored. The command-line delta no longer lists `publisher-not-migrated` (see *Deviations*). `openspec validate --specs --strict`: 14 passed. |
| ADR | `openspec/specs/suite-foundation/architecture/ADR-suite-014.md` (Accepted, 2026-12-12); handbook `adr-suite-014.md`, `architectural-decisions.md`, `SUMMARY.md` | Number 014 checked against active changes: `add-tray-icon` already moved to 015. The change-local record now points to the published one. |
| Model and glossary | `openspec/specs/suite-foundation/domain-model.md` (*Explicit build location*, *Publication reference*, *Check publication*, *Current build* sentence); `openspec/system-architecture/glossary.md` (three rows) | Text as staged in [domain-model-changes.md](domain-model-changes.md), with owner references naming the merged requirements. |
| Implementation map | `openspec/specs/suite-foundation/architecture/implementation-map.md` | Applied from [companions/implementation-map.md](companions/implementation-map.md); also *Report problems* now names `app.cli.commands.generate`. A link to the ADR from the map broke in the rendered handbook and was replaced by text. The row *Publishing transition* still names `app.cli`; it belongs to `remove-publisher-transition`. |
| Lifecycle contract | `apps/lecturer-app/contracts/drafts/artifact-lifecycle-contract.json` | `currentBuild.explicitPlacement` added; `currentBuild.cliReport`, `currentBuild.incompletePublication` and `publicationMode.cliReport` restated for `generate`. `npm run contracts:check` passes. |
| Catalog | `openspec/catalog.json` | Entry `command-line-automation` added and ADR-suite-014 registered for `suite-foundation` through `catalog.py` preview and guarded write. `check.py` and `ddd.py check`: ok, no unlisted main specs. |
| Handbook reference | `openspec/system-architecture/building-blocks.md` | Now links the published ADR. |
| Concurrent change | `openspec/changes/remember-list-grouping/specs/presentation-selection/spec.md` | Its MODIFIED block predated this merge and failed `validate --all --strict`. Rebased without changing its meaning (intro sentence, command-line paragraph and scenario copied in) and noted in its `verification.md`. |
| Imported-file record | `docs/migration/destination-changes.json` | Declares the integration edits and the Apply edit of `app/ui/config_ui.py`. `npm run migration:check` passes. |
| Checks after integration | `npx --no-install openspec validate --all --strict`; `./scripts/book.sh build`; `docs-check.py --source-only`; `docs-check.py`; `npm run check`; closure helper | Validation 32 passed; books and both documentation checks pass; see *Closure* for the rest. |

## Closure

`npm run check` passes after integration. `integration.json` was written after this record was final, and `closure.py check --change add-command-line-automation` runs on it before the archive move. Its output is kept outside the change, as the helper README requires; a failing check blocks the archive.

## Follow-up after archive (2026-12-12)

- **Q4 resolved.** In the isolated Logseq 2.0.2 host with the distributed plugin, `logseq.App.getExternalPlugin('logseq-lecturer')` over the HTTP API returned the plugin metadata with `"version": "0.10.0"` and its settings (probe run outside the repository). `version` now reads it through the gateway's read allowlist; the reason `HOST_PLUGIN_INFO_UNAVAILABLE` remains for a host that does not answer. Tests: `tests/native/test_cli_version.py` (matching, different, missing and unanswered plugin; allowlist).
- **Native release suite with the installed package:** `npm run test:e2e` passed 10 of 10 specs (`release-native`, `pipeline-native`, `presentation-selection`, `content-fit`), including `generate` with `--report`, incremental runs and history mode. Fixes needed on the way: the app harness now starts the host with an English locale and on X11, as the plugin harness does; four migration scripts add their own folder to `sys.path` because the specs run them with `PYTHONSAFEPATH=1`.
- **Plugin specs through `installed-export.py`:** `ribbon-profile` passed. `presentation-contents` (reads a history pointer `current.json` that direct mode does not write) and `slide-context-formatting` (expects `width:70%` without the Fixed size media mode) fail on assertions that predate this change; they are not caused by `generate`.

