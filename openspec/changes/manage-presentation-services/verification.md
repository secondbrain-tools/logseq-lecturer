# Verification of presentation services

## Apply conclusion

The local app, plugin and reference modules implement the editor and preview example, reusable service declarations, provider selection, rehearsal and desktop controls. The real local pair and independent HTTP attachment passed. Docker container qualification remains open under task 3.3. No image download was authorized. The native release wrapper lacked an AppImage. These results do not grant release approval or close this change.

The [dependency review follow-up](../separate-project-source-from-dependency-review/verification.md) resolved the pending inventory approval on 2027-01-01. Release qualification remains separate.

The combined suite retained one intermittent tray geometry failure, reproduced on the unchanged base revision. See [combined checks](#combined-checks-after-review).

## Scope and protected material

Apply on 2026-12-31 used `codex/lecture-tag-actions` at `42ddc334c956727fd5008e37218076881c5e6278`. It retained the uncommitted Browser Pane overlay and the separate Project steps plan. The checked-out authoring revisions are 30 for Browser Panes and 31 for service references. The selected [design](design.md) and [requirement delta](specs/presentation-services/spec.md) govern this work. No Workspace, Project step, shared installation or deployment was applied.

The [pre-edit inventory](evidence/protected-snapshot-before.sha256) covers all 70 files in the baseline specifications, catalog, handbook model, glossary, decision includes and status index. A repeated sorted SHA-256 inventory matched. The absent capability directory and handbook decision include remained absent. The [prepared companion text](design.md#prepared-companion-text), [model mapping](domain-model-changes.md#publication-mapping) and [proposed decision](architectural-decisions.md#records-and-publication-mapping) await separate publication and reconciliation.

## Review corrections

The review on 2026-12-31 covered six failures in the combined local implementation.

- `test_presentation_services.py` opens live and pinned views of the same generation with the same cookie and different selections. A live poll and both renewals preserve the two session IDs and their separate permissions. The older deck request uses a same-origin referrer. A failing executable starts once across a read, a renewal and another read. A new desktop opening permits one further attempt.
- The same module checks missing and cyclic dependencies alongside an available independent service. `test_service_providers.py` withdraws and restores the URL for a domain preset when its provider loses and regains readiness.
- A Lecture rehearsal starts the captured code-server and Vite project from verified resources. The generated hashes stay unchanged. A missing folder and a runtime root used as the web project fail before starting a dependency. A mismatched digest also fails. The Logseq pair fixture now saves `demo`.
- `test_docker_services.py` simulates failed release at shutdown and on recovery. The desktop reports the outstanding service after the session is gone. Recovery preserves its journal. The real engine inspection passed without a pull. Task 3.3 remains open.

With the installed browser cache, code-server and Vite available, the following run in an isolated Xephyr and KWin desktop passed 248 cases and skipped the one preloaded-image case. It includes a real Chromium edit and save in the local editor and verification of the served result in Vite.

```sh
cd apps/lecturer-app
LECTURER_TEST_LIVE_EDIT=1 LECTURER_TEST_DOCKER_ENGINE=1 .venv/bin/python -m pytest -q -rfs --tb=short --basetemp="$(mktemp -d)" tests/native/test_{presentation_services,docker_services,service_providers,runtime_sessions,browser_layout,config_editor,artifacts_page,preview,publish_page,tray_window}.py
```

### Combined checks after review

The plugin bundle fingerprint is `5c8f4303d90fe098`. The current `npm run check` passed, including 86 bundle input hashes, 24 contract vectors, 63 license records and 99 catalog files. The app wheel was rebuilt and installed in a fresh virtual environment with frozen dependencies. `python3 scripts/builtin_inventory.py` verified the wheel's catalog.

From `apps/lecturer-app/tests/e2e`, with `LECTURER_ACCEPTANCE_PYTHON` pointing to that interpreter, the following command passed 19 cases including five Browser Pane tests.

```sh
../../../../node_modules/.bin/playwright test --config production.config.mjs browser-panes.spec.mjs content-fit.spec.mjs preview-status.spec.mjs
```

A preceding run observed one extra frame navigation in the direct Auto Generate PDF test. The case passed three consecutive isolated repetitions on the same wheel and passed in the combined run. The cause remains unconfirmed.

In an isolated Xephyr and KWin desktop, `npm test` passed 685 plugin tests and 73 demo tests. The Python run reported 1,611 passes, 147 passing subtests, two Docker skips and one failure. It began before the last focused test additions. The separate 248-case run above covers those additions. `npm run test:architecture` passed the dependency controls and all 115 wrapper tests. `npm run website:check` passed four tests. `npm run test:ribbon -w logseq-plugin-lecturer` passed, including 15 Setup browser checks. The disposable Logseq test also passed with the updated pair.

The failing case was `tests/native/test_tray_window.py::test_minimizing_hides_the_window_in_the_tray`. After restoring the window, the measured position was sometimes the origin. Five standalone runs of `.venv/bin/python -m pytest -q` on that case failed twice in the working tree and three times on the unchanged app exported from `42ddc33` with `git archive`. The current `tests/native/test_tray_window.py` module passed all 23 cases together. The aggregate command remains red. No tray code or assertion was changed.

`OPENSPEC_TELEMETRY=0 npx --no-install openspec validate --all --strict` passed all 38 items. The source-only documentation check, `./scripts/book.sh build` and the rendered documentation check passed for both books. The existing Mermaid version warning remained. The review matched the updated lock and rehearsal instructions against the controls and the session description against the two opening routes. The protected inventory remained unchanged.

## Initial Apply evidence from 2026-12-31

The following results record the implementation before review.

### A and C. Session behavior and providers

The first regression reproduced the failure caused by enabling a runtime belonging to another Lecture. The resulting tests distinguish the filtered desktop grant from an explicit unauthorized session request. They check a pinned opening against a different generation, a changed selection in one browser, a detached server with an explicit empty selection, authenticated status, stale delivery rejection and stop followed by start.

From `apps/lecturer-app`, with code-server 4.109.2, Vite 7.3.8, the local Docker CLI and the Playwright browser cache available, the final command passed 96 cases and skipped the preloaded-image test.

```sh
LECTURER_TEST_LIVE_EDIT=1 LECTURER_TEST_DOCKER_ENGINE=1 .venv/bin/python -m pytest -q --tb=short --basetemp=$(mktemp -d) tests/native/test_{presentation_services,docker_services,service_providers,runtime_sessions,browser_layout,config_editor,artifacts_page,preview}.py
```

- Chromium opened the real editor and the Vite endpoint. Editing and saving `demo/index.html` changed the second page's heading. Restarting Vite preserved the editor. Stop revoked its binding. The published file hashes remained identical. The local Vite executable came from a temporary installation outside this checkout.
- A separate module with a shell script served a temporary project. A modified script required review. A failed second launch released the editor. An automatic port collision retried after cleanup. A fixed busy port failed. The earlier editor launch and an explicit port remained usable.
- The external HTTP fixture returned a failing status after connection and survived disconnection. Tests also cover denied restarts, invalid profiles, cancellation, bounded process cleanup, configuration persistence and per-service observations. A generated artifact is required for the Lecture-specific service list. Settings can check the machine catalog before generation.
- Initial test fixture errors involved registering the service property after snapshot acquisition, using an incorrect diagnostic attribute and Tk image finalization on a worker. The corrected tests register the field before acquisition, assert the pane UUID and finalize old Tk images on the UI thread. A stopped session keeps its internal handles for cleanup evidence while returning no active bindings.

### B. Authoring and packaging

- `npm run schema:export -w logseq-plugin-lecturer`, the plugin build and `npm run contracts:check` verified producer build `fc2cad9b50cb1aba`, the packaged extension, frozen reader and 24 shared vectors. The suite passed 684 plugin tests and 73 demo tests.
- `npm run test:ribbon -w logseq-plugin-lecturer` passed including 15 Setup browser checks. From `apps/lecturer-plugin/tests/e2e`, `LOGSEQ_E2E_PROFILE=browser-panes ../../../../node_modules/.bin/playwright test browser-panes.spec.mjs` passed in a disposable Logseq graph after adding the new field to the test schema. The test verifies guarded save and read-back of a named pair with a custom prefix. The independent port alternative is covered separately.
- The native browser tests cover generation with direct and history outputs, preservation of a good build after a located invalid reference, hidden entries, static Document handling and private binding exclusion. The Logseq save and the real editor rehearsal are separate tests.

### D. Docker qualification

Docker Engine 29.10.2 answered through the local context. An inspection of a deliberately absent image produced the expected result without a pull. The test module also exercises unavailable clients, daemon errors, remote contexts, an older engine, changed identity, generated arguments, loopback mapping and ownership mismatch with controlled adapters.

No suitable local editor image was available. The optional `LECTURER_TEST_DOCKER_IMAGE` test requires an explicitly prepared code-server image. It exercises a real mount, a file change visible to local Vite, translated editor paths and expiry. Real container startup, the editor WebSocket, cancellation, interruption recovery and unrelated-container survival still need qualification. Command construction tests alone cannot establish these results.

### E. Integration and regression checks

- `npm run check` passed, including 63 license records and 99 catalog files. The reviewed inventory and installed catalog include the two manifests and the example. `licenses/approval.json` remains pending for built-product review. `npm run test:architecture` passed with 173 Python modules, 39 listed legacy edges, 83 JavaScript modules, six website modules and 115 wrapper tests. It includes forbidden import fixtures. `npm run website:check` passed all four website tests.
- The app wheel was built with `.venv/bin/python -m build --wheel`, installed with frozen dependencies in a fresh virtual environment and checked with `python3 scripts/builtin_inventory.py` against the wheel. From `apps/lecturer-app/tests/e2e`, `LECTURER_ACCEPTANCE_PYTHON="$out/venv/bin/python" ../../../../node_modules/.bin/playwright test --config production.config.mjs browser-panes.spec.mjs preview-status.spec.mjs` passed all 11 tests. Browser binding replacement uses a controlled session response in this suite. The real local save is covered separately above.
- `npm test` started during Apply. Its Python run reported 1,564 passes, 147 passing subtests, nine warnings and 14 failures in Publish and tray window interaction. A separate mixed run also hit focus and geometry failures. Under a temporary Xephyr display with KWin, `.venv/bin/python -m pytest -q tests/native/test_{publish_page,tray_window}.py` passed all 135 tests. A combined run on that isolated display passed 229 cases and skipped the two optional Docker tests. Its only failure was the missing Playwright browser cache under the temporary home. Pointing PLAYWRIGHT_BROWSERS_PATH to the installed cache passed the editor rehearsal and all ten Artifacts tests. The full wrapper remained red on the ordinary desktop. Its final wrapper tests ran separately through the architecture command.
- `npm run test:e2e` stopped before native qualification because `dist/Logseq-Lecturer-0.11.0-x86_64.AppImage` was absent. The installed wheel checks cover only that package.
- `git diff --check` and the change-local Markdown link and anchor checks passed. `OPENSPEC_TELEMETRY=0 npx --no-install openspec validate --all --strict` passed all 38 items. Structural checks are separate from implementation evidence.

### F. Documentation

The new [presenter procedure](../../../user-doc/presentation-services.md) links to the existing Browser Pane workflow, setup and recovery pages. The operator and module references cover the new provider choices, existing fixed ports and example resources. The handbook describes the session and deployment boundary. The local editor, reusable script and independent HTTP procedures were exercised through the tests above. Docker preparation and the complete interactive desktop procedure remain unqualified.

`python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py --source-only`, `./scripts/book.sh build` and the same checker without `--source-only` passed after the toolchain became available. Both configured books rendered. The Mermaid preprocessor reported a minor mdBook version mismatch. Local HTML links and anchors passed. These checks do not verify external links, operator acceptance or deployment.
