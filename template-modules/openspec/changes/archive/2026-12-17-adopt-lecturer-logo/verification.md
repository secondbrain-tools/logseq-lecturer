# Verification: adopt-lecturer-logo

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `suite-distribution` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `openspec/catalog.json`

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply ran on 2026-12-09 on base `2225a75` (branch `streamline-content-ribbons`, after the merge of `main`). The changes are uncommitted. All Apply tasks are complete.

- **Plugin:** `package.json` declares `./icon.svg` as `logseq.icon`. The build hashes `icon.svg` as an input, and the toolbar button shows the single-color mark. In isolated Logseq 2.0.2 the toolbar keeps the inline SVG, so the fallback to the letter "L" is not needed; this closes the proposal's unknown.
- **Desktop application:** the four PNG files were replaced in place after the user confirmed it on 2026-12-09. `app/assets/lecturer.svg` was added for the AppImage.
- **Release tooling:** the plugin ZIP carries `icon.svg`, the release checker rejects a ZIP without it, and `scripts/appimage.py` copies the logo instead of writing the "LP" placeholder.
- **Drift check:** `scripts/brand_assets.py check` and `scripts/tests/test_brand_assets.py` keep the shipped copies, the PNG sizes and the toolbar mark in line with `docs/brand/`.
- **Not verified here:** the listing icon in Logseq's plugin list, the desktop window icon, the AppImage build and the complete `npm run build`. See "Remaining limitations".
- **Integration:** the requirement delta awaits separate authorization (`integration.json`).
- **Acceptance:** This record does not grant acceptance.

## Checked basis

- **Protected paths:** 53 files under `openspec/specs/`, `openspec/system-architecture/` and `openspec/catalog.json` are in `evidence/protected-snapshot-before.sha256`, taken before the first Apply write. After Apply a fresh snapshot matches it byte for byte.
- **Environment:** Manjaro Linux, Node `v24.15.0`, Playwright `1.58.2` with the installed Chromium build `1228` (`CHROMIUM_PATH`), isolated Logseq 2.0.2 from the hash-checked host cache (`LOGSEQ_E2E_HOST_CACHE`), English host locale (`LANG=en_US.UTF-8`, `LANGUAGE=en`).
- **Logs:** Command output was reviewed as proof logs below `output/proof-logs/adopt-lecturer-logo/` and is not kept (ADR-suite-012).
- **Inspection versus execution:** A row with "Review" or "Inspection" in the method column was not executed as a test.

## Results

| Behavior / boundary / mapped target | Command or review method | Actual result |
| --- | --- | --- |
| Shipped copies, PNG sizes and toolbar mark equal the source drawings | `python3 scripts/brand_assets.py check` | Passed: 2 copies, 4 PNG files and the toolbar mark match |
| Drift check fails and names the file (task 1.1) | `scripts/tests/test_brand_assets.py`, 6 tests: an edited `lecturer-logo.svg` names both SVG copies, an edited mark names `startup.js`, a 64-pixel PNG in place of `icon16.png` is named, `write` restores copies and mark | Passed. Before `write`, `check` reported the two missing copies and the toolbar template (exit 1). |
| Release checker rejects a plugin ZIP without `icon.svg` and writes no candidate | `scripts/tests/test_release.py`: `test_plugin_zip_without_declared_icon_is_rejected`, `test_plugin_zip_with_icon_is_accepted` | Passed: "Unexpected plugin payload"; no `candidate.json` |
| Plugin ZIP contents | The ZIP block of `scripts/suite.py build`, executed into a temporary folder | `LICENSE`, `README.md`, `dist/BUILD.json`, `dist/index.js`, `icon.svg`, `package.json`; `icon.svg` equals `docs/brand/lecturer-logo.svg` |
| Bundle matches its inputs, including the icon | `npm run check:build --workspace logseq-plugin-lecturer` | Passed: build `fe59015aece37fef`, 78 input hashes. With `icon.svg` moved away it reports "Build input is missing: icon.svg". |
| Toolbar mark in Logseq 2.0.2 | New `tests/e2e/specs/toolbar-logo.spec.mjs` in profile `toolbar-logo-en3` | Passed: one `svg` with `aria-hidden`, five drawing elements, stroke equal to the button text color, no visible text, label "Lecturer" |
| Rendered PNG files | Inspection of `icon_large.png`, `icon64.png` and `icon16.png` | The outline-on-a-slide logo with transparent corners; the 16-pixel file uses the reduced drawing |
| Import evidence | `npm run migration:check` | Passed after declaring the four PNG files, `startup.js`, `package.json`, `scripts/build.mjs`, `tests/e2e/runtime.mjs`, `tests/e2e/README.md` and the rebuilt bundle in `docs/migration/destination-changes.json` |
| Repository checks | `npm run check`, `npm test`, `npm run test:architecture`, `npm run contracts:check`, `npm run docs:check`, `sh scripts/book.sh build`, `docs-check.py` | Passed |
| Ribbon gate unchanged | `npm run test:ribbon --workspace logseq-plugin-lecturer` | Passed: 41 PASS lines |
| User documentation (task 3.1) | Review of `user-doc/README.md`; `docs-check.py --source-only` | README names the toolbar entry by its label **Lecturer**, never by a letter. `user-doc/migrate-from-publisher.md` was removed by `remove-publisher-transition` and needs no review. Source check passed. |
| OpenSpec artifacts | `npx --no-install openspec validate --all --strict` (pinned CLI 1.13.2, as in CI) | Passed: 20 items. The globally installed CLI 2.3.0 additionally warns about requirements longer than 500 characters, also on `main`. |
| Full build | `npm run build` | Failed before the ZIP step: untracked `logseq_publisher-0.9.0` wheel and sdist in `dist/` fail the public-catalog check. The failure is independent of this change. |

## Semantic and boundary review

- **Context ownership:** distribution metadata only. No Authoring or Publishing rule, port or adapter changed. The toolbar item keeps its key `lecturer-toolbar`, its handler `openLecturer` and its label.
- **Dependencies:** no new import. The mark is an inline string in `src/startup.js`, written by `scripts/brand_assets.py`. `npm run test:architecture` passes.
- **Historical inputs:** `apps/lecturer-app/docs/design-authoring-inputs.json` still records the hashes of the replaced PNG files. Only `apps/lecturer-app/scripts/migration/baseline.py` reads it, to verify the archived M0-01 baseline, not the current tree; it was not rewritten.
- **Deviation from design:** `rsvg-convert` is not installed and the Inkscape snap could not start, so the PNG files were rendered with headless Chromium. `design.md` records the fallback; the check compares dimensions only, as designed.

## Remaining limitations

- **Listing icon:** not inspected in Logseq's plugin list.
- **Desktop window icon:** the desktop application was not started; inspect it with `npm run dev:app`.
- **AppImage:** `npm run build:appimage` was not run; it needs the pinned toolchain and a full build.
- **Full build and release check:** blocked by the old `logseq_publisher-0.9.0` artifacts in `dist/`.
- **E2E harness:** with a German host locale `initializeGraph` cannot find "Create db graph", and in two runs the native graph was created with a wrong name. The toolbar spec therefore uses the host's default graph through `readyHost`.
- **Release qualification:** the bundle fingerprint changed; artifact-bound qualification starts again.

## Dated history

- 2026-12-09: Apply on `2225a75`. The user confirmed the PNG replacement and chose the renderer.
