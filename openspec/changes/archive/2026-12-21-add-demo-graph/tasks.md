# Tasks for adding a Demo graph

## 1. Prepare

- [x] 1.1 Confirm ADR-suite-017, D5 (YAML) and D6 (English) with the user. Snapshot the protected paths in `evidence/protected-snapshot-before.sha256` and preserve existing uncommitted work.
- [x] 1.2 Add the npm workspace `demo/tools` and extend `scripts/suite.py test` to run the workspace's `node --test` tests. Each root command (`demo:graph`, `demo:generate`, `demo:screenshots`, `demo:check`) is added with the tool it runs.

## 2. Supply the built-in demonstration App (Publishing)

- [x] 2.1 Write `app/experiment.js` test-first with `demo/tools/tests/experiment.test.mjs` (design V6).
- [x] 2.2 Add `manifest.yaml`, `app/include.js`, `app/views.js` and `app/demo.css`; add the self-containment test with its negative fixture (V8).
- [x] 2.3 Add the five inventory entries, regenerate `app/builtin_artifacts/` with `vendor_artifacts.py`, and pass `scripts/builtin_inventory.py` and `test_public_checkout_root_resolves_without_local_artifacts` (V10).
- [x] 2.4 Add the export cases to `test_app_components.py` (V7) and rewrite `production-specs/app-components.spec.mjs` for `lecturer-demo` (V9). Record which command runs that spec.
- [x] 2.5 Describe the App in `user-doc/app-components.md` and `apps/lecturer-app/MODULAR_TEMPLATES.md` as mapped in the design; review both whole units.

## 3. Build the Demo graph (suite foundation)

- [x] 3.1 Write `demo/tools/source.mjs` test-first with invalid fixtures (V1).
- [x] 3.2 Write `build-graph.mjs` on the native harness with Install schema through Setup, derived UUIDs, update in place and read-back. Seed the title Slide, one Chapter and one field of every field type; answer U5.
- [x] 3.3 Write `generate.mjs` with the preflight for FFmpeg and Draw.io; generate the thin tour with `check --strict` and `generate`. Add `build.spec.mjs` for fresh build, rebuild, isolation and clean generation (V3, V4).

## 4. Cover the authoring contract (suite foundation)

- [x] 4.1 Add `test_demo_graph_source.py` with its failing fixtures (V2, V11) and `exclusions.yaml`.
- [x] 4.2 Author Chapters 1 and 4 to 9 of the tour, the Design profile, the Sources, the cheat sheet and the Publication Group, with their images, the video and the Draw.io diagram. Bring the coverage test to green; give every exclusion a reason.

## 5. Capture demo screenshots (suite foundation)

- [x] 5.1 Write `capture-plugin.mjs`, `capture_app.py` and `capture-preview.mjs` with pixel comparison and the manifest; add `manifest.test.mjs` and `check.mjs` (V12). Answer U2 and U3 and remove shot-list entries that cannot be captured.
- [x] 5.2 Capture the shot list and author Chapters 2, 3 and 11 with the screenshots.

## 6. Complete the tour

- [x] 6.1 Author Chapter 10 with the App Component placements and their fallbacks, and Chapter 12.
- [x] 6.2 Add the content-fit check (V5); review every Slide in the Presentation and both PDFs, and correct overfull Slides in the source.

## 7. Documentation and evidence

- [x] 7.1 Create `user-doc/demo.md` and its navigation entry; update the root `README.md` and `openspec/system-architecture/building-blocks.md` as mapped in the design. Review each whole unit. Answer U1 and execute the page's procedure once (V13). The paragraph for `building-blocks.md` is drafted in the design's publication mapping and belongs to the integration handoff, because the file is a protected path (design § History).
- [x] 7.2 Run `npm run check`, `npm run migration:check`, `npm test`, strict OpenSpec validation, the book build with `docs-check.py`, and the native demo checks. Compare the protected snapshot. Record commands, versions, results and limitations in `verification.md`; prepare `integration.json` with pending states.

## Integration handoff - not executed by Apply

Separate authorization covers: merging the new `demo-graph` spec and the ADDED requirement of `interactive-app-components` against the then-current baseline; accepting and publishing ADR-suite-017 after a check of its number; publishing the implementation-map sections, the handbook paragraph in `openspec/system-architecture/building-blocks.md`, the glossary entry, the ADR index link and the catalog entry named in the design's publication mapping and in the model assessment. Running `npm run openspec:close -- add-demo-graph` follows these writes. A release artifact with a built graph and any deployment are not part of this change.
