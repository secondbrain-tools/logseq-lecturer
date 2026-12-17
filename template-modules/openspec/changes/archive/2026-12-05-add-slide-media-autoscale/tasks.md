# Tasks: Add slide media autoscale

## 1. Baseline and boundary checks

- [x] 1.1 Snapshot the protected paths (`openspec/specs/**`, maintained models, ADRs, catalog) and record the existing dirty work: the `native-runtime.css` origin change and the untracked `refresh-auto-preview-before-pdf` change. Export the *Command Line Agents* Publication and record the current Slide 6 measurements as the Off baseline (scale 0.665, image 420 px).
- [x] 1.2 Add the fixture generator `apps/publisher/scripts/proof_content_fit.py` with the Off Slides (A-Off, the title Slide and a plain text Slide). Task 3.4 adds the autoscale Slides of the [design's verification strategy](design.md#verification-strategy). Add `content-fit.spec.mjs` with the A-Off regression and the alignment assertion, and list it in `scripts/release.py::native`. Show that the A-Off regression passes and that the alignment check fails if `transform-origin` is reverted to `top center` (negative control). This covers part of V6.

## 2. Fit slide content in the runtime

- [x] 2.1 Write the V5 Node tests first. Implement `content-fit.js::distribute`. Add the pytest wrapper so `npm test` runs it.
- [x] 2.2 Implement `content-fit.js::fitSlide` with Off-only behavior. Inject it through `app/renderer/runtime.py` and call it from `native-runtime.js::fitContent`. Keep the fallback for a missing module. Write `data-pub-content-scale`. The V6 regression (A-Off, M) still passes, and exported builds capture `content-fit.js`.

## 3. Media autoscale end to end

- [x] 3.1 Add the additive authoring extension and the producer projections. Register the extension in `manifest.json` and update `contracts/README.md`. V10 passes, including the field-collision negative test.
- [x] 3.2 Add the plugin fields, labels, help and `showWhen` in `config/design-schema.js` and `src/ribbon-model.js`. V1 passes: unit, ribbon smoke and the real Logseq read-back flow, or a recorded skip.
- [x] 3.3 Emit and validate the renderer attributes in `BlockRenderer.part`. V2, V3 and V4 pass, and V7 shows the native properties arriving in `node.settings`.
- [x] 3.4 Implement Shrink first and Fill space in `fitSlide` (minimum resolution, bounded boxes, width cap, convergence, `loadedmetadata`). V6 passes for A–L, and V8 passes for fragments, navigation, resize, video and diagram.

## 4. Preview notice

- [x] 4.1 Implement the reduction status in `native_preview.py::SHELL` with precedence for existing messages. V9 passes, including the precedence of *Reconnecting…* and the absence of the notice in the exported deck.

## 5. Documentation and evidence

- [x] 5.1 Deliver the [user documentation plan](design.md#user-documentation-plan) in `user-doc/README.md` after reviewing the whole *Format content inside a Slide* and *Preview and troubleshooting* sections. Prepare `companions/implementation-map.md` and the model and glossary drafts from [the publication mapping](domain-model-changes.md#publication-mapping) inside this change without editing protected targets.
- [x] 5.2 Run V11. Re-export the *Command Line Agents* Publication, set Shrink first on the Slide 6 image, and record the before and after measurements and screenshots. Record actual commands, results, skips and the CI limitation in `verification.md`. Prepare `integration.json` with Pending states. Compare the protected-path snapshots from 1.1.

## Integration handoff - not executed by Apply

Separate authorization is required. Merge the `slide-content-fitting` requirements into `openspec/specs/slide-content-fitting/spec.md`. Publish the model and glossary additions mapped in [domain-model-changes.md](domain-model-changes.md#publication-mapping) and the implementation map row mapped in [design.md](design.md#publication-and-reconciliation-mapping). Reconcile the contract manifest ordering and `schemaVersion` against other active changes, plus the catalog and dependent links. Run the selected schema's `helpers/closure.py` before the archive move. Deployment and release remain separate.
