# Design: adopt-lecturer-logo

## Approach and decisions

`docs/brand/` owns the three source drawings: `lecturer-logo.svg` (full logo), `lecturer-logo-small.svg` (reduced drawing for 16 to 24 pixels) and `lecturer-mark.svg` (single-color mark that uses `currentColor`). Every shipped file is a copy or a rendering of one of them. A new script `scripts/brand_assets.py` writes all shipped files, and a unit test fails when a shipped file differs from what the script would write.

| Shipped file | Derived from | Used by |
| --- | --- | --- |
| `apps/lecturer-plugin/icon.svg` | byte copy of `lecturer-logo.svg` | `logseq.icon` in the plugin `package.json`, plugin ZIP |
| Toolbar template in `apps/lecturer-plugin/src/startup.js` | drawing elements of `lecturer-mark.svg` at 18 pixels | Logseq toolbar |
| `apps/lecturer-app/app/assets/lecturer.svg` | byte copy of `lecturer-logo.svg` | `scripts/appimage.py` |
| `apps/lecturer-app/app/assets/icon16.png` | `lecturer-logo-small.svg` at 16 pixels | `set_icon` in `app/gui.py` |
| `apps/lecturer-app/app/assets/icon50.png`, `icon64.png`, `icon_large.png` | `lecturer-logo.svg` at 50, 64 and 710 pixels | `set_icon` (64 pixels); the other two files have no code consumer |

Choices:

- **Replace the PNG files in place** under their existing names. `set_icon`, `pyproject.toml` package data and the import manifest keep their paths. The alternative of new file names would leave four unused images of the earlier design in the wheel.
- **Render PNG files with `rsvg-convert`** as a maintainer step, and commit the results. Where `rsvg-convert` is missing, `scripts/brand_assets.py write --render` renders with the headless Chromium of the plugin smoke tests (`scripts/render_brand_png.mjs`); the user chose this fallback on 2026-12-09 after Inkscape could not start in the maintainer environment. The build and the tests do not need the renderer. The unit test compares the committed PNG dimensions and the SVG copies, not a fresh rendering, because renderer versions differ in anti-aliasing.
- **Hash the plugin icon as a build input.** `scripts/build.mjs` adds `icon.svg` to the file list it records in `dist/BUILD.json`. `verify-build.mjs` then reports a missing or changed icon without new code.
- **Keep the toolbar fallback explicit.** If the E2E run shows that Logseq removes the inline SVG, the template uses the letter "L" and the proposal's unknown is closed with that result.

## Hexagonal realization

### Show the plugin in Logseq (Authoring delivery)

- Driving adapter and application entry point: `start` in `apps/lecturer-plugin/src/startup.js`; the `register('Toolbar', …)` call.
- Domain rules and application implementation: none. The handler `openLecturer` and the item key `lecturer-toolbar` stay unchanged.
- Outbound ports and contract references: none. Logseq reads `logseq.icon` from `package.json` itself.
- Composition location and concrete bindings: unchanged.
- Source dependency direction: no new import. The mark is an inline string in the template.
- Verification locations and commands: `npm run test:e2e` (plugin list and toolbar in Logseq 2.0.2), `npm run check:build --workspace logseq-plugin-lecturer`.

### Show the desktop window (Publishing delivery)

- Driving adapter: `set_icon` in `apps/lecturer-app/app/gui.py`, reused unchanged.
- Outbound ports: none. The files are package data under `app/assets/*`.
- Verification locations and commands: `apps/lecturer-app/tests` through `npm test`; a visual start of `npm run dev:app`.

### Build and check release artifacts (distribution tooling)

- Entry points: `build` in `scripts/suite.py` adds `icon.svg` to the ZIP file list. `check` in `scripts/release.py` adds `icon.svg` to the expected name set. `main` in `scripts/appimage.py` copies `apps/lecturer-app/app/assets/lecturer.svg` instead of writing the placeholder text.
- New tooling: `scripts/brand_assets.py` with `write` (regenerate shipped files) and `check` (compare), and `scripts/tests/test_brand_assets.py`.
- Verification locations and commands: `python3 -m unittest discover -s scripts/tests`, `npm run build`, `npm run release:check`.

## Delivery slices and risks

1. Tooling and drift check, with a negative control that edits a copy and expects the test to fail.
2. Plugin: icon file, `package.json`, build input list, toolbar template, rebuilt bundle.
3. Desktop application: SVG copy and four PNG files.
4. Release tooling: ZIP list, release checker, AppImage icon.
5. Import evidence: `docs/migration/destination-changes.json`.

Risks and limits:

- The rebuilt plugin bundle has a new fingerprint. Release qualification for the bundle starts again.
- `apps/lecturer-app/docs/design-authoring-inputs.json` records hashes of the four PNG files as historical input evidence. Apply checks whether a test reads it; historical evidence files are not rewritten.
- Rollback is a revert of the listed files. No data, schema or configuration migrates.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/suite-distribution/spec.md` in this change | Merge the added requirement during integration | `openspec/specs/suite-distribution/spec.md`, section "Requirements" | `npx --no-install openspec validate --all --strict` |
| `docs/brand/*.svg` | Already delivered; no further action | `docs/brand/` | `scripts/tests/test_brand_assets.py` |

No model, ADR, glossary, configuration or API companion is affected.

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Shipped copies equal the source drawings | Unit: `scripts/tests/test_brand_assets.py`; negative control with a modified temporary copy | Compares SVG bytes and PNG dimensions, not PNG pixels |
| Plugin ZIP carries the icon; checker rejects a ZIP without it | Unit test in `scripts/tests` that builds a temporary ZIP without `icon.svg` and expects "Unexpected plugin payload"; `npm run build` and `npm run release:check` | The release check needs a full local build |
| Plugin bundle matches its inputs | `npm run check:build --workspace logseq-plugin-lecturer` | — |
| Listing icon and toolbar mark appear in Logseq | E2E in Logseq 2.0.2 (`tests/e2e/specs/toolbar-logo.spec.mjs`): toolbar item contains an `svg` element and has the accessible label "Lecturer"; the listing icon is inspected in the plugin list. The harness copies `icon.svg` into the test plugin folder. | The listing icon is inspected visually, because the plugin list is Logseq's own UI |
| Desktop window icon | Visual start of the desktop application on Linux | Inspection only; Tk offers no assertion for the task-bar icon |
| AppImage icon | `npm run build:appimage`, then compare `lecturer.svg` in the application directory with the source | Needs the AppImage toolchain; otherwise recorded as not executed |
| Import evidence stays declared | `npm run migration:check` | Currently fails for an unrelated file; see impact |
| Dependency rules unchanged | `npm run test:architecture` | — |

## arc42 views

None affected.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Author opening Lecturer from the toolbar | `user-doc/migrate-from-publisher.md`, `user-doc/README.md` | Reuse unchanged; confirm that no unit names the button by a letter | `python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py --source-only` |
