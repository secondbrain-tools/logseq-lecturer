# Impact: Add slide media autoscale

## Reviewed baseline

- Specs: `openspec/specs/slide-context-formatting/spec.md` (contextual media fields), `openspec/specs/suite-foundation/spec.md` and `domain-model.md` (Follow preview, Slide reference, Diagnostic). No current requirement describes how Slide content is fitted into the content area. The runtime behavior is unspecified.
- Contracts: the frozen `apps/publisher/app/contracts/authoring-contract.json` (fields `media_height`, `presentation_media_height`, `media_fit`, `expand_height`) and the additive extension mechanism `apps/publisher/app/contracts/extensions.py::extend_authoring`. The packaged `manifest.json` registers six extensions. The highest `schemaVersion` is 16 (`presentation-contents-authoring-extension.json`).
- Implementation map: `openspec/specs/suite-foundation/architecture/implementation-map.md`. It maps the Reveal browser runtime for App Components but not content fitting.
- Code inspected: `native-runtime.js::fitContent` (uniform scale, up to 8 passes, 2 px tolerance, skipped for `pub-expand-height`), `native-runtime.css` (scaling rule, working-tree origin change), `app/renderer/block_renderer.py::BlockRenderer.part` (media style emission), `app/authoring/media.py::media_css`, `app/presentation/native_preview.py::SHELL` (same-origin Preview frame with `#state` status), `apps/logseq-plugin/config/design-schema.js` (media field definitions), `config/authoring-semantics.js` (media content kinds and units), `src/ribbon-model.js` (labels).
- Evidence: measurements on the exported *Command Line Agents* Publication (Slide 6: available 714 px, needed 1075 px, image 420 px, scale 0.665). An isolated browser run of the patched CSS confirmed that the content's left edge equals the title's left edge.
- Evidence gap: no automated test covers `fitContent` today. Production browser specs run only when listed in `scripts/release.py::native` (`npm run test:e2e`), and CI does not run them.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `slide-content-fitting` (new) | Owner | Contract delta | New requirements for media autoscale, minimum height, fitting order, scaling origin and the Preview notice. |
| `slide-context-formatting` | Consumer of media field metadata | Unchanged with reason | New fields declare image, video and diagram content kinds, so the existing contextual menu rules include them. Tests confirm this. |
| `suite-foundation` (Follow preview) | Host of the Preview shell | Unchanged with reason | Availability, revision and position behavior are unchanged. The new status message uses the existing `#state` element and is owned by the new capability. |
| `authoring-ribbons` | Editing surface | Implementation only | Labels, group placement and help for two fields. No ribbon obligation changes. |
| `presentation-contents`, `neutral-default-theme`, `document-heading-numbering` | Unrelated output features | Unchanged with reason | They do not read media autoscale. Generated Contents Slides go through the same fit runtime and keep Off behavior. |

## Boundary assessment

**Edit publication (Authoring).** Driving adapters: the outline controls and inspector (`src/outline-controls.js`, `src/main.js`) through `src/ribbon-model.js`. Application and domain bindings: change `config/design-schema.js` (two presentation-only fields next to the existing media fields), `config/authoring-semantics.js` (content kinds and units are derived from the existing `media_` key pattern; confirm) and `config/glyphs.js` if a glyph is needed. Port and adapter: reuse the native schema install, typed choice and text writes, conflict guards and read-back. The producer projection comes from `scripts/export-schema.mjs` through `src/authoring-contract.js`. No new host port.

**Plan output (Publishing).** Reuse `NativeAdapter` and `SettingsResolver`. The new fields reach `node.settings` as `media.autoscale` and `media.minHeight` after the additive extension is loaded through `app/contracts/__init__.py` and `manifest.json`. Change: validation of the choice and length in the renderer path (`BlockRenderer.part`), or in `media_css` if the error codes belong there. No planner or asset change.

**Publish generation, HTML adapter (Publishing).** Change `BlockRenderer.part` to emit declarative data attributes on media elements (`img`, `video`, the animated diagram wrapper), carrying the mode and the resolved minimum. The preferred size stays in the existing inline style. Typst (`app/renderer/typst_renderer.py`) is unaffected because the fields target presentation only. A test proves this.

**Fit slide content (Publishing, browser runtime adapter).** Change `native-runtime.js::fitContent` and `native-runtime.css`. The runtime is the driving adapter and runs on Reveal events, resize, media `load` and `loadedmetadata`, and font readiness. The pure part of the fitting calculation (distributing free or missing height among media) is a module-level function that can be tested without layout. No outbound port. Expose the applied scale on the Slide for the Preview shell.

**Follow preview status (Publishing).** Change `native_preview.py::SHELL` to read the current Slide's applied scale through the existing same-origin `PublisherDeck` access and show or hide the status. No new route or event.

**Contracts.** Create `apps/publisher/app/contracts/slide-media-autoscale-authoring-extension.json` (schemaVersion 17 unless integration finds a collision), register it in `manifest.json`, regenerate the producer projections in `apps/logseq-plugin/docs/` and update `contracts/README.md`'s additive revisions paragraph. `npm run contracts:check` verifies the result.

## Model, architecture, and documentation effects

- Model: two proposed terms (*Media autoscale*, *Fit slide content*) for the Publishing section of `openspec/specs/suite-foundation/domain-model.md` and two glossary rows in `openspec/system-architecture/glossary.md`. Details are in [domain-model-changes.md](domain-model-changes.md).
- Implementation map: add a *Fit slide content* row next to the existing Reveal browser runtime row in `openspec/specs/suite-foundation/architecture/implementation-map.md`.
- Code and tests: `native-runtime.js`, `native-runtime.css`, `block_renderer.py`, `native_preview.py`, plugin `design-schema.js`, `ribbon-model.js`, and the test files listed in the design.
- Configuration and API references: new native properties `logseq_publisher_presentation_media_autoscale` and `logseq_publisher_presentation_media_min_height`. No renamed keys, no changed meanings of existing keys.
- ADRs: none affected. See [architectural-decisions.md](architectural-decisions.md).

## arc42 impact

The existing building-block and runtime views describe the Reveal browser runtime at the necessary level. Only the implementation map row and the glossary entries change. No handbook page or diagram needs a rewrite.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Presentation author whose Slide looks shrunk or whose larger image does not grow | `user-doc/README.md` → *Format content inside a Slide* lists contextual fields but does not explain content fitting. | Update that section with a short subsection on how full Slides are fitted, the three autoscale choices, the minimum height, and the Preview notice. Reuse the whole section. No new page is needed, because the topic is one procedure inside existing Slide formatting. |
| Author troubleshooting in Preview | `user-doc/README.md` → *Preview and troubleshooting* | Add one sentence that names the new status message and links to the subsection above. |
| Administrators and operators | Installation and updates sections | No impact. The schema update arrives through the existing Install / update flow, which the existing text already covers. |
