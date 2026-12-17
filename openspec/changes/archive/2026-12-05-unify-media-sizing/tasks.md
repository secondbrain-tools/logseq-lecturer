# Tasks: Unify media sizing

Preconditions:
- Met on 2026-12-05: the user accepted proposal decisions 3 and 4 and [ADR-suite-011](architectural-decisions/adr-suite-011.md).
- Apply builds on the working-tree implementation of `add-slide-media-autoscale`.

## 1. Baseline and contract operations

- [x] 1.1 Snapshot the protected paths (`openspec/specs/**`, maintained models, ADRs, catalog) and record the existing dirty work, including `add-slide-media-autoscale` and `refresh-auto-preview-before-pdf`. Export the *Command Line Agents* Publication and record the per-Slide scale and media frames of Slides 6, 18 and 20 as the before baseline.
- [x] 1.2 Implement *Retire and revise authoring fields* in `app/contracts/extensions.py` (`reviseFields`; see the revised [ADR-suite-011](architectural-decisions/adr-suite-011.md)) with the new error codes. Write the pytest cases and negative controls from the [verification strategy](design.md#verification-strategy) first. Extend the contracts check. No field changes yet; `npm run contracts:check` passes.

## 2. Presentation Media size end to end

- [x] 2.1 Edit publication: in `config/design-schema.js` and `config/authoring-semantics.js` (schema version 18), add `presentation_media_size` and `presentation_media_preferred_height`, change the activation of `presentation_media_min_height` and of the presentation width and height, and retire `media_width`, `media_height`, `presentation_media_autoscale` and the `natural` choice. Update placement and labels in `src/ribbon-model.js`. Regenerate the projections (`npm run schema:export`) and `dist`. Write the extension `media-sizing-authoring-extension.json`, register it in `manifest.json`, and reconcile the projected `app-component` properties. The plugin unit tests and `contracts:check` pass.
- [x] 2.2 Publish generation (HTML): replace `media_autoscale_attrs` with `media_size` in `block_renderer.py`. Remove the `width:100%` default and the 500 px cap in `native.css`. Declare `--pub-media-preferred-height: 500px` in `resources/native.css` (see the design's Apply revision). Adapt the animated-diagram height in `app/media/diagrams.py`. Replace `tests/native/test_media_autoscale.py` with `test_media_sizing.py`. Add the retired-input pytest.
- [x] 2.3 Fit slide content: rename the modes in `content-fit.js`, add per-medium maxima to `distribute`, and limit the start height to the column width. Extend `content_fit.test.cjs`. Update `scripts/proof_content_fit.py` and `content-fit.spec.mjs` with the Ralph-like, diagram, Original-size, growth-stop, left-alignment and Fixed-size Slides. Show that the growth-stop checks fail with the maxima removed (negative control). Run the Firefox probe for scroll containers and alignment.

## 3. Document Media size

- [x] 3.1 Add `document_media_size` and `document_media_max_height` to the config, the extension and the projections. Implement the Typst branch with the 50 % default declared by the renderer. Add pytest for the Typst source of each choice. Add a compiled-PDF check that a tall portrait image and a diagram stay within the maximum height.

## 4. Media cropping

- [x] 4.1 Relabel `media_fit` through `reviseFields` and the plugin config as *Cropping* (*Show whole image* and *Fill frame and crop edges*). Add the `showWhen` rule. Make both renderers apply cropping only for Fixed size with both dimensions. Cover this in the ribbon tests, `slide-context-ui-smoke.mjs` and pytest.

## 5. Documentation, qualification and evidence

- [x] 5.1 Deliver the [user documentation plan](design.md#user-documentation-plan) after reviewing the whole affected sections of `user-doc/README.md`, and the two rows in `apps/publisher/docs/presentation-document-options.md`. Update `contracts/README.md`. Prepare `companions/model-and-glossary.md` and `companions/implementation-map.md` as mapped in [domain-model-changes.md](domain-model-changes.md#publication-mapping) and [design.md](design.md#publication-and-reconciliation-mapping), without editing protected targets.
- [x] 5.2 Re-run the Suite Default template proof and seal a new receipt. Declare the changed imported files in `docs/migration/destination-changes.json`. Regenerate or review the generated e2e seeds and fixtures that carry retired keys.
- [x] 5.3 Run the gates in the verification strategy. Record the actual commands, results and skips (including the real Logseq read-back) in `verification.md`. Prepare `integration.json` with Pending states. Compare the protected-path snapshots from 1.1.
- [x] 5.4 Re-export *Command Line Agents* with the new code and record the after measurements and screenshots of Slides 6, 18 and 20 against `evidence/before.json`. The user regenerated the deck on 2026-12-05 at 14:21, with Fill free space set again on Slide 18. The results are recorded in `verification.md`.

## Integration handoff - not executed by Apply

Separate authorization is required, after `add-slide-media-autoscale` has been integrated:
- Merge the `media-sizing` and `slide-content-fitting` requirements.
- Publish the model and glossary changes, the implementation map section, and ADR-suite-011 with its actual status, as mapped in [design.md](design.md#publication-and-reconciliation-mapping).
- Remove any published *Media autoscale* definition.
- Reconcile the manifest order, the `schemaVersion` and the catalog against other active changes.

Run the selected schema's `helpers/closure.py` before the archive move. Deployment and release remain separate.
