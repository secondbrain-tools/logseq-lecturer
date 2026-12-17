# Design: Add slide media autoscale

## Approach and decisions

Keep fitting in the browser runtime, where layout is known. Add two presentation-only native fields through a new additive authoring extension. The renderer translates them into declarative attributes on media elements. A new runtime module measures the displayed Slide and distributes height among media before it falls back to the existing uniform scale. The *Fit slide content* and *Media autoscale* meanings are defined in [domain-model-changes.md](domain-model-changes.md). The [slide-content-fitting delta](specs/slide-content-fitting/spec.md) owns the behavior.

| Native field | Canonical presentation path | Scope | Representation |
| --- | --- | --- | --- |
| `presentation_media_autoscale` | `media.autoscale` | Content nodes with image, video or diagram content (same `allowedTypes` as `presentation_media_height`) | Choice `off`, `shrink`, `fill`; labels *Off*, *Shrink first*, *Fill space*; effective default `off` |
| `presentation_media_min_height` | `media.minHeight` | Same | Length, validation `length`, units `target-qualified-length`; effective default unset (runtime uses 25 % of the bounded box) |

Decisions within this design:

- **Separate fields instead of a new length keyword.** `media.height` is a validated length shared with Document output. A keyword such as `fill` would break the `length` validation and the Typst renderer. A separate choice keeps existing values and meanings intact.
- **Declarative HTML, procedural runtime.** `BlockRenderer.part` emits `data-pub-autoscale="shrink|fill"` and, when authored, `data-pub-min-height="<css length>"` on the media element (the `img`, `video`, or the wrapper `div` of an animated diagram). With Off, it emits no attributes, so Off output is byte-identical to today's except for the shared runtime resources.
- **Preferred size.** The existing inline style (authored height, otherwise `width:100%` or natural) defines the preferred height. The runtime records it once per layout pass by measuring with autoscale overrides removed.
- **Fill width cap.** When the renderer has set `max-width:none` because of an authored dimension, a Fill or Shrink medium additionally receives `max-width:100%` from the runtime CSS. A growing frame then cannot widen the column. The visible image stays inside the frame through the existing `object-fit`.
- **Pure distribution function.** The arithmetic of steps 2 and 3 of the spec's fitting order (equal sharing of free height among Fill media; proportional reduction toward minimums) lives in a function without DOM access. It can then be tested exhaustively in Node.
- **Scaling origin.** Keep the working-tree change `transform-origin: top left` in `native-runtime.css`. Keep the logical width of 100 % as the existing comment requires.
- **Applied scale exposure.** The runtime writes the result to `section.pub-slide[data-pub-content-scale]`. This attribute is the only interface the Preview shell reads.
- **Preview threshold.** The threshold of 0.95 and the message text are constants in `native_preview.py::SHELL`.

No decision is blocked. Changing the default from Off is out of scope; see the proposal.

**Contract delivery (decided by the user on 2026-12-04 during Apply).** Apply writes the additive extension, its `manifest.json` registration and the regenerated plugin producer projections directly in the working checkout, so that the end-to-end checks run there. This deviates from the staging-and-isolated-candidate procedure of `2026-12-02-add-presentation-roadmap`. Integration still reconciles the extension ordering, `schemaVersion`, the migration ledger, the candidate binding and the contract README against the then-current baseline.

The projected `app-component` type inherits every `block` field. Adding the two fields to `block` therefore changes that type's projected property list, and `contracts-check.mjs` compares the active type records with the producer. Apply updated only the `types[0].properties` list of `app-component-authoring-extension.json` (two added keys) and its digest in `manifest.json`. Its fields, producer projection approvals and base digest are unchanged. Integration must confirm this in-place reconciliation of an earlier revision or replace it with a dedicated type-revision mechanism.

## Hexagonal realization

### Edit publication (Authoring)

- Driving adapter and application entry point: the existing outline controls (`apps/logseq-plugin/src/outline-controls.js`) and inspector (`src/main.js`). Both consume `src/ribbon-model.js::ribbonModel`.
- Domain rules and application implementation: `config/design-schema.js`. Next to the existing `presentation_media_height` loop, add `choice('presentation_media_autoscale', …, 'Media', content, {target:'presentation', path:'media.autoscale', ui:{...image, advanced:false}})` and `text('presentation_media_min_height', …, {target:'presentation', path:'media.minHeight', validation:'length', ui:{...image, showWhen:any('presentation_media_autoscale',['shrink','fill'])}})`. `config/authoring-semantics.js` derives content kinds and units from the `presentation_media_` key prefix; confirm this with a test and do not add a special case. Labels and help go in `src/ribbon-model.js` (*Autoscale*, *Minimum height*), and the glyph in `config/glyphs.js` reuses `image`.
- Outbound ports and contract references: reuse the native schema install, typed writes, conflict guards and read-back. The producer projection comes from `scripts/export-schema.mjs` and `src/authoring-contract.js`. No new port.
- Driven adapters and cross-context mappings: the generated producer projections in `apps/logseq-plugin/docs/` and the new consumer extension `apps/publisher/app/contracts/slide-media-autoscale-authoring-extension.json`.
- Composition location: the existing plugin build (`npm run build --workspace logseq-plugin-publisher`).
- Source dependency direction: `design-schema.js` (config) → no new imports. `ribbon-model.js` keeps its presentation-layer imports; `scripts/architecture-js.mjs` continues to check this.
- Runtime and failure flow: unchanged save/read-back semantics. A write conflict uses the existing guard.
- Verification: V1, V7.

### Plan output and Publish generation, HTML adapter (Publishing)

- Driving adapter and application entry point: `app/native_processor.py::NativeProcessor.export` → `PresentationRenderer.render` → `BlockRenderer.part`.
- Domain rules and application implementation: in `app/renderer/block_renderer.py::BlockRenderer.part`, for `image`, `video` and `diagram`, read `media.autoscale` (`off` default) and `media.minHeight`. Reject other values with `NativeDataError('MEDIA_AUTOSCALE_INVALID', node.source.source_uuid)` and invalid lengths through `convert_length` with `MEDIA_MIN_HEIGHT_INVALID`. Both errors surface as Diagnostics through the existing error path. Emit the data attributes on the element that carries the media style.
- Outbound ports and contract references: none needed. The values arrive in `node.settings` from the existing `NativeAdapter` and `SettingsResolver` once the extension is loaded through `app/contracts/__init__.py` and registered in `app/contracts/manifest.json`.
- Driven adapters and mappings: `app/renderer/typst_renderer.py` is unchanged, and the fields' `target: presentation` keeps them out of Document settings.
- Composition location: `app/renderer/runtime.py`. Add `content-fit.js` to `NAMES` and to the injected script list before `native-runtime.js`. Update the qualification exclusion set in `runtime.py` (it excludes the project-owned runtime files from the pinned-library digest check) to include `content-fit.js`.
- Source dependency direction: the renderer imports only `app.authoring.media` and `app.renderer.layouts` helpers, as today. There are no new cross-context imports. `scripts/architecture.py` continues to scan.
- Runtime and failure flow: an invalid value fails the target before commit. The current build pointer remains unchanged (existing transaction ownership).
- Verification: V2, V3, V4.

### Fit slide content (Publishing, browser runtime adapter)

- Driving adapter and application entry point: `native-runtime.js` keeps its existing triggers (`ResizeObserver` on content and bodies, `MutationObserver`, capturing `load`, `document.fonts.ready`, deck `resize` and `overviewhidden`) and Slide changes. Add a capturing `loadedmetadata` listener for videos. Replace the body of `fitContent` with a call to `PublisherContentFit.fitSlide(slide, content)`.
- Domain rules and application implementation: new `app/renderer/resources/runtime/content-fit.js` defines `window.PublisherContentFit` with:
  - `distribute(boxHeight, contentHeight, media)` → new heights. It is pure. `media` is a list of `{mode, preferred, minimum}`. It implements fill sharing and proportional shrink, clamps to minimums, and returns the residual overflow.
  - `fitSlide(slide, content)` → applied scale. It handles the DOM: it resets overrides; measures preferred heights; resolves minimums (authored length in CSS, otherwise 25 % of the bounded box measured before scaling); and identifies bounded boxes (the content area, or `.pub-cell` inside a bounded grid layout `data-layout="rows"|"columns"`). For each box, it applies `distribute` as inline `height` on the media element. It then runs the existing uniform-scale loop (up to 8 passes, 2 px tolerance) and writes `data-pub-content-scale`. Fragments stay measured because Reveal hides them with opacity and visibility, which keep their layout. A test confirms this.
- Outbound ports: none. The module depends only on the DOM.
- Composition: script order injected by `runtime.py`.
- Source dependency direction: `native-runtime.js` → global `PublisherContentFit`; `content-fit.js` → nothing.
- Runtime and failure flow: `content-fit.js` is a required runtime resource (`runtime.py::NAMES`). A generation without it fails with `CAPTURED_RENDERER_RESOURCE_REQUIRED`, so `native-runtime.js` keeps no second copy of the scaling loop. Previously generated decks keep their own captured runtime. Measurement errors are caught, the Slide keeps scale 1, and the error goes to the console, matching existing runtime error handling for App Components.
- Measurement (revised during Apply): overflow is the height the children of a bounded box need, measured from their rendered boxes (`needed`), not `scrollHeight`. Bounded boxes are the content area and, in grid layouts, its direct cells (`boundedBoxes`). Auto-height cells are no longer measured on their own. Their margin or ink overhang previously shrank fitting Slides on every pass (see the proposal's correction).
- Verification: V5, V6, V8.

### Follow preview status (Publishing)

- Driving adapter: `app/presentation/native_preview.py::SHELL`.
- Implementation: after a Slide change or `publisher-content-fit` event (dispatched by `fitSlide` on the frame's `window`), read `frame.contentWindow.PublisherDeck.getCurrentSlide().dataset.pubContentScale`. Call `showStatus('Slide content reduced to N %')` when the value is below 0.95 and no higher-priority message is active. Otherwise clear only this message. Track the message kind so that availability, freshness and connection messages keep precedence.
- Outbound ports: none. Preview already has same-origin access to `PublisherDeck`.
- Verification: V9.

## Delivery slices and risks

1. **Alignment.** Commit the existing `transform-origin` change with V6's alignment check. This is independently shippable.
2. **Runtime fitting core.** Add `content-fit.js` with `distribute` and Node unit tests (V5). Wire `fitSlide` with Off-only behavior and prove that it matches the current uniform scale for genuinely overflowing content (V6 regression).
3. **Contract and authoring.** Add the extension, the projections and the plugin fields (V1, V7, V10).
4. **Rendering and modes.** Add renderer attributes and validation (V2, V3), then Shrink first and Fill space in the runtime with browser fixtures (V6, V8).
5. **Preview notice** (V9).
6. **Documentation and evidence** (V11).

Risks and mitigations:
- **Oscillation.** Changing media height can change text wrapping in side-by-side layouts. `fitSlide` recomputes at most 3 distribution passes before the scale loop and keeps the last stable result. The V6 columns fixture asserts convergence and the same result on repeated calls.
- **Measurement timing.** Fitting before images decode would use wrong natural sizes. The `load` and `loadedmetadata` triggers plus fixture V6 *late loading* address this.
- **Compatibility and rollback.** The fields are additive. Clearing them restores Off. A Publisher without the extension ignores the properties. A plugin without the fields leaves them untouched in the graph. Captured runtime resources make old Generations replay with their own runtime.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `apps/logseq-plugin/scripts/export-schema.mjs`, existing additive extensions | Generate the producer projections and the new consumer extension (schemaVersion 17, `baseAuthoringSha256` of the frozen contract), and register it last in `authoringExtensions` | `apps/logseq-plugin/docs/schema-manifest.json`, `apps/logseq-plugin/docs/authoring-contract.json`, `apps/logseq-plugin/docs/source-record-contract.json`, `apps/publisher/app/contracts/slide-media-autoscale-authoring-extension.json`, `apps/publisher/app/contracts/manifest.json` (files and `authoringExtensions`) | `npm run contracts:check`; field and path equality; no collision with active changes' extensions at integration |
| `contracts/README.md` additive revisions paragraph | Add *Slide media autoscale* with a link to the extension | Same paragraph | Link check in the docs build |
| Runtime resources | Add `content-fit.js` and update `native-runtime.js` and `native-runtime.css` | `apps/publisher/app/renderer/resources/runtime/`, `app/renderer/runtime.py` | V5, V6; resource capture in an exported build includes the new file |
| `openspec/specs/suite-foundation/architecture/implementation-map.md`, Reveal browser runtime rows | Prepare a *Fit slide content* row in `companions/implementation-map.md` naming `content-fit.js::fitSlide`, `distribute`, the trigger set in `native-runtime.js`, the `data-pub-content-scale` interface and the Preview reader | Same file, row after *Start an app and mount its occurrences* | Symbols exist; rendered inclusion in `openspec/system-architecture/implementation-map.md` |
| Model and glossary | See the [publication mapping](domain-model-changes.md#publication-mapping) | As mapped there | Glossary links resolve in the rendered book |
| `scripts/release.py::native` | Add `content-fit.spec.mjs` to the listed production specs | Same function | `npm run test:e2e` runs and reports the spec |
| `docs/migration/destination-changes.json`, `docs/migration/current-qualification/candidate.json` | Stage hash updates for changed imported paths and the contract manifest digest if the existing release workflow requires them | Same files | `npm run migration:check` |

No new CLI command, configuration key outside the native schema, deployment action or ADR publication is planned.

## Verification strategy

All browser checks run in Playwright Chromium against HTML exported by the real `NativeProcessor` from a native fixture. They do not use hand-written HTML. The fixture generator `apps/publisher/scripts/proof_content_fit.py` follows `proof_backgrounds.py`. It builds a native target with the Slides listed below and writes `output/playwright/content-fit/`. Viewport sizes: 1280×720 (the stage size) and 1440×1000. Fixture images are generated PNGs with known intrinsic sizes (1600×900 and 900×1600).

Fixture Slides: **A** (Slide 6 replica: H3, image at `10em`, three long lines) in Off and Fill space variants, plus **A-dense** (three more lines) in Off, Shrink first and Fill space variants. **B** (short text plus one image, free height). **C** (two images in one column with 300/200 px preferred heights and a 100 px minimum). **D** (two-column layout, image left and text right). **E** (rows layout with an image in a bounded row). **F** (three fragments plus Shrink first). **G** (Expand content height plus Shrink first). **H** (video with Fill space). **I** (static diagram SVG with Shrink first). **J** (image without an authored height, served with a 1 s delay). **K** (authored minimum `8em` above a preferred `6em`). **L** (portrait image with Fill space in a wide column). **M** (inline Contents Slide and title Slide, both Off).

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| V1 Native controls and scope | Plugin unit tests: extend `apps/logseq-plugin/tests/design-authoring.test.js` and `ribbon-organization.test.js` (fields exist, presentation target, paths, choices, labels, `showWhen` for minimum height, content kinds image/video/diagram, absent for code-only content). Extend `slide-context-ui-smoke.mjs` (Autoscale appears for an image block and not for a code block). Extend `apps/logseq-plugin/tests/e2e/specs/` with a real Logseq flow: set *Shrink first*, set minimum `5em`, reset both, and read native values back including absence. | The real-host flow needs the isolated Logseq e2e environment. Record a skip as a limitation, not as a pass. |
| V2 Renderer attributes and validation | `apps/publisher/tests/native/test_media_rendering.py`. Off emits no `data-pub-autoscale` and the output is byte-identical to a baseline render of the same node. `shrink` and `fill` emit the attribute on `img`, `video` and the animated diagram wrapper. An authored minimum emits normalized CSS. Invalid choice → `MEDIA_AUTOSCALE_INVALID`. Invalid length (`5 apples`) → `MEDIA_MIN_HEIGHT_INVALID`. Precedence: a Slide-level default is overridden by a block-level value through `SettingsResolver`. | Pure renderer and resolver. No browser. |
| V3 Document output unaffected | `apps/publisher/tests/native/test_document_renderer.py`. A node with both fields set produces Typst source identical to the same node without them. One compiled PDF in `tests/e2e/production-specs/document.spec.mjs` keeps the image size. | The PDF comparison checks the image box size, not pixels. |
| V4 Failure keeps the current build | `apps/publisher/tests/native/test_output_lifecycle.py` or `test_generation_publisher.py`. Generating with an invalid autoscale value reports the Diagnostic at the block and leaves the current pointer and previous files unchanged. | Uses the existing lifecycle fixtures. |
| V5 Distribution arithmetic | Node `node --test` file `apps/publisher/tests/content_fit.test.cjs`, run through the pytest wrapper `tests/test_content_fit_js.py` (pattern of `test_laserpointer_sync.py`), so `npm test` executes it. Cases: no overflow and no Fill → unchanged; overflow fully absorbed by one Shrink medium; proportional split 300/200 with minimum 100 and overflow 150 → 200/150; overflow larger than all budgets → all at minimum and positive residual returned; Fill sharing 400 px between two Fill media → +200 each; Fill and Shrink mixed; minimum ≥ preferred → no change; zero, negative and `NaN` inputs rejected or treated as no-op; Off media never change; floating-point totals within 0.5 px. Property test: 500 random cases assert that heights stay ≥ minimum, the total reduction equals min(overflow, budget), and the function is idempotent. | No DOM. |
| V6 Fitting in a real browser | New `apps/publisher/tests/e2e/production-specs/content-fit.spec.mjs` on the exported fixture. **A-Off** (Slide 6 replica, fits): scale 1 despite the H3 cell's margin overhang. **A-dense** (replica plus three lines, overflowing), Off: scale = available/needed ± 0.01 and image 420 px. Shrink first: image = max(25 % of available, 420 − overflow) ± 1.5 px, and scale = available/(needed − reduction) ± 0.01. Fill space: same as Shrink first, because there is no free space. Expected values are derived from the Off measurement of the same content, not from fixed pixel counts, so font metrics do not affect the check. **B-Fill:** scale 1, the image frame bottom within 2 px of the content area bottom, and the rendered image keeps its aspect ratio within 1 %. **C:** heights 200/150 ± 1 and scale 1. **D:** converges; two consecutive `fitSlide` calls give identical heights and scale; no cell overflows. **E:** the image shrinks inside its row and the other rows are unaffected. **G:** no `data-pub-content-scale` below 1, the image at its preferred height, and the Slide scrollable. **J:** after the delayed load, the result equals that of a preloaded run. **K:** equals Off. **L:** the frame width never exceeds the column width. **M:** unchanged scale and layout compared with a baseline export of the same Slides without the extension. Each Slide: the content's left edge equals the title's left edge ± 1 px, and there are no page errors. | Chromium only (the project's supported Preview engine). Screenshots are saved as evidence, not compared pixel by pixel. |
| V7 Authoring → export round trip | Extend `apps/publisher/tests/native/test_slide_context_formatting.py` or the generated native seed (`tests/e2e/generated-native-seed.mjs`) so that native properties written as the plugin writes them reach `node.settings` as `media.autoscale` and `media.minHeight`. | Uses the real contract loader with the new extension. |
| V8 Fragments, navigation, resize and media kinds | In `content-fit.spec.mjs`. **F:** step through all fragments and assert that scale and heights are constant. Navigate away and back, and assert that the results equal those of the first visit. Resize the viewport from 1440×1000 to 1280×720 and back, and assert that the results are restored. **H:** after `loadedmetadata`, the video frame fills and the scale is 1. **I:** the diagram shrinks before scaling. | Video uses a short generated WebM, as `backgrounds-browser.mjs` does. |
| V9 Preview notice | Extend `tests/e2e/production-specs/preview-status.spec.mjs` with a deck stub whose `PublisherDeck` reports Slides with scales 1 and 0.66: the message appears with *66 %*, hides after navigating back, yields to *Reconnecting…* while failed and returns afterwards. Add a check in `content-fit.spec.mjs` that the exported deck has no status element. Extend `tests/native/test_preview.py` so that the shell still serves and contains the threshold constant. | The stub isolates the shell. V6 covers the real runtime attribute. |
| V10 Contracts and architecture | `npm run contracts:check` (extension base digest, field collision, projection hashes); `npm run test:architecture` (existing negative controls still fail as designed); a unit test in `apps/publisher/tests/native/test_native_adapter.py` that `extend_authoring` rejects a duplicate `presentation_media_autoscale` field (`AUTHORING_EXTENSION_FIELD_COLLISION`). | The runtime JS has no imports. The architecture scan does not apply to it, so V5 and V6 cover it. |
| V11 Full gates and docs | `npm run check`, `npm test`, `npm run test:e2e` (with the new spec listed), `npm run migration:check`, `npx --no-install openspec validate --all --strict`, `./scripts/book.sh build`, `docs-check.py --source-only` and `docs-check.py`. A manual check on the *Command Line Agents* Publication: Slide 6 with Shrink first in live Preview, with before and after screenshots. | CI runs only the ribbon e2e. Wiring `test:e2e` into CI is outside this change's authority; Apply records this as a limitation. |

## arc42 views

The building-block and runtime views already describe the Reveal browser runtime and Preview. The only handbook-relevant change is the implementation map row and glossary entries mapped above. No diagram changes.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Presentation author whose full Slide shrinks text, or whose larger image does not grow | `user-doc/README.md` → *Format content inside a Slide* | Add the subsection *Fit images on full slides*. It explains that full Slides are reduced as a whole, the three Autoscale choices with one example each, the minimum height and its 25 % default, and that Document output is unaffected. Use the exact labels from the installed UI. | Review the whole *Format content inside a Slide* section for overlap. Verify labels against the plugin build. Run `docs-check.py`. |
| Author reading a Preview message | `user-doc/README.md` → *Preview and troubleshooting* | Add one sentence that names *Slide content reduced to N %* and links to the subsection. | Anchor link check in the rendered book. |
