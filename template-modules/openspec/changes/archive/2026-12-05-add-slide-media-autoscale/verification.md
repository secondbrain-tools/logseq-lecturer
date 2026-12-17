# Verification: Add slide media autoscale

## Current conclusion

Checked on 2026-12-04, with a Firefox scrollbar correction on 2026-12-05, against a dirty working tree based on HEAD `cd1c823`. Apply is complete. Media autoscale (Off, Shrink first, Fill space), the media minimum height, the left-aligned scaling origin and the Preview reduction notice are implemented, and their automated checks pass. During Apply a measurement defect in the existing uniform scaling was found and fixed. Auto-height cells were measured on their own, so a heading's 3 px margin overhang shrank fitting Slides on every pass. Slide 6 of the *Command Line Agents* Publication now renders at 0.976 instead of 0.70 with Off, and no other Slide of that deck changed by more than 0.001 ([before](evidence/before.json), [after](evidence/after.json), [screenshot before](evidence/slide6-before.png), [screenshot after](evidence/slide6-after.png)).

Not run: the real Logseq read-back flow (the pinned host cannot create its test graph; see Remaining limitations) and `npm run test:e2e` (it requires a verified release candidate). The production browser specs were run directly instead.

Integrated on 2026-12-05 with the user's authorization, directly before `unify-media-sizing`. See [Integration and closure](#integration-and-closure) and [integration.json](integration.json).

## Checked basis

- Code: HEAD `cd1c823eed25828fe2025bf2cda51b7328a8cf3d` plus this change's working-tree edits. The pre-existing dirty work was the `native-runtime.css` origin change, which this change adopted, and the untracked `refresh-auto-preview-before-pdf` change, which it did not touch ([dirty-before.txt](evidence/dirty-before.txt)).
- Environment: Linux 6.8, Node 24.15.0, CPython 3.13 (`apps/publisher/.venv`), Playwright from the root workspace, Chromium build 1228 via `PUBLISHER_TEST_CHROMIUM` / `CHROMIUM_PATH`. The repository's Playwright expects build 1208, which is not installed locally.
- Contract revision: schema version 17, `slide-media-autoscale-authoring-extension.json`, producer projections regenerated with `npm run schema:export --workspace logseq-plugin-publisher`.

## Results

| Behavior / boundary / mapped target | Command or review method | Actual result | Evidence |
| --- | --- | --- | --- |
| V1 Native controls | `node --test tests/*.test.js` (plugin) | Passed, 529 tests, including the new autoscale contract and relevance test and the ribbon label test | — |
| V1 Ribbon smoke | `node tests/<name>.mjs` for each `ribbon-smoke.mjs` child | Passed: ribbon-details, ribbon, inline-save, outline-performance, slide-context (3/3 repeats, including the new Autoscale checks under **Presentation size**), setup. Failed: `ribbon-layout-ui-smoke` with `'Always (default)' !== 'Always'`, also on a clean HEAD worktree, so it is pre-existing | — |
| V1 Real Logseq read-back | `playwright test specs/slide-context-formatting.spec.mjs` (plugin e2e) | Not run to completion: the pinned host stops at graph creation (`Create db graph` not found) before plugin code runs. A stale host lock (PID 27, now a kernel thread) was removed first | — |
| V2 Renderer attributes and validation | `pytest tests/native/test_media_autoscale.py` | Passed, 10 tests: Off byte-identical, `shrink`/`fill` attributes on image and video, normalized minimum, block overrides Slide default, invalid choice and length rejected at the node | — |
| V3 Document unaffected | same file, `test_document_output_ignores_media_autoscale` | Passed: identical Typst source with and without the fields | — |
| V4 Failure keeps the current build | renderer error test above plus the existing `test_current_build.py::test_failed_render_preserves_files_and_pointer` | Passed. The lifecycle guarantee is reused, not re-tested with this error code | — |
| V5 Distribution arithmetic | `node --test tests/content_fit.test.cjs` and pytest wrapper `tests/test_content_fit_js.py` | Passed, 12 tests including 500 random cases (minimums, conservation, idempotence) | — |
| V6/V8 Fitting in a real browser | `playwright test --config production.config.mjs content-fit.spec.mjs` | Passed, 6 tests on the exported fixture (Slides A–M) | — |
| V6 negative controls | (1) `distribute` replaced by a no-op; (2) the old `scrollHeight` measurement of all cells; (3) `transform-origin: top center` | Each control failed the expected tests (3, 3 and 1 failures), and the files were restored afterwards | — |
| V6 No scrollbar in fitted Slides (found by the user in Firefox on 2026-12-05) | Firefox 161 over WebDriver BiDi on the exported *Command Line Agents* deck at 1280×720, 1920×1080 and 1366×768; `content-fit.spec.mjs` asserts that no layout or cell is a scroll container | Before: 6 Slides had a flow layout with `overflow:auto` and 2 px of trailing margin, so Firefox showed a scrollbar. The runtime's `overflow:visible` rule lost to `native.css` on specificity. After the selector was raised: no scrollable element at any size. The spec assertion failed on 2 tests before the fix and passed after it | — |
| V7 Native values reach settings | `test_native_values_reach_the_settings_through_the_resolver` | Passed: `media.autoscale` and `media.minHeight` in presentation settings, absent in document settings | — |
| V9 Preview notice | `preview-status.spec.mjs` (4 tests), `test_preview.py` (12 tests) | Passed with the real runtime: notice text, precedence of *Reconnecting…*, hiding on navigation, no status element in the deck | — |
| V10 Contracts and architecture | `npm run contracts:check`, `npm run test:architecture`, extension collision test | Passed | — |
| V11 Full gates | `npm run check`, `npm run migration:check`, `npx --no-install openspec validate --all --strict` (16 items), full Python suite (`pytest tests`, 576 passed), plugin suite (529 passed) | Passed. The first `npm test` run failed 2 neutral-theme capability tests on stale implementation hashes. After the Suite Default template proof was re-run and a new receipt was sealed, they passed | [pytest-full.log](evidence/pytest-full.log), [template proof](evidence/template-qualification/) |
| V11 Real deck check | Exported *Command Line Agents* deck with the new runtime files swapped in, measured in Chromium 1280×720 | Slide 6: 0.701 → 0.976 with Off; other Slides unchanged within 0.001 | [evidence](evidence/) |
| Docs | `./scripts/book.sh build`, `docs-check.py --source-only`, `docs-check.py` | Passed; fresh HTML links and anchors verified | — |

## Semantic and boundary review

- Inspected: the plugin defines both fields in the config layer only; `ribbon-model.js` gains labels; there are no new imports, and `test:architecture` scans the real module graph with its existing negative controls. Publishing reads the values only from `node.settings` in `BlockRenderer`. The runtime module has no imports and is injected by `runtime.py`. The Preview reads one DOM attribute through the existing same-origin access.
- *Fit slide content* and *Media autoscale* are used consistently in the spec, code comments (`native-runtime.js`, `content-fit.js`, `native_preview.py`), tests and the user guide. The glossary and model entries remain change-local drafts ([companions/model-and-glossary.md](companions/model-and-glossary.md)). The proposed glossary rows were checked against the Publishing table's alphabetical order by inspection.
- The spec now states the corrected measurement rule. The design records the bounded-box definition and the removal of the duplicate fallback loop in `native-runtime.js`.
- Contract reconciliation: `app-component-authoring-extension.json` changed only in its type's projected property list (+2 keys), because `app-component` inherits `block` fields. Its fields, approvals and base digest are unchanged. This needs integration review (design, *Contract delivery*).

## Documentation review

The whole *Format content inside a Slide* section and *Preview and troubleshooting* in `user-doc/README.md` were reviewed. The new subsection *Fit images on full slides* follows the section's existing style, uses the labels verified in the smoke test (**Presentation size**, **Autoscale**, **Minimum height**) and links from the Preview paragraph. The path (media tab → **Size and fit** → **Presentation size** → **Autoscale**) and the choices **Use defaults**, **Off**, **Shrink first** and **Fill space** were confirmed by the user in the real Logseq host on 2026-12-05 for a draw.io diagram block. The existing paragraph's term **Size and presentation** differs from the observed **Presentation size**; it predates this change and was left unchanged. No new page was needed. No review-signal threshold was exceeded.

## Apply write-boundary review

`openspec/specs/**` and `openspec/catalog.json` are byte-identical to the Apply start snapshot ([before](evidence/protected-before.sha256), [after](evidence/protected-after.sha256)). Maintained model, glossary, implementation map and ADR files were not edited; their drafts are in `companions/`. Outside-tree targets changed: plugin config, source, docs projections, dist and tests; Publisher renderer, runtime, Preview, contracts, qualification receipt and tests; `scripts/release.py`; `contracts/README.md`; `docs/migration/destination-changes.json` (19 reviewed entries); `user-doc/README.md`.

## Integration and closure

Integrated on 2026-12-05 after the user authorized the integration of this change and then `unify-media-sizing`. The protected tree was clean in git and was snapshotted before any write.

- **Requirements.** The ADDED delta was merged into the new main spec `openspec/specs/slide-content-fitting/spec.md`. The heading became the main-spec heading, and the Purpose links now point to the published model sections instead of `domain-model-changes.md`. The requirement text is unchanged.
- **Model and glossary.** *Fit slide content* and *Media autoscale* were published in the Publishing section of `openspec/specs/suite-foundation/domain-model.md`, after *Follow preview*. The glossary rows were inserted after *Diagnostic* and *Generation*.
- **Implementation map.** The section *Fit slide content and Media autoscale* was published before *Diagnostics and Slide references*. Its contract reference is written as a code path in backticks, like the other code references in that map, because the rendered book cannot resolve a link outside the book (the docs check reported it as broken).
- **Catalog.** `slide-content-fitting` was registered through `catalog.py` (preview, then a guarded write) with `suite-foundation` as its dependency, `contracts/README.md` and the extension as contracts, the implementation map and ADR-suite-001.
- **Contracts.** The extension chain order and `schemaVersion` 17 were checked against the active changes: no other active change adds an authoring extension. `contracts/README.md` already lists the extension. The app-component type reconciliation is in place, and `npm run contracts:check` passes.
- **Not reconciled here.** `docs/migration/current-qualification/candidate.json` describes a built release candidate. Building a new one is release work, and the checkout holds uncommitted work of other sessions, so it is left to the next release candidate. `npm run migration:check` still fails only on the other sessions' undeclared files.
- **Checks.** `openspec validate --all --strict` passed for this change and every other item, except `unify-media-sizing`, whose MODIFIED requirement intentionally drops the *Off* and *Fill space* scenarios; that is resolved by its own integration. `ddd.py check`, `check.py`, the book build and `docs-check.py` (rendered links and anchors, including the new glossary anchors) passed.
- **Superseded content.** `unify-media-sizing` replaces *Media autoscale* in the same integration session. Its code is already in the checkout, so the symbols named in this change's published map section (`media_autoscale_attrs`, `shrink`) exist only until that integration replaces the section.

## Remaining limitations

- Real Logseq read-back (V1) was not executed because of the host harness failure described above.
- `ribbon-layout-ui-smoke` fails on HEAD independently of this change.
- CI does not run the production browser specs. `scripts/release.py::native` lists `content-fit.spec.mjs`, but that path was not executed here.
- The real deck was checked by swapping runtime files into an existing export, not by regenerating it through Logseq. Media autoscale was not set on the real Slide 6, because with the fix it no longer needs it.
- Nested grid layouts inside flow content are not treated as bounded boxes. Media there adjust within the content area.
- The disk holding `/tmp` was full during Apply. Scratch copies made by this session were removed. `/tmp/pytest-of-st6ka8` (about 13 GB of read-only test output from today's runs) was left for the user to remove.
