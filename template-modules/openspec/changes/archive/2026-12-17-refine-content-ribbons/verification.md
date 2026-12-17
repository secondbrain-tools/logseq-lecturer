# Verification: refine-content-ribbons

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `authoring-ribbons`, `presentation-contents`, `suite-foundation` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `contracts/README.md`
- `openspec/catalog.json`
- `openspec/specs/suite-foundation/architecture/implementation-map.md`
- `openspec/system-architecture/glossary.md`
- `openspec/system-architecture/implementation-map.md`

- Used only the mapped sections of the implementation map companion, retained the newer command-line realization, and reconciled the placed Contents image wording with retire-image-text-fields.

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Checked on 2026-12-10 against a dirty working tree on branch `refine-content-ribbons`, based on commit `1a75397`. The first Apply run was checked on 2026-12-09.

- **Apply outcome:** Implemented in the local checkout. All Apply tasks are complete. The change is checked in the plugin's SDK fixture, in the Publishing native tests and in isolated Logseq 2.0.2. Nothing is committed.
- **Checks:** The full check set passes:
  - plugin unit tests, the ribbon gate and the architecture check;
  - contract and migration checks, the Publishing suite and `npm run check`;
  - OpenSpec validation and the documentation checks;
  - the Slide reference impact check, against a temporary commit object of the working tree.
- **Isolated Logseq (tasks 4.2 and 7.1):** The author allowed the host download on 2026-12-10. Ten native specs pass on the final build, including the new `specs/ribbon-publication.spec.mjs` and the README procedures.
- **Defect found in isolated Logseq:** **Reset** in the notice for a stored No outputs committed `null`. Saving a list field rejects that with "Expected a choice list", so the value stayed stored. A new fixture check reproduced it first. Reset now commits an empty list, which removes the stored value; the fixture and native checks pass.
- **Harness fix:** On a fresh profile the host followed the German system locale, and graph creation failed because the harness looks for English labels. `tests/e2e/runtime.mjs` now gives the child process an English locale; fresh-profile runs without any locale override pass.
- **Not run:** The Publishing app's production specs `html.spec.mjs` and `generated-native.spec.mjs`, edited by this change. Their harness accepts only plugin files that match the reviewed input baseline `docs/design-authoring-inputs.current.json`, or a release candidate. The baseline was already stale before this change: 24 of its 99 plugin entries differ from `1a75397`. Refreshing it is review and release work, as recorded by the media-sizing change.
- **Decision during Apply:** The author decided on 2026-12-09 that the overview *Image* and *Position* are retired as well, although they also supplied the image of automatic Chapter-start slides. The delta, the proposal and this record reflect that decision. A dedicated chapter image is a possible later change.
- **Integration:** Not started. It needs separate authorization; see "Integration and closure".
- **Addition on 2026-12-10 (tasks 8.1 to 8.3):** The desktop Settings dialog is restructured into pages with a footer that stays visible. Its tests, the Publishing suite, the Copy template and Save smoke section and the documentation checks pass. Screenshots of every page and of a 700 × 420 px window were reviewed. The author has not yet used the dialog in the running app.
- **Acceptance:** This record does not grant acceptance.

## Checked basis

- **Code:** Commit `1a75397` plus the uncommitted Apply edits listed in "Apply write-boundary review".
- **Selected deltas:**
  - `specs/authoring-ribbons/spec.md`, `specs/presentation-contents/spec.md` and `specs/suite-foundation/spec.md` of this change, overlaid on the current baselines in `openspec/specs/`.
  - No model or ADR revision is selected. The retirement applies ADR-suite-011; `domain-model-changes.md` and `architectural-decisions.md` record no-change assessments.
- **Environment:**
  - Manjaro Linux, Node `v24.15.0`, and the app's Python environment `apps/lecturer-app/.venv` through `uv run --frozen`.
  - The ribbon gate ran in headless Chromium (Playwright `chromium_headless_shell`).
  - Isolated Logseq 2.0.2: the official AppImage was downloaded on 2026-12-10 and verified against the SHA-256 in `logseq-release.json`. It is extracted under the plugin's git-ignored `.cache/logseq-e2e/`. The harness's `@playwright/test` 1.58.2 was installed from its lockfile with `--ignore-scripts`. The host ran on the X display `:0` with the profiles the harness creates; no personal graph was opened.
  - Incident: `npm ci` in `apps/lecturer-app/tests/e2e`, which is a workspace of the root package, replaced the shared root `node_modules` with that workspace's packages. The architecture check then failed because `typescript` was missing. The root install was restored from the unchanged `package-lock.json` with `npm ci --ignore-scripts`; the only package with an install script is the macOS-only `fsevents`. All gates listed below were rerun after the restore.
  - Workaround outside the repository: the installed Playwright expected build 1208, but only build 1228 was cached. Apply created the symbolic link `~/.cache/ms-playwright/chromium_headless_shell-1208 -> chromium_headless_shell-1228` in the author's cache. No repository file depends on it.
- **Logs:** The command output was reviewed during Apply. The logs are development output and are not kept in the repository (ADR-suite-012). The Proof log column names the log each result was read from.
- **Inspection versus execution:** A row with "Review" in the method column was inspected and not executed.

## Results

| Behavior / boundary / mapped target | Command or review method | Actual result | Proof log |
| --- | --- | --- | --- |
| Ribbon gate before any edit (task 1.1) | `npm run test:ribbon` in `apps/lecturer-plugin` | Failed at first because the Chromium build was missing. After the cache link it passed: 8 smoke scripts. | not kept |
| Architecture check before any edit (task 1.1) | `npm run test:architecture` | Passed: 54 tests | not kept |
| Plugin unit tests before any edit | `node --test tests/*.test.js` | Passed: 574 tests | not kept |
| Claimed reuse (task 1.2) | Review of `outlineModel`, `displayStoredValue` and `openInspector` | Confirmed: the outline model includes referenced entities, so the Design profile title is available, and `openInspector(uuid,key)` opens the inspector's reference editing. | Review |
| Placement, rows, columns, new homes, retired fields without a home, Publication and DesignProfile tabs, group titles | `tests/ribbon-organization.test.js` and `tests/ribbon-model.test.js` in the unit run | Passed | `test.log` |
| Control forms: Outputs with the last-output rule and stored `none`, Structure, Date, number segments, state marks, width classes, retired values | `tests/ribbon-controls.test.js` in the unit run | Passed | `test.log` |
| Help placement below by default, above only below the tab bar | `tests/property-help.test.js` in the unit run | Passed | `test.log` |
| All plugin unit tests after Apply | `node --test tests/*.test.js` | Passed: 581 tests, 0 failed | `test.log` |
| Slide tab at 980 px: Layout in row 1, Show in row 2, Align beside both, inline titles, no vertical rules; reflow at 440 px with Align below | `tests/ribbon-layout-ui-smoke.mjs` | Passed | `ribbon-gate.log` |
| Separation rule of at least 12 px before the content; text of at least 12 px; pointer targets of at least 24 px; header controls 24 px high; tab bar on one line with More tabs | Same smoke | Passed | `ribbon-gate.log` |
| Help covers neither the control, its field label, its group title nor the tab bar | Same smoke | Passed | `ribbon-gate.log` |
| A tab activated by the pointer shows no focus ring; the next arrow key shows it | Same smoke | Passed | `ribbon-gate.log` |
| Retired-value notice: summary "1 retired value stored", field and value listed, no button, the value stays stored, no ribbon field; the notice disappears after the value is removed | Same smoke | Passed | `ribbon-gate.log` |
| Publication tab at 920 px: Outputs, Structure and Date in row 1, title page in row 2; six tabs; no No outputs option; Structure pictograms; Date words; Outputs last-output lock; Design tab with the Design profile chip and Choose | Same smoke | Passed | `ribbon-gate.log` |
| A 60-character Subtitle fits its input at a 900 px editor | Same smoke | Passed after a fix: the prose width rule lost against a more specific outline rule and was raised. | `ribbon-gate.log` |
| Text toggle state mark in forced colours: off is empty and on is filled with a check | Same smoke with `forcedColors: 'active'` | Passed after a fix: the forced fill was replaced by the window background, so the mark is now exempt from colour forcing and drawn in system colours. | `ribbon-gate.log` |
| Text segments without a name stage; inspector reaches overflowed tabs | `tests/ribbon-ui-smoke.mjs`, `ribbon-layout-ui-smoke.mjs` | Passed | `ribbon-gate.log` |
| A stored No outputs in the fixture: notice, no toggle on, Reset removes the list | `tests/ribbon-layout-ui-smoke.mjs` | Failed before the fix, passed after it | `ribbon-gate.log` |
| Complete ribbon gate after Apply | `npm run test:ribbon` | Passed: 41 PASS lines, exit 0 | `ribbon-gate.log` |
| Compact header in the outline | `node tests/outline-header-ui-smoke.mjs` | Passed, exit 0 | `outline-header.log` |
| Pure presentation subset and negative controls | `npm run test:architecture` | Passed, exit 0 | `architecture.log` |
| Bundle matches the sources | `npm run check:build` in `apps/lecturer-plugin` | Passed: release 0.10.0, 77 input hashes | `check-build.log` |
| Contract revision: retirement extension, producer projections, manifest | `npm run contracts:check` | Passed: 11 files, 24 shared vectors | `contracts.log` |
| Migration destination hashes | `npm run migration:check` after recomputing `changedAfterImport` | Passed: 3872 files verified. The diff of `docs/migration/destination-changes.json` contains hash lines only. | `migration.log` |
| Retired inputs ignored with one `RETIRED_INPUT` each; output equal to the output without the values; the values stay stored; placed Contents blocks unaffected | New `apps/lecturer-app/tests/native/test_retired_inputs.py` through the real snapshot builder, native adapter, planner and renderers | Passed. Negative control, run during Apply by the agent that implemented slice 6 and not repeated afterwards: with the extension removed from the manifest, 5 of its tests fail. | terminal output, not kept |
| No automatic chapter-local list from overview values in either output | `tests/native/test_presentation_contents.py` | Passed | terminal output, not kept |
| Publishing suite | `uv run --frozen --extra dev python -m pytest -q tests` in `apps/lecturer-app` | Passed: 626 tests and 74 subtests. The baseline had 621. | terminal output, not kept |
| Identical Slide references in both deployments after retirement | Revised `legacy-exclusion-of-inherited-mode` vector (now `s: 2`), `tests/native/test_slide_reference.py` and `tests/slide-reference.test.js` | Passed in both suites | terminal output, `test.log` |
| Slide reference impact assessment | `python3 scripts/check-slide-reference-impact.py --base HEAD --head <temporary commit>`. The commit object was built from a separate index and is not referenced by any branch. | Passed: 16 paths assessed | not kept |
| Full repository check | `npm run check` | Passed, exit 0 | `check.log` |
| OpenSpec artifacts | `npx --no-install openspec validate --all --strict` | Passed: 21 items | `validate.log` |
| Configured books | `./scripts/book.sh build` | Passed | not kept |
| Documentation sources and rendered links | `docs-check.py --source-only` and `docs-check.py` | Passed | not kept |
| Implementation-map companion | Review of each named module and symbol against the code | All named modules and symbols exist | Review |
| Outputs in isolated Logseq (task 4.2): turning Document off stores Presentation only; the remaining output is locked and a forced click writes nothing; turning Document on stores both | New `tests/e2e/specs/ribbon-publication.spec.mjs`, read back from the native DB | Passed | `e2e-final.log` |
| A stored No outputs: the notice appears, no toggle is on, opening and waiting writes nothing, Reset removes the value (task 4.2) | Same spec | Failed first: Reset left the value stored ("Expected a choice list"). Passed after the fix. | `e2e-publication.log`, `e2e-final.log` |
| Structure Flat; Date Text with its input on the same line, "Winter term 2026" stored; Columns 2 stored as a number and removed by the second activation | Same spec | Passed | `e2e-final.log` |
| Retired-value notice in the native host: one notice, Custom block position with its value, no button, no ribbon field, no write; removing the property natively removes the notice | Same spec | Passed | `e2e-final.log` |
| Design profile chip, Choose into the inspector's reference editing, assignment, export and reset (task 4.2) | `tests/e2e/specs/ribbon-profile.spec.mjs` | Passed | `e2e-final.log` |
| Header, details, visibility, margins, Block type and Transition reset through the native guarded editor | `tests/e2e/specs/ribbon.spec.mjs` | Passed on the final build. On the first build it failed during graph creation because of the German host locale; see Current conclusion. | `e2e-final.log` |
| Inline save, contextual formatting, Publication page references and native empty-field display | `inline-save`, `slide-context-formatting`, `publication-page-references` and `native-empty-display` specs | Passed: 4 tests | `e2e-final.log` |
| Chapter-start modes, placed contents and navigation of the installed export after the retirement | `tests/e2e/specs/presentation-contents.spec.mjs` on a fresh profile, without a locale override | Passed | `e2e-presentation-contents-final.log` |
| Slide reference badges after the retirement | `tests/e2e/specs/slide-reference.spec.mjs` on a fresh profile, without a locale override | Passed: 2 tests | `e2e-slide-reference-final.log` |
| README procedures "Edit publication settings" and "Size images and other media" (task 7.1) | `LOGSEQ_E2E_PROFILE=readme-procedures` with `specs/readme-procedures.spec.mjs` | Passed: 14 procedure steps, each read back from the native DB. The Publication paragraph of the README section (Outputs, Date, Design tab) is exercised by `ribbon-publication.spec.mjs` and `ribbon-profile.spec.mjs`, not by this spec. | `e2e-readme.log` |
| Publishing production e2e expectations (`html.spec.mjs`, `generated-native-seed.mjs`) | `playwright test --config production.config.mjs` in `apps/lecturer-app/tests/e2e` | Not run: the harness stops with "Reviewed extension input changed" because its reviewed input baseline was already stale before this change. | none |
| Screen-reader announcement of the Outputs toggles, state marks and the notice | Screen-reader session | Not run. Accessible names and states are asserted in the smoke tests only. | none |

### Desktop Settings dialog (added 2026-12-10)

| Behavior / boundary / mapped target | Command or review method | Actual result | Proof log |
| --- | --- | --- | --- |
| Page navigation, footer inside the fitted window, runtime-dependent fields, masked token, unchanged persistence, cancel without save, invalid Parent folders opens Output | `uv run --frozen --extra dev python -m pytest tests/native/test_config_editor.py` on the X display `:0` | Passed: 7 tests | not kept |
| Whole Publishing suite after the change | `uv run --frozen --extra dev python -m pytest -q tests` | Passed: 633 tests, 74 subtests | not kept |
| Copy template and Save with the new dialog | The `ConfigEditor` section of `scripts/installed_smoke.py`, run against the source tree instead of an installed package | Passed | not kept |
| Layout of every page at the fitted size (1044 × 585 px on a 1680 × 1050 screen) and of the Presentation page at 700 × 420 px with scrolling and wrapped hints | Review of screenshots with the app's own font setup | Footer and buttons visible in every case; no clipped text after hints wrap to the page width | Review |
| Architecture, OpenSpec and documentation | `npm run test:architecture`, `npx --no-install openspec validate --all --strict`, `./scripts/book.sh build`, `docs-check.py --source-only` and `docs-check.py` | Passed | not kept |

Not run for this addition: the installed product smoke with `--gui` on a built package, and a manual session in the running Lecturer app.

## Semantic and boundary review

- **Ownership:** Authoring owns the ribbon placement, control forms and the read-only disclosure of retired values. Publishing owns ignoring retired inputs and reporting them. The retirement status lives in the contract extension, not in either deployment's code. Reviewed.
- **Dependencies:** `config/ribbon.js` and `src/ribbon-model.js` stay in the pure presentation set. No new module was extracted, so no new negative control was needed. The architecture check confirms the source graph.
- **Real adapters:** The retired-input behaviour is checked through the real snapshot builder, native adapter, planner and renderers, not through mocks.
- **Language:** The names Background and frame, Include in contents, Chapter numbering, Bibliography, Citations, Outputs and Design profile match the delta. Compatibility and Chapter overview no longer appear in current plugin and user documentation; they remain in historical records. Inspected, not tool-checked.
- **Points to note:**
  - `src/contents-settings.js` (`contentsPlan`) still models the legacy fallback. Only `tests/editor-guidance.test.js` uses it, and no product path calls it. It is unchanged.
  - The new option help texts on base fields (`structure`, `date_mode`, `citation_style`) are part of the producer projections but are not revised into the packaged runtime contract. `contracts:check` passes, because help text is not part of the frozen runtime meaning. Whether help changes should also be `reviseFields` entries is a question for integration, not a blocker.
  - The frozen `integration-matrix.json` is unchanged, as with the media-sizing retirement. `impact.md` was corrected to say so.

## Documentation review

- **Units reviewed whole:**
  - `apps/lecturer-plugin/docs/RIBBON.md`;
  - `user-doc/README.md`, section "Edit publication settings";
  - `user-doc/defaults.md`;
  - `user-doc/presentation-contents.md`.
- **Changes:**
  - The Slide, Group, Block, Publication and DesignProfile tabs and rows are described.
  - The Outputs, Structure and Date forms, the state mark, the help rule, the compact header and the tab overflow are described.
  - The retired-value notice and the list of retired fields are described.
  - The Compatibility and Chapter overview procedures are removed. The document's chapter-local list is replaced by a placed Contents block with Scope Current chapter.
- **No change needed:** `user-doc/themes.md` names no ribbon tab, and `user-doc/SUMMARY.md` needs no change. The anchor `#edit-publication-settings` is kept.
- **Checks:** Books built, and the source and rendered link checks pass. These checks do not prove that the procedures work; the isolated Logseq procedure run is open.

## Apply write-boundary review

- **Protected paths:** `openspec/specs/**`, `openspec/catalog.json` and `openspec/system-architecture/**` were hashed before Apply (53 files). Afterwards, every hash matches and the file set is identical.
- **Untracked `apps/publisher/`:** Its sizes and modification times (37105 files, excluding `node_modules`) are identical before and after Apply.
- **Files changed by Apply:**
  - Plugin: `config/{authoring-scope,authoring-semantics,glyphs,property-help,ribbon}.js`, `src/{chapter-start-reference,main,outline-controls,property-help,ribbon-linking,ribbon-model,ribbon-view,structure-context}.js`, the regenerated `docs/*.json` projections, `docs/RIBBON.md`, `dist/`, and the tests named in Results. In the native harness: `tests/e2e/ribbon-ui.mjs` (`openTab`), `tests/e2e/runtime.mjs` (English locale for the host), `tests/e2e/README.md` and the new `tests/e2e/specs/ribbon-publication.spec.mjs`.
  - Publishing: `app/authoring/{chapter_start_reference,contents,resolver}.py`, `app/logseq/{assets,snapshot}.py`, `app/renderer/{block_renderer,presentation,tables,typst_tables}.py`, `app/contracts/manifest.json`, the new `app/contracts/compatibility-retirement-authoring-extension.json`, `app/qualifications/manifest.json`, the new receipt `app/qualifications/refine-content-ribbons-c7dd0cca4282f405.json`, and the tests named in Results.
  - Shared: `contracts/README.md`, `contracts/slide-reference-vectors.json` and `docs/migration/destination-changes.json`.
  - User guide: `user-doc/README.md`, `user-doc/defaults.md` and `user-doc/presentation-contents.md`.
  - Desktop Settings dialog (2026-12-10): `apps/lecturer-app/app/ui/config_ui.py`, the new `apps/lecturer-app/tests/native/test_config_editor.py`, and the settings paths in `apps/lecturer-app/README.md` and `user-doc/README.md`.
  - Change-local: this change's artifacts and `companions/implementation-map.md`.

## Integration and closure

Not started. `integration.json` records all three closure states as pending. Integration needs separate authorization and covers the handoff in `tasks.md`:

- **Requirements:** merge the three deltas after reconciling the current baselines.
- **Companion:** publish the implementation map into the three sections named in `design.md`.
- **Reconciliation:**
  - Recheck `contracts/README.md`, the glossary and the handbook page that includes the map.
  - Reconcile the catalog.
  - Rerun `check-slide-reference-impact.py` on the real commit range.

## Remaining limitations

- The Publishing production specs are not run until their reviewed input baseline or a release candidate is renewed.
- Readability was measured in the SDK fixture at a 16 px base font, not in the real Logseq theme.
- The qualification receipt is pinned to the current Publishing authoring and renderer files. A later edit there needs a new seal.
- The cache link `~/.cache/ms-playwright/chromium_headless_shell-1208` stays in the author's cache until the author removes it or installs the matching browser build.
