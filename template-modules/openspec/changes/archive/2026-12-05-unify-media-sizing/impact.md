# Impact: Unify media sizing

## Reviewed baseline

- **Code:** HEAD `cd1c823`, plus the working-tree implementation of the active change `add-slide-media-autoscale`, which is applied but neither integrated nor committed (inspected 2026-12-05). This change builds on that implementation: the Presentation runtime `content-fit.js`, the attributes `data-pub-autoscale` and `data-pub-min-height`, and authoring schema version 17.
- **Requirements:** baseline `openspec/specs/**`, plus the not yet integrated delta `openspec/changes/add-slide-media-autoscale/specs/slide-content-fitting/spec.md`. This change modifies that capability. It therefore integrates after `add-slide-media-autoscale` (see [design.md](design.md#delivery-slices-and-risks)).
- **Architecture:** the [suite foundation implementation map](../../specs/suite-foundation/architecture/implementation-map.md), and the proposed map addition in `add-slide-media-autoscale/companions/implementation-map.md`. No existing ADR covers authoring contract evolution.
- **Decisions:** the user decided on 2026-12-05 that no backwards compatibility is required, that Fit to slide is the default for every Publication, and that this change takes over the Media autoscale fields ([proposal.md](proposal.md#decisions-and-risks)).
- **Evidence:** measurements of the *Command Line Agents* export in Chromium and Firefox on 2026-12-05. They are cited in the proposal and are reproduced in Apply as before/after evidence.
- **Evidence gaps:**
  - No real Logseq read-back check exists yet. The pinned e2e host fails at graph creation, as recorded in `add-slide-media-autoscale/verification.md`.
  - Templates other than Suite Default are not shipped as built-ins. User-owned template copies may restyle media and were not inspected.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `media-sizing` (new) | Owner | Contract delta (ADDED) | It owns Media size per output, Media cropping, the preferred height, the Document maximum height, and the retirement of the replaced fields. |
| `slide-content-fitting` (added by `add-slide-media-autoscale`) | Owner of *Fit slide content* | Contract delta (REMOVED and MODIFIED) | *Select media autoscale for presentation media* is removed. *Bound media adjustment by a minimum height* and *Fit slide content in a fixed order* use Fit to slide and Fill free space, and Fixed and Original media keep their size. Alignment, stability and the Preview notice are unchanged. |
| `slide-context-formatting` | Consumer: the contextual menu shows "existing applicable media controls" | Unchanged | The requirement *Limit contextual fields to detected content* names media controls generically. Which controls apply is owned by `media-sizing`. Its scenarios do not name the replaced fields. |
| `authoring-ribbons` | Consumer: field placement and labels | Implementation only | It has no requirement naming media fields. Placement changes in `src/ribbon-model.js` follow the design. |
| `authoring-setup` | Consumer: schema update | Unchanged | Retired fields remain installed and use the existing retired-input handling, which shows *Retired Publisher inputs preserved*. Install and update obligations do not change. |
| `suite-foundation` | Consumer: contract ownership, Diagnostics, Plan output | Unchanged; implementation map publication | The diagnostic `RETIRED_INPUT` and its text already exist (`app/authoring/native_adapter.py`, `diagnostic_text.py`). The implementation map receives a binding section (see the design's mapping). |
| `neutral-default-theme` | Consumer: Suite Default template styles | Unchanged | The template closure keeps its files. The preferred height becomes a declared value of the runtime and renderer, not a theme requirement. |
| `interactive-app-components` | Transitive: the `app-component` type inherits `block` fields | Implementation only | The projected type properties in `app-component-authoring-extension.json` must follow the retired and added fields. This is the same reconciliation as in `add-slide-media-autoscale`. |

## Boundary assessment

**Edit publication (Authoring).**
- Core owner: the plugin config layer (`config/design-schema.js`, `config/authoring-semantics.js`).
- Entry point: the contextual menu and the inspector (`src/main.js`, `src/outline-controls.js`, `src/ribbon-model.js`).
- External capability: the Logseq SDK through the existing API adapter.
- Status: changed fields, reused boundary. Three new fields (Presentation Media size, Presentation preferred height, Document Media size) and one more (Document maximum height). Four fields retired. Two existing fields gain an activation. Labels of Media fit change.
- Contract: the new authoring extension `media-sizing-authoring-extension.json`.

**Plan output / Publish generation (Publishing, HTML adapter).**
- Owner: `app.renderer.block_renderer.BlockRenderer`.
- Status: changed. Size modes replace the `media.fit` frame logic and `media_autoscale_attrs`. The resolver and planner are reused; retired fields are excluded by the existing status filter in `app/authoring/resolver.py` and `planner.py`.

**Publish generation (Publishing, Typst adapter).**
- Owner: `app.renderer.typst_renderer`.
- Status: changed. Document Media size and the maximum height are implemented through Typst `image` width and height and `fit`.

**Fit slide content (Reveal browser runtime).**
- Owner: `content-fit.js` and `native-runtime.js`.
- Status: changed. The modes `fit` and `fill` replace `shrink` and `fill`. The preferred height becomes the starting height. The frame follows the picture's proportions.
- No new port is needed. The runtime reads DOM attributes declared by the renderer.

**Contract revision (cross-context).**
- Owner: Authoring produces it; Publishing consumes it through `app.contracts.extensions.extend_authoring`.
- Status: changed. The extension format gains retire and revise operations. That needs a new decision ([ADR-suite-011](architectural-decisions/adr-suite-011.md)).

No new outbound dependency is needed in any context.

## Model, architecture, and documentation effects

- **Model and glossary:**
  - New proposed terms *Media size*, *Media cropping* and *Preferred media height*.
  - The draft term *Media autoscale* from `add-slide-media-autoscale` is withdrawn.
  - The meaning of *Fit slide content* changes in which media take part.
  - See [domain-model-changes.md](domain-model-changes.md).
- **Contracts:**
  - `apps/publisher/app/contracts/manifest.json` and a new extension file.
  - `app/contracts/extensions.py`, and `scripts/contracts-check.mjs` or the equivalent check of extension operations.
  - `app-component-authoring-extension.json` (projected type properties).
  - `contracts/README.md`: its "additive" statement must be updated.
- **Plugin:**
  - Config: `config/design-schema.js` and `config/authoring-semantics.js`, which raises the schema version to 18.
  - UI: `src/ribbon-model.js`, for placement and labels.
  - Generated output: `docs/*.json` projections and `dist`.
  - Tests: `design-authoring.test.js`, `ribbon-organization.test.js`, `ribbon-model.test.js`, `installer.test.js`, `api.test.js`, the smoke tests `slide-context-ui-smoke.mjs` and `design-authoring-ui-smoke.mjs`, and the e2e fixture `tests/e2e/schema-fixture.mjs` and spec `slide-context-formatting.spec.mjs`.
- **Publisher:**
  - Renderers: `app/renderer/block_renderer.py` and `app/renderer/typst_renderer.py`.
  - Diagram sizing: `app/media/diagrams.py`. Animated diagram height currently uses `media.height` with a default of 380 px.
  - Runtime: `resources/runtime/content-fit.js`, `native-runtime.css`, and `resources/native.css` (the hidden 500 px cap).
  - Tests: `tests/native/test_media_autoscale.py` (replaced), `test_slide_context_formatting.py`, `content_fit.test.cjs`, `content-fit.spec.mjs` and `html.spec.mjs`.
  - Fixture generator: `scripts/proof_content_fit.py`.
  - Generated e2e seeds: `tests/e2e/*-native-seed.mjs`, plus the generated fixtures under `tests/fixtures/logseq2/generated/` that carry the replaced keys. These need regeneration or review.
- **Historical evidence that stays unchanged:** `apps/publisher/docs/verification/media-backgrounds/**` and `docs/performance/**/qualification/*.json` mention the old keys, but they are dated evidence and are not rewritten. Background media have their own fields and are out of scope.
- **Qualification and migration:** a new sealed Suite Default capability receipt, because the renderer hashes change, and entries in `docs/migration/destination-changes.json`.
- **Descriptive documentation:** `apps/publisher/docs/presentation-document-options.md` describes media options and must be checked.

## arc42 impact

The handbook pages in `openspec/system-architecture/` do not describe media sizing; `crosscutting-concepts.md` and `building-blocks.md` were checked by search for media terms. The ADR index `architectural-decisions.md` gains ADR-suite-011 at integration. The concrete binding goes into the suite foundation implementation map, replacing the *Fit slide content and Media autoscale* section proposed by `add-slide-media-autoscale`. No other view changes.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Authors sizing media on Slides; requires the updated plugin and schema version 18 | `user-doc/README.md`, *Format content inside a Slide*, subsection *Fit images on full slides* (added by `add-slide-media-autoscale`) | Update. Rewrite the subsection as *Size images and other media*: the Presentation and Document choices, cropping, and the retired-field notice. Keep the anchor or add a redirect sentence, because the Preview paragraph links to it. |
| Authors upgrading existing graphs | `user-doc/README.md`, the upgrade section (*Back up the graph, replace the plugin folder...*) | Update. Add one sentence: earlier size, fit and autoscale values are kept but ignored, appear as retired inputs, and must be set again with Media size. |
| Authors reading Preview notices | `user-doc/README.md`, *Preview and troubleshooting* | Reuse. Only the link target name changes. |
| Readers of the legacy property reference | `apps/publisher/docs/presentation-document-options.md`, rows `width` and `height` (line 1099 f.) and the `p.width` example (line 465). The legacy keys `p.width` and `d.width` map to the output-specific fields, which remain. | Update the two rows to state that the values apply as Fixed size. No other section describes media sizing. |
