# Verification of desktop Preview and Present

## Current conclusion

On 2027-01-01 the desktop changes worked with Linux Tk, headed Chromium and the installed 0.11.0 Python wheel. The release qualification is incomplete. The AppImage is missing, and no physical projector or live Logseq installation was used. Integration and acceptance remain pending.

## Checked basis

The working tree on `codex/browser-panes-presentation-services` at `c95f6da` includes the implementation, tests, CI wiring and documentation for the [desktop delta](specs/suite-distribution/spec.md). Review used the [active overlays](impact.md#owners-and-consumers) and [language assessment](domain-model-changes.md). The tests used Python 3.13.18, Chromium, Xvfb with Openbox at 96 and 100 dpi, local output and isolated profiles. No shared graph or deployment was changed.

## Results

| Boundary | Method and result |
| --- | --- |
| A. Policy and dependencies | `npm run check` and `npm run test:architecture` passed. The scanners resolved 175 Python modules with 39 recorded legacy edges, 83 JavaScript modules and six website modules. All 118 script tests passed. The desktop controls require discovery of both new Python modules and reject aliased process, Tk, relative adapter, literal dynamic browser and type-only adapter imports. The graph checks do not analyze arbitrary runtime imports. |
| B. Real desktop | The headed `tests/native/test_preview_window.py` suite passed five consecutive runs after the navigation fix. It used the real Chromium pipe, temporary profiles and loopback HTTP. It checked the same window and page, minimized restore, preserved hash, grant reuse, failed preparation, Lecture changes, permission changes, manual close, replacement and independent instances. Unavailable Chromium, rejected Browser handoff and an unresponsive process were simulated. |
| C. Delivery | From `apps/lecturer-app/tests/e2e`, `../../../../node_modules/.bin/playwright test --config production.config.mjs preview-status.spec.mjs` passed all seven cases in the final run. The checks include ticket removal, visible fragments, live text and structural edits, direct output and history, and slide delivery while PDF compilation waits. |
| D. Desktop actions | From `apps/lecturer-app`, `.venv/bin/python -m pytest -q tests/native/{test_preview_window,test_tray_window,test_publish_page}.py` passed 141 tests. These included server replacement, tray and Quit, menus, width, shortcuts, readiness, stale recovery, progress and cancellation. |
| D. Delivery and regressions | A separate `.venv/bin/python -m pytest -q` run passed 74 tests. It ran the two first Preview cases in `test_performance.py`, followed by the desktop slides, Preview, presentation services, presentation opening, failure text and Publish readiness modules, the previously failing Mermaid and typesetting PDF cases, GUI async and Artifacts page. |
| E. Change structure | `npx --no-install openspec validate --all --strict` passed all 40 items. Informational messages included requirement length and unrelated archive conflicts. `git diff --check` passed. |
| E. Installed desktop | Built with `uv build --wheel --offline` to an isolated directory and installed with `uv pip install --offline --reinstall --no-deps` in a separate environment with dependencies. Verified the package loaded from site-packages. Drove the real Tk buttons with a fixture gateway, disposable catalog selection and output, tray disabled, and controlled Chromium launchers. First Preview generated slides. Ctrl+P's handler reused the target and grant. Browser persisted on disk. Present and Present existing slides launched separately. Quit closed the owned Preview while the detached server remained registered and responding. The Tk Log contained no launch ticket. |
| E. Release | `npm run test:e2e` stopped at candidate validation because `Logseq-Lecturer-0.11.0-x86_64.AppImage` was absent. The existing candidate was left untouched. The installed wheel check covers this desktop flow only. |
| F. Books | `python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py --source-only`, `./scripts/book.sh build` and the checker without `--source-only` passed. Local links and anchors passed. The Mermaid preprocessor reported its mdBook 0.5.0 build against 0.5.4. No diagrams changed. |

## Semantic and boundary review

The [staged map](implementation-map.md) follows the actual Publishing call paths. Follow preview begins with an explicit request and continues through the existing live delivery. Selection changes alone leave the window untouched. The adapter checks the current HTML, compares the server and effective permissions, then observes the matching grant and service state. Chromium handles and protocol details stay outside the application. Browser handoff reports acceptance only. Present checks the incremental result and cancellation before opening. The existing-slides path uses the selected output or artifact identity. Both converge at detached launch.

Reviewed the single handbook glossary by context, order, scoped uniqueness and definition access. The rendered Publishing entry for Follow preview links to `domain-model.html#follow-preview`. Single Window and Browser are desktop choices. A Preview Browser Pane retains its own meaning. The shortcuts and action labels have no public translation or domain definition changes.

## Documentation review

Reviewed the [mapped topics and their navigation](design.md#user-documentation-plan), the service guide and adjacent runtime descriptions. The action table owns the choice between fresh and existing slides. The first exercise, live presentation and troubleshooting point readers to the relevant action. The small additions fit the existing topics. Replaced both outdated screenshots with real Tk captures and inspected the changed footer and Artifacts toolbar. The rendered action table and runtime sequence in `build/books/user-doc` and `build/books/arc42` preserve the topic anchors. The automated exercises used fixture Lectures. Physical projection, a live user's browser association, the full first-lecture walkthrough and external links were outside those checks.

## Apply write boundary and integration

The [initial inventory](evidence/protected-snapshot-before.sha256) and a fresh path and SHA-256 comparison matched across all 70 protected files. The pre-existing untracked `add-project-steps` work was left alone. The mapped handbook and user documentation were edited locally. The [publication mapping](design.md#publication-and-reconciliation-mapping) and pending receipt reserve baseline integration, map publication and reference reconciliation for separate authorization. No sync, acceptance, archive or release was performed.

## Remaining limitations and dated findings

- On 2027-01-01 `npm test` passed 685 plugin tests and 73 demo tests. The initial Python run passed 1,624 tests with four skipped and four failures. Two PDF checks resolved a bundled Poppler requiring an incompatible glibc. The rerun used system `/usr/bin/pdftoppm` and the project's pinned QuickJS. The desktop failures exposed a tooltip mismatch and a window lifecycle race. The final focused runs cover the failures. The full command was not repeated after those corrections.
- The window adapter now waits for the requested Chromium loader to commit before recording the binding. A successful focus request cannot guarantee the operating system gives focus. A first installation also exposed a missing state directory. The fresh-profile regression checks save and reload.
- One intermediate browser run counted an extra child frame navigation after PDF completion in direct mode. The same test passed before and after that run with unchanged assertions. The cause remains unconfirmed.
- A mixed run passed 191 tests and timed out waiting for PDF compilation during the Auto Generate startup case. Tk finalizers reported calls off the main thread. The two separate runs above covered that entire selection including the timed case with unchanged limits.
- On 2027-01-01 [Suite CI for PR #13](https://github.com/secondbrain-tools/logseq-lecturer/actions/runs/53180157537/job/164681816255) missed the expected `MEDIA_TOOL_CHANGED` exception. Reproduced the cache hit with equal file timestamps. The fixture now changes size before the simulated mid-read edit. Both tool tests passed with `python -m pytest -q tests/native/test_performance.py -k 'test_tool_versions_share_only_verified_executable_bytes or test_tool_rewritten_in_one_clock_tick_is_read_again_after_it_settles'`. The affected case also passed ten consecutive runs with identical modification and change timestamps simulated for the replacement. Production cache behavior is unchanged.
