# Implementation map addition: Fit slide content

Target: `openspec/specs/suite-foundation/architecture/implementation-map.md`, a new section after *App Component placement and mounting*. Integration publishes it. Apply does not edit the maintained file.

## Fit slide content and Media autoscale

| Process | Owning boundary | Binding |
| --- | --- | --- |
| Edit publication | Authoring | `config/design-schema.js` defines `presentation_media_autoscale` (`media.autoscale`) and `presentation_media_min_height` (`media.minHeight`) for media content on `block` and `slide`. `config/authoring-semantics.js` gives the effective default `off` and activates the minimum for `shrink` and `fill`. The packaged [Slide media autoscale extension](../../../../apps/publisher/app/contracts/slide-media-autoscale-authoring-extension.json) carries both fields to Publishing. |
| Publish generation | Publishing HTML adapter | `app.renderer.block_renderer.BlockRenderer.media_autoscale_attrs` validates the values (`MEDIA_AUTOSCALE_INVALID`, `MEDIA_MIN_HEIGHT_INVALID`) and declares `data-pub-autoscale` and `data-pub-min-height` on the `img`, `video` or animated-diagram wrapper. `app.renderer.runtime` requires and injects `content-fit.js` before `native-runtime.js`. The Typst renderer does not read the fields. |
| Fit slide content | Reveal browser runtime | `native-runtime.js::fitContent` runs on Slide change, resize, media `load` and `loadedmetadata`, font readiness and content mutation. It calls `content-fit.js::fitSlide`, which applies `autoscaleMedia` (per bounded box, through the pure `distribute`) and then `uniformScale`, measuring `needed` heights of `boundedBoxes`. It records `section.pub-slide[data-pub-content-scale]` and dispatches `publisher-content-fit`. |
| Follow preview (status) | Publishing Preview shell | `app.presentation.native_preview.SHELL::updateFitNotice` reads the current Slide's `data-pub-content-scale` through same-origin `PublisherDeck` access and shows *Slide content reduced to N %* below 0.95, after problem messages. |

Checks: `apps/publisher/tests/content_fit.test.cjs` (through `tests/test_content_fit_js.py`), `apps/publisher/tests/native/test_media_autoscale.py`, `apps/publisher/tests/e2e/production-specs/content-fit.spec.mjs` (listed in `scripts/release.py::native`), `preview-status.spec.mjs`, and the plugin tests `design-authoring.test.js`, `ribbon-organization.test.js` and `slide-context-ui-smoke.mjs`.
