# Auto Generate verification

## Current conclusion

On 2026-12-30 both fixes passed their regression tests. Publishing captures the edited bytes even when file timestamps coincide, and an empty desktop selection gives up its locks after the worker finishes the previous run. Apply is complete. Integration and acceptance remain pending.

## Checked basis

The basis is the working changes over PR #3 at `1a97c33`, the [two added scenarios](specs/suite-foundation/spec.md) and the existing Publishing model. Tests used Linux and Python 3.13. The broader run used an isolated copy of that revision with the same production changes, a separate Python environment and local socket access. The final focused run exercised the PR worktree directly.

## Results

From `apps/lecturer-app`, run the following with the project dependencies.

- `python -m pytest -q tests/native/test_{materialization,ui_pipeline,app_components,watcher,automatic_publication,selection,performance}.py` passed all 181 tests.
- `python -m pytest -q tests/native/test_publish_readiness.py tests/native/test_publish_page.py -k 'readiness or auto_generate or automatic or select_none or invalid_selection'` passed 26 tests on a Tk display.
- `python -m pytest -q tests/native/test_materialization.py tests/native/test_ui_pipeline.py -k 'same_tick_edit or releases_last_selection or reuse_regular_files or automatic_claims or desktop_auto_generate'` passed seven cases, including the final assertions and a subprocess lock check.

The first run of the four new cases failed against the original implementation. Both resource paths returned the initial fingerprint and both selections rejected the second desktop with `AUTO_GENERATE_IN_USE`. The tests use real files with controlled clock values. They check the edited CSS bytes against a fresh capture and retain the fast path for stable files. The session tests use real locks and substitute group resolution and export. They check empty selections, invalid settings with retained selections and reacquisition.

A separate worker probe held the export callback during cancellation. Another worker could claim the same Lecture only after the first processed the empty selection. A catalog replay through `TargetSnapshotBuilder.prepare` also matched uncached HTML after an equal-size edit.

## Semantic and boundary review

From the repository root, `npm run check` passed, including frozen runtime contracts, plugin build verification and dependency checks across 167 Python modules, 81 plugin modules and six website modules. The 39 existing Python exceptions were unchanged. `python3 -m unittest discover -s scripts/tests -p 'test_architecture.py'` passed 23 tests including forbidden watcher imports. `npx --no-install openspec validate --all --strict` passed all 30 items.

Reviewed the path from the monitor through `NativeProcessor` to `TemplateMaterializer` and from `AutoGenerator` through the desktop session to `AutomaticClaims`. File reuse depends inward on the same application policy as template observation. Selection validation still reports the existing error. No export starts for an empty selection. The CLI retains its own selection semantics.

## Documentation and protected paths

Inspected the mapped runtime, quality requirements, implementation map and user guide, including tray navigation, selection and conflict recovery. Publishing glossary links and term ordering remain unchanged. No maintained prose or navigation required an edit. In the isolated copy, `./scripts/book.sh build` and both source-only and rendered runs of `python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py` passed. The Mermaid preprocessor reported a version warning. Checked the rendered Automatic updates, Follow changes in Preview and glossary links. No live Logseq authoring or full release qualification was performed.

The PR worktree started clean. Before and after Apply, the SHA-256 of sorted file checksums under the following paths was `02a6b8d5b6ab8a5d1874627bcf1b192b0842314c05e9b619a859c02ed94f3b28`. Reproduce it from the root with GNU tools.

```sh
find openspec/specs openspec/catalog.json openspec/system-architecture contracts apps/lecturer-app/app/contracts apps/lecturer-app/contracts apps/lecturer-plugin/docs -type f ! -path '*/__pycache__/*' -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum
```

The [handoff](tasks.md#integration-handoff) remains pending. No baseline sync, companion publication, archive or deployment was performed.
