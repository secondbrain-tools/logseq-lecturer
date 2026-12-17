# Tasks for command-line automation

Preconditions: `resolve-main-window-critique` is committed; ADR-suite-014 and the open questions in the [proposal](proposal.md) are decided. Checks V1–V12 refer to the [design verification strategy](design.md#verification-strategy).

## 1. Foundation and boundary checks

- [x] 1.1 Snapshot protected paths (`openspec/specs/**`, `openspec/catalog.json`, maintained ADRs) into `evidence/protected-snapshot-before.sha256`; preserve existing dirty work.
- [x] 1.2 Classify `app.application.*` as application and `app.cli.*` as composition in `scripts/architecture.py`; forbid `tkinter`, `app.gui`, `app.ui` from both; add negative controls (direct import, alias, re-export) and prove they fail (V7).

## 2. Working slices

- [x] 2.1 Shared boundary: move selection, catalog, generation request, Theme rules, outputs helpers, settings validation, Copy template orchestration, problem grouping, version and staleness logic into `app.application`; make desktop callers delegate; make `AutoGenerator` take a request source; make `YamlConfig.save_config` atomic. Existing desktop tests pass; new unit tests for moved logic. *(AutoGenerator and the publish-page Theme rules stay in place; see verification.md § Deviations.)*
- [x] 2.2 CLI skeleton: package `app/cli/`; global options, settings resolution, envelope, exit codes, `--version`, `version` with schema state and `--check`, `status`, `paths` (V9, V11, V13); verify in the isolated Logseq 2.0.2 harness which read-only host call reports the installed plugin version, and record the result for Q4. *(Q4 not verified in the harness; reported as `unknown`, see verification.md.)*
- [x] 2.3 Select presentations from the command line: `publications list/show`, `groups list`, `--by-parent`, reference resolution (V1, V2).
- [x] 2.4 Catalog queries: `templates/themes/presets/app-presets list`, `catalog show` (V3); `outputs list/show`.
- [x] 2.5 Generate and Check publication: `generate` with references, `--group`, `--parent`, `--all`, overrides, `--outputs none`, `--artifact-root`, `--force`, `--keep-going`, `--report` and the build fields of the lifecycle CLI report; `NativeProcessor.plan` and `check` (V4, V5, V10).
- [x] 2.6 Retire `export` and `collect`: add `outputs collect` with `--dry-run`; replace both old commands with exit-2 hints; delete the old `export` code; move `installed-export.py`, `test_cli_problems.py` and `check_release_package.py` to the new commands; run the affected Logseq end-to-end specs with the installed wheel where available (V10). *(Moved; not run without an isolated host, see verification.md.)*
- [x] 2.7 Explicit build location: `ExplicitBuildWriter` in `app.artifacts.current_build`, `generate --into` (V6).
- [x] 2.8 Long-running commands: `watch`, `preview` with signal handling (V8).
- [x] 2.9 Settings and templates: `settings show/get/set/unset`, `templates copy [--add-root]` (V9, V3).
- [x] 2.10 Installed composition smoke in `scripts/release.py` (V12).

## 3. Documentation and evidence

- [x] 3.1 Create `user-doc/command-line.md`, update `user-doc/SUMMARY.md`, `user-doc/README.md`, `user-doc/themes.md`, `apps/lecturer-app/README.md` (with the `export`/`collect` migration table), `apps/lecturer-plugin/tests/e2e/README.md`, `apps/lecturer-app/docs/native-config.example.yaml`; update `openspec/system-architecture/building-blocks.md` and `runtime.md`; build books and run docs-check.
- [x] 3.2 Stage companion drafts in the change (implementation map rows, lifecycle contract clause, model and glossary text); compare protected snapshots.
- [x] 3.3 Record commands, revisions, results and limitations in `verification.md`; fill `integration.json` with pending states.

## Integration handoff - not executed by Apply

Separately authorized integration merges the three requirement deltas; publishes the model and glossary entries ([mapping](domain-model-changes.md#publication-mapping)), ADR-suite-014 ([mapping](architectural-decisions.md#records-and-publication-mapping)), the implementation map and lifecycle contract clause ([mapping](design.md#publication-and-reconciliation-mapping)); reconciles handbook navigation and the catalog; then runs `closure.py` before archiving.
