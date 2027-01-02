# Verification of interactive Browser Panes

## Apply conclusion

The local implementation covers the plugin, app, installed presentation resources and descriptive documentation. The focused checks passed. Integration, acceptance, release qualification, archive and deployment are outstanding.

The [dependency review follow-up](../separate-project-source-from-dependency-review/verification.md) resolved the pending inventory approval on 2027-01-01. Release qualification remains separate.

The combined suite retained one intermittent tray geometry failure, reproduced on the unchanged base revision. See [combined checks](#combined-checks-after-review).

## Missing Browser Pane destinations

The 2027-01-01 follow-up on `c95f6da` exercised both publication modes with three configured panes followed by an untitled fourth pane. The readable report identifies Browser Pane 4 and its Page source field. Separate tests cover Groups, standalone website and preview fields, and the automatic failure path. Real Tk widgets displayed the corrective action and kept the UUID in technical details. Open in Logseq addressed the offending block through an injected URL opener. No live graph was edited.

In the app, `.venv/bin/python -m pytest -q -rs --basetemp="$log/fresh" tests/native/test_{browser_layout,diagnostic_text,diagnostic_locations,failure_text,cli_problems,problem_list,watcher}.py` passed 105 tests with a display. Reusing the earlier export test directory had failed during fixture setup because its generated files were read-only. The fresh run used a separate directory.

`npm run test:architecture` passed 119 tests. With access to the build caches, `npm run check`, `./scripts/book.sh build` and the rendered documentation check passed. The [troubleshooting instructions](../../../user-doc/troubleshooting.md#a-browser-pane-has-no-destination) rendered with the navigation action and example. All 70 protected files matched their initial hashes. This check did not repeat release qualification.

## Site icon support

The 2027-01-01 follow-up on `c95f6da` implements the optional `favicon` identifier in the [Browser Pane guide](../../../user-doc/browser-panes.md#place-a-page). A site that advertises only a custom icon path keeps the default glyph. The renderer does not inspect frame contents. Regenerate previously built decks to use the new resources.

- `npm run build -w logseq-plugin-lecturer` and `npm test -w logseq-plugin-lecturer` passed. The native Logseq command in [Browser ribbon coverage](#browser-ribbon-coverage) also passed. The input offered the suggestion, saved the value and displayed it after a reload.
- `node apps/lecturer-app/tests/browser_layout.test.cjs` passed eight tests. In the app, `.venv/bin/python -m pytest -q tests/native/test_browser_layout.py` passed 28 tests. Pytest reported cleanup warnings for old temporary directories after the run.
- `uv build --offline` produced a wheel from a fresh source distribution. Its entries passed `scripts.license_inputs.check_entries`. In the app's `tests/e2e` directory, `LECTURER_ACCEPTANCE_PYTHON="$out/venv/bin/python" ../../../../node_modules/.bin/playwright test --config production.config.mjs browser-panes.spec.mjs content-fit.spec.mjs` passed 15 cases with the installed wheel. The initial test counted Playwright request events, which omit favicon requests. Playwright also aborted those requests when intercepting session data. The corrected test uses real local HTTP endpoints for both resources and observes the server directly.
- The site received no icon request for an unopened tab or Embed. Opening Console requested the root icon without a referrer. A second port returned HTTP 404. The tab kept its name, showed the fallback and loaded the preview. Reset restored the image. Focus, standalone labels, text icons and service revocation also passed.
- `npm run test:ribbon -w logseq-plugin-lecturer`, `npm run check`, `node scripts/architecture-js.mjs`, the source documentation check, `./scripts/book.sh build` and the rendered documentation check passed. The 70 protected files remained unchanged. The full desktop and release suites were outside this follow-up.

## Browser ribbon coverage

The 2027-01-01 follow-up on `c95f6da` checked the installed field inventory in an isolated Logseq graph. Before the UI changes, a direct Browser Pane already showed Initial placement and saved Tab only. Moving a standalone pane into a Browser exposed the field. Moving it under a Group hid it. The original symptom could not be reproduced on a direct entry in this fixture. The user's graph and installed plugin were not inspected.

The revised ribbon puts Tab first, shows the default placement and explains control ownership on other panes. The [settings table](../../../user-doc/browser-panes.md#find-a-setting-in-the-ribbon) covers all 14 Browser fields. No native schema or export changes were needed.

- `npm test -w logseq-plugin-lecturer` passed. The focused run of `node --test --test-isolation=none tests/{ribbon-model,outline-fields,browser-fields,field-ui,additional-fields}.test.js` in the plugin passed 63 tests. The ribbon model checks the exact Browser field sets across all four explicit sources, direct and nested entries, ordinary Groups, standalone pages, custom height and Tab only.
- After `npm run build -w logseq-plugin-lecturer`, the plugin's `tests/e2e` command `LOGSEQ_E2E_PROFILE=browser-panes ../../../../node_modules/.bin/playwright test browser-panes.spec.mjs` passed with all Browser properties in the native fixture. It checked the hints, placement order, default marker, moves, lock visibility and persistence after reload.
- A second native run verified Browser, Focus and Embed on a standalone Browser Pane. Selecting Focus and Custom exposed the height field alongside Browser session and Page key. Selecting Fill free space hid the height field again.
- `npm run test:ribbon -w logseq-plugin-lecturer`, `npm run check`, `node scripts/architecture-js.mjs`, both documentation checks and `./scripts/book.sh build` passed. The 70 protected files remained unchanged. The full desktop and release suites were outside this plugin follow-up.

## Live address editing

The 2027-01-01 follow-up on `c95f6da` exercised editing in Browser and Focus, shared live pages and session-bound previews. The private code-server project remains read-only. The address row reports the last requested host and port. The editor reveals the full requested address. Navigation within a cross-origin frame cannot be observed. Previously generated presentations need regeneration.

- `node apps/lecturer-app/tests/browser_layout.test.cjs` passed eight tests. The new controller case rejected invalid hosts, ports, credentials and non-HTTP schemes without navigating.
- A direct wheel build included obsolete files from a previous local build. The regular `uv build --offline` path built a clean wheel from a fresh source distribution. The wheel passed `scripts.license_inputs.check_entries` against the checkout and was installed in an isolated virtual environment with frozen dependencies.
- From the app's `tests/e2e` directory, `LECTURER_ACCEPTANCE_PYTHON="$out/venv/bin/python" ../../../../node_modules/.bin/playwright test --config production.config.mjs browser-panes.spec.mjs content-fit.spec.mjs` passed all 14 cases with the installed wheel. The first run exposed a focus-loss cancellation bug. The corrected test exercised Enter, Escape, Tab, Go, reload, a second HTTP port, opening in a new tab, reset and retention of an adjacent input. Separate checks verified the unchanged hidden page, shared page, session refresh, replacement and revocation.
- `npm run check`, `node scripts/architecture-js.mjs`, the PR dependency comparison, the source-only documentation check, `./scripts/book.sh build` and the rendered documentation check passed. The protected inventory remained identical. The presenter instructions in [the Browser Pane guide](../../../user-doc/browser-panes.md#change-an-address-during-a-presentation) match the checked controls. The full suite was not repeated for this follow-up.

## Scope and baseline

Apply started on `codex/lecture-tag-actions` at `42ddc334c956727fd5008e37218076881c5e6278` following the fast-forward to `origin/main`. The untracked planning directory for this change was the only pre-existing work. The results below apply to local changes on that revision. The editor arrangement work in `add-arrange-to-outlines` has a separate scope. The implementation uses native Group identities and authored labels.

The [pre-edit inventory](evidence/protected-snapshot-before.sha256) covers all 70 files under the baseline specs, the catalog, handbook model, glossary, ADR includes and decision index. Repeating the sorted path and SHA-256 comparison produced no differences. Both `openspec/specs/interactive-browser-panes/` and `openspec/system-architecture/adr-interactive-browser-panes-001.md` remained absent. The descriptive runtime chapter is the only changed handbook source.

## Review corrections

The review on 2026-12-31 covered four failures in the combined local implementation.

- `node apps/lecturer-app/tests/browser_layout.test.cjs` passed seven cases. Moving a page across a locked entry is unavailable. Repeating the same split preserves the authored ratio. Unlocking allows the move.
- `browser-panes.spec.mjs` exercises both dividers in a three-column deck in Chromium. The untouched column keeps its width and toggling the address rows preserves all three widths. The test also checks the disabled direction on a locked entry.
- `node apps/lecturer-plugin/tests/outline-fields.test.js` passed 29 cases. The guard checks current saved placement and lock settings together. A conflicting old value can still be unlocked. The Browser Pane Playwright test passed in a disposable Logseq graph with the current plugin.
- `tests/native/test_browser_layout.py` rejects malformed numeric hosts, illegal host characters, empty labels and text after bracketed IPv6 addresses. It accepts a local host and port, an internationalized name, IPv6 and a trailing DNS dot. The focused run of ten native test modules passed 248 cases with one optional container case skipped.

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

The following results record the implementation before review and the presentation services overlay.

### A. Edit lecture and contracts

- `npm run schema:export -w logseq-plugin-lecturer`, `npm run build -w logseq-plugin-lecturer` and `npm run contracts:check` passed. The producer and packaged reader agree on the Browser type, new fields and selector in revision 30. The check verified the frozen inputs, isolated Python loading and 24 shared vectors. Existing media inventory differences on older types and track owner ordering fall outside this revision.
- `npm run test:ribbon -w logseq-plugin-lecturer` passed, including 15 Setup browser checks. The plugin suite exercised guarded edits, contextual visibility, legacy panes and interrupted pair creation.
- From `apps/lecturer-plugin/tests/e2e`, `LOGSEQ_E2E_PROFILE=browser-panes ../../../../node_modules/.bin/playwright test browser-panes.spec.mjs` passed in an isolated Logseq instance. The test read back a nested URL after reload under a custom prefix, checked contextual Group fields and verified the created Editor and Preview pair in the disposable graph.

### B and D. Plan output, publish and Follow preview

From `apps/lecturer-app`, these focused runs passed.

```sh
.venv/bin/python -m pytest -q tests/native/{test_browser_layout,test_runtime_sessions,test_preview,test_presentation_templates,test_html_renderer,test_mermaid,test_staged_runtime,test_native_adapter,test_diagnostic_text}.py
.venv/bin/python -m pytest -q tests/native/test_staged_runtime.py
node --test tests/browser_layout.test.cjs
```

The first run passed 112 tests. The four staging tests passed again after adding explicit checks for all three scripts in the committed resource tree. The six command tests also run through pytest. Tests covered filtered visibility, invalid tracks, source diagnostics, shared keys, direct and history publication, changed output after edits and preservation of the last good output after invalid input. The compiled PDF retained explanations and tab-only links in order. Public rendering excluded private project data.

The runtime tests started the installed `/usr/bin/code-server` with the selected manifest, requested an encoded project under a disposable session copy and verified shutdown. They also exercised disabled delivery, launch failure, containment including symlinks, and a separately configured preview port. The Chromium session fixture tested the delivery protocol separately. This does not establish an end-to-end editing workflow inside a third-party IDE. The preview application needs a separate launch.

### C. Present browser panes

An initial Reveal probe preserved the same frame document across Slide navigation. The production tests repeated the continuity check using a generated presentation and separate local origins. The Browser tests used a wheel built with `.venv/bin/python -m build --wheel --outdir "$out"` in the app and installed with frozen production dependencies into an isolated environment. The Preview harness uses its own project environment for helper processes.

From `apps/lecturer-app/tests/e2e`, with `LECTURER_ACCEPTANCE_PYTHON` set to the isolated interpreter, all 18 cases passed together in the final run.

```sh
../../../../node_modules/.bin/playwright test --config production.config.mjs browser-panes.spec.mjs content-fit.spec.mjs preview-status.spec.mjs
```

The four Browser cases measured available height and grouped tracks at multiple sizes, with a two-pixel tolerance. They exercised a single Group action, swapping Demo and Docs, keyboard and pointer resizing, lock feedback, focus return, address visibility, restoration, both enlargement levels and narrow reflow. Load counters and retained input distinguished lazy activation, intentional cross-Slide sharing, explicit reload and independent windows. The refused frame kept an external opening action. A repeated matching binding preserved state and revocation removed private frames. Seven fitting tests and seven Preview tests covered adjacent layout and delivery behavior.

### E. Dependencies, suite and qualification

- `npm run test:architecture` passed with 169 Python modules, 39 existing exceptions, 83 JavaScript modules, six website modules and 115 wrapper tests. The checks include shipped runtime membership, injection order and negative dependency controls. `npm run check`, `python3 scripts/license_inputs.py`, `git diff --check` and `npx --no-install openspec validate --all --strict` passed.
- `npm test` passed 683 plugin and 73 demo tests. The Python run reported 1,561 passes, 147 passing subtests and 12 failures. The full command was not repeated. The architecture command above ran the wrapper tests separately.
- Two PDF cases needed the system `/usr/bin/pdftoppm` because the default executable required an unavailable GLIBC version. The focused runs used that binary and the project's QuickJS tool first on PATH. The Mermaid case passed in the 112-test run. In a separate Xephyr display with KWin, `.venv/bin/python -m pytest -q tests/native/test_tray_window.py tests/native/test_typesetting.py` passed 30 tests including the other PDF case and nine window failures that depended on window manager state.
- The problem list test omitted the required main-thread callback. The corrected test supplies it and includes the Browser capacity diagnostic. On the isolated display, `.venv/bin/python -m pytest -q tests/native/test_problem_list.py` passed all eight cases.
- `npm run website:check` passed all four cases on retry after an initial speaker view timeout. The offline demo retains explicit exclusions for interactive content and local services.
- `npm run test:e2e` stopped before native qualification because the required `dist/Logseq-Lecturer-0.11.0-x86_64.AppImage` was absent. The wheel and host checks above do not qualify release bytes. Adding three first-party browser scripts changed the inventory in `licenses/review.json`. Release approval was reset in `licenses/approval.json` pending review of the built products and exported notices.

### F. Documentation and handoff

`python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py --source-only`, `./scripts/book.sh build` and the checker without `--source-only` passed for both configured books. The Mermaid preprocessor reported an mdBook version warning. Local rendering, links and anchors passed. External sites remain subject to their own embedding policies.

The user guide keeps the procedure in one topic linked from editing, presentation and troubleshooting. Privacy and loopback warnings accompany the relevant actions. The app README covers operator configuration. The handbook runtime flow separates page lifetime from session delivery. The host, browser and service checks above exercise those procedures separately from book rendering.

Use the [publication map and prepared companion text](design.md#publication-and-reconciliation), [model mapping](domain-model-changes.md#consequences-and-publication-mapping) and [proposed decision](architectural-decisions.md#records-and-publication-mapping) at authorized integration. The receipt records pending work. Recheck the latest baseline and actual decision status before publication.
