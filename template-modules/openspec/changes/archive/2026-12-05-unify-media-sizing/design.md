# Design: Unify media sizing

## Approach and decisions

One field set replaces the overlapping media size inputs. It is realized in the existing Authoring config layer, the existing contract extension chain, both Publishing renderers and the Fit slide content runtime. The meanings are defined in [domain-model-changes.md](domain-model-changes.md). The behavior is specified in [media-sizing](specs/media-sizing/spec.md) and [slide-content-fitting](specs/slide-content-fitting/spec.md).

### Field set (authoring schema version 18)

| Key | Path / target | Choices or type | Default | Shown when |
| --- | --- | --- | --- | --- |
| `presentation_media_size` (new) | `media.size` / presentation | `fit`, `fill`, `fixed`, `original` | `fit` | always, for image, video and diagram content |
| `presentation_media_preferred_height` (new) | `media.preferredHeight` / presentation | length | template value | `presentation_media_size` in `fit`, `fill` |
| `presentation_media_min_height` (from `add-slide-media-autoscale`) | `media.minHeight` / presentation | length | 25 % of the box | `presentation_media_size` in `fit`, `fill` |
| `presentation_media_width`, `presentation_media_height` (existing) | `media.width`, `media.height` / presentation | length | none | `presentation_media_size` = `fixed` |
| `document_media_size` (new) | `media.size` / document | `text`, `original`, `fixed` | `text` | always, for image, video and diagram content |
| `document_media_max_height` (new) | `media.maxHeight` / document | length or % of body height | template value | `document_media_size` = `text` |
| `document_media_width`, `document_media_height` (existing) | `media.width`, `media.height` / document | length | none | `document_media_size` = `fixed` |
| `media_fit` (existing, relabelled as *Cropping*) | `media.fit` / shared | `contain` (*Show whole image*), `cover` (*Fill frame and crop edges*); `natural` retired | `contain` | an output with size `fixed` and both its dimensions set (activation, evaluated per output) |
| `media_width`, `media_height`, `presentation_media_autoscale` | — | retired | — | never; shown only as retired inputs |

The four existing output-specific width and height fields leave the advanced *Output overrides* group and move to the media tab. Cropping uses a contract activation with `exists` conditions: Fixed size and both dimensions of the same output. The Publisher resolver evaluates activation per output (`app/authoring/resolver.py` considers only fields of the current target), so an inactive cropping value does not reach the other output's settings. The plugin uses the same condition as `ui.showWhen`. Fields whose default is Fit to slide or Text width are active when the size is unset or one of the matching choices.

### Defaults (decisions 3 and 4 of the proposal, accepted by the user on 2026-12-05)

- **Presentation preferred height in Suite Default: 500 px.** This keeps today's visible size of top-level media. It becomes a declared value instead of the hidden `native.css` cap (`.pub-content>.pub-children>.pub-cell>.pub-node>.pub-body img { max-height:500px }`), and it applies to nested cells too.
  - The Reveal theme rule `.reveal img { max-height:95% }` is not relied on. It has no effect in auto-height cells, and it stays only as a safeguard for elements the Publisher does not size.
  - The value is declared as the CSS custom property `--pub-media-preferred-height` in the Publisher's `resources/native.css`, which every template loads. A template can override the property. (Apply revision: the Suite Default theme exists in two copies, `builtin_artifacts` and `template-modules`, and another change edits them concurrently; one Publisher declaration avoids divergence.)
- **Document maximum height in Suite Default: 50 % of the body height.** The Typst renderer declares the default (`DocumentRenderer.DEFAULT_MAX_HEIGHT`). It measures the picture inside `layout` and sets only the image width, so the frame keeps its proportions and alignment works. A template-level override is not provided yet.

### Rendering by size choice

- **HTML (`block_renderer.py`):**
  - One function, `media_size_attrs(node)`, replaces `media_autoscale_attrs`.
  - For `fit` and `fill` it emits `data-pub-media-size` and `data-pub-min-height`. The style sets the authored preferred height or `height:var(--pub-media-preferred-height,500px)`, `width:auto`, `max-width:100%` and `max-height:none`, so the frame takes the picture's proportions.
  - For `fixed` it emits the set dimensions and `object-fit` from Media cropping.
  - For `original` it emits `width:auto;height:auto;max-width:100%`.
  - The `width:100%` default and the 500 px cap in `native.css` are removed.
- **Runtime (`content-fit.js`):**
  - The modes become `fit` and `fill`.
  - The starting height is the rendered height after layout, lowered to the height at column width (`maximumHeight`, from `naturalWidth/naturalHeight` or `videoWidth/videoHeight` and the parent's content width). With `width:auto`, the browser derives the width from the picture's ratio, so no CSS `aspect-ratio` is needed. Media without an intrinsic ratio, such as the animated diagram wrapper, have no maximum.
  - `distribute` additionally receives a per-medium maximum: the height at column width. Fill free space never exceeds it.
  - Its arithmetic and tests carry over.
- **Animated diagrams:** today the wrapper's height comes from `media.height` with a default of 380 px (`app/media/diagrams.py`). It becomes the preferred height for `fit` and `fill`, and the Fixed size height for `fixed`.
- **Typst (`typst_renderer.py`):**
  - `text` measures the picture inside `layout` and sets the width to the smaller of the column width and the maximum height times the picture's ratio. A percentage refers to `size.height`, the body height; in an unbounded container there is no limit.
  - `original` uses the measured natural width, at most the column width.
  - `fixed` uses the document dimensions and `fit` from Media cropping.

### Contract evolution

The extension format gains one operation, `reviseFields`, applied in manifest order after additions. Each entry is the complete new field record from the producer projection. It expresses retirement (`semantics.status` = `retired`), retired choices (`legacy`), and new labels, help, placement and activation. The rationale and limits are in the [ADR-suite-011](architectural-decisions/adr-suite-011.md). The extension file is `apps/publisher/app/contracts/media-sizing-authoring-extension.json` (schemaVersion 18). It is registered after `slide-media-autoscale-authoring-extension.json`.

### Decisions already taken

- No backwards compatibility and no conversion of stored values (proposal, decisions 1, 2 and 5).
- The retired-input mechanism is reused, so Setup needs no change.

## Hexagonal realization

### Edit publication / Authoring

- **Driving adapter and application entry point:** the contextual menu and inspector in `src/main.js` and `src/outline-controls.js`; placement through `src/ribbon-model.js::ribbonPlacement` (its media branch) and `ribbonFieldLabel`.
- **Domain rules and application implementation:**
  - Field definitions in `config/design-schema.js`.
  - Defaults and activation in `config/authoring-semantics.js` (schema version 18).
  - Retirement in `config/authoring-scope.js` (retired list) together with the contract's `reviseFields`.
- **Outbound ports and contract references:** the existing SDK API adapter (`src/api.js`) for property writes. The producer projections are `docs/authoring-contract.json` and `docs/schema-manifest.json`.
- **Driven adapters and mappings:** the Logseq property API. The keys stay `logseq_publisher_<key>`. Retired properties stay installed.
- **Composition location:** `src/main.js` as today.
- **Source dependency direction:** config → model → presentation. No new imports. `npm run test:architecture` scans the real graph with its existing negative controls.
- **Runtime and failure flow:**
  - Choosing a size writes one property.
  - Activation hides inapplicable fields.
  - Their stored values stay inactive and contribute no output, per the contract's activation rule.
- **Verification:** see the verification strategy below.

### Contract revision / Authoring → Publishing

- **Entry point:** `app.contracts.extensions.extend_authoring`. Its callers load `manifest.json` in order.
- **Rules:**
  - Revisions may target only fields of earlier contract layers, once per extension.
  - They may not change `key`, `apiKey`, `path`, `target`, `type`, `cardinality` or `allowedTypes`, and they may not remove a choice.
  - Violations raise new `ContractError` codes: `AUTHORING_EXTENSION_REVISE_UNKNOWN`, `AUTHORING_EXTENSION_REVISION_DUPLICATE`, `AUTHORING_EXTENSION_REVISION_FORBIDDEN` and `AUTHORING_EXTENSION_CHOICE_REMOVED`.
- **Checks:** `scripts/contracts-check.mjs` compares the final state of every added or revised field with the producer projection.
- **Dependencies:** `app.contracts` remains free of renderer imports.

### Plan output and Publish generation / Publishing

- **Entry point:** `NativeProcessor`, as today.
- **Rules:**
  - The resolver (`app/authoring/resolver.py`) and planner (`planner.py`) already skip retired fields.
  - `native_adapter.py` emits `RETIRED_INPUT` warnings for stored retired values.
- **Driven adapters:**
  - `BlockRenderer.media_size_attrs`, plus its media style block.
  - `app/media/diagrams.py`, for the animated-diagram height.
  - The Typst media branch in `typst_renderer.py`.
  - The runtime resources `content-fit.js`, `native-runtime.css` and `native.css`.
  - The default preferred height in `resources/native.css`.
- **Failure flow:** invalid choices or lengths raise `NativeDataError` codes, as before: `MEDIA_SIZE_INVALID`, `MEDIA_PREFERRED_HEIGHT_INVALID`, the existing `MEDIA_MIN_HEIGHT_INVALID`, and `MEDIA_MAX_HEIGHT_INVALID`. The current build is preserved by the existing lifecycle.
- **Dependencies:** renderers import `app.authoring.media` and length conversion only, as today. `scripts/architecture.py` checks the graph.

### Fit slide content / Reveal browser runtime

- **Changes against `add-slide-media-autoscale`'s design:** the attribute is renamed from `data-pub-autoscale` to `data-pub-media-size` (values `fit`, `fill`), `distribute` receives per-medium maxima, and the start height is limited to the column width.
- **Unchanged:** the triggers, the bounded boxes, `needed` and the Preview notice.

## Delivery slices and risks

1. **Contract operations.** Retire and revise in `extensions.py`, collision tests, and the contracts check, with no field changes yet.
2. **Presentation Media size end to end.** Plugin fields and retirement; the HTML renderer; the runtime modes and maxima; the default preferred height; the removal of the 500 px cap and the `width:100%` default.
3. **Document Media size.** Typst branch and maximum height.
4. **Media cropping.** Labels, UI rule, and the renderers applying cropping only for Fixed size with both dimensions.
5. **Fixtures, qualification and documentation.** Real-deck before/after evidence, a new Suite Default receipt, the migration ledger, and the user guide.

Risks:

- **Integration order.** `slide-content-fitting` must exist in the baseline before this change's delta can be archived; OpenSpec reports this today. `add-slide-media-autoscale` is therefore integrated first, and this change integrates after it. Apply can run before either integration, on the shared working tree.
- **Visible changes.** Every medium that relied on `width:100%` or a retired value changes size. Before/after measurements over the *Command Line Agents* export are required evidence.
- **Typst clamping.** If the asset metadata lacks pixel dimensions for some media, for example PDF diagram variants, the clamp needs Typst `measure`. Slice 3 must cover a diagram and a video poster.
- **Rollback.** Reverting the extension and code restores the previous behavior. Stored new values would then be unknown fields and would be reported by the existing `UNKNOWN_PUBLISHER_FIELD` diagnostic.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/media-sizing/spec.md` | Requirement merge (new capability) | `openspec/specs/media-sizing/spec.md` | `openspec validate --all --strict` |
| `specs/slide-content-fitting/spec.md` | Requirement merge after `add-slide-media-autoscale` is integrated | `openspec/specs/slide-content-fitting/spec.md` | strict validation; no remaining "Media autoscale" or "Shrink first" in the merged spec |
| [domain-model-changes.md](domain-model-changes.md) | `companions/model-and-glossary.md` (Apply) | `openspec/specs/suite-foundation/domain-model.md`, Publishing; `openspec/system-architecture/glossary.md` | term search; glossary links resolve |
| `add-slide-media-autoscale/companions/implementation-map.md` | `companions/implementation-map.md` (Apply): replaces the section *Fit slide content and Media autoscale* with *Fit slide content and Media size* | `openspec/specs/suite-foundation/architecture/implementation-map.md` | link check; symbols exist |
| [ADR-suite-011](architectural-decisions/adr-suite-011.md) | Publish the record with its actual status | `openspec/system-architecture/adr-suite-011.md`, plus an index entry in `architectural-decisions.md` | index link; status matches the user's decision |
| `contracts/README.md` (outside tree) | Apply: describe retire and revise operations and list the media sizing extension | same | `npm run contracts:check` |
| `openspec/catalog.json` | Add `media-sizing` at integration | same | strict validation |

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Field set, defaults, activation, retirement | Plugin `node --test` in `design-authoring.test.js` (fields, schema 18, activations, retired list) and `ribbon-organization.test.js` (placement, labels, cropping `showWhen`) | Config and model only |
| Contextual menu shows the right fields per size | `slide-context-ui-smoke.mjs`: switch sizes and assert visible fields; cropping hidden for Fit to slide and shown for Fixed size | Simulated host |
| Real Logseq read-back | Plugin e2e `slide-context-formatting.spec.mjs` | Currently blocked by the host's graph creation failure; record as Not run if still blocked |
| Contract operations | pytest for `extend_authoring`: retire, revise, the forbidden revision of `path`, retiring an unknown field, and order; `npm run contracts:check` | Negative controls: removing the retire operation from the manifest must fail the check |
| Retired inputs ignored with warning | pytest: a node with `media.width`, `media.autoscale` and `media.fit=natural` produces a `RETIRED_INPUT` warning per value and output identical to the node without them | Uses the real decode path |
| HTML size attributes and styles | pytest `tests/native/test_media_sizing.py`, replacing `test_media_autoscale.py`: each choice's attributes and styles, invalid values, the Document unaffected | Renderer only |
| Distribution with maxima | `content_fit.test.cjs`: existing cases plus maxima, property tests for the conservation and maximum invariants | Pure function |
| Fitting in a real browser | `content-fit.spec.mjs` on regenerated fixtures: Ralph-like portrait (scale 1, full group width), diagram fit vs. fill, Original size limit, the column-width growth stop, left alignment of a narrow picture, Fixed size scaling, no scroll containers | Chromium; one Firefox run with the WebDriver BiDi probe from 2026-12-05 for the scrollbar and alignment checks |
| Document sizes | pytest on Typst source for each choice, and a compiled PDF check that a tall image's rendered height is at most 50 % of the body height (`pypdf` or Typst query) | Suite Default only |
| Real deck | Exported *Command Line Agents* before and after: per-Slide scale, media frames, screenshots of Slides 6, 18 and 20 | Local evidence |
| Architecture | `npm run test:architecture`, `scripts/architecture.py` through `npm run check` | Existing negative controls |
| Gates | `npm run check`, `npm run migration:check`, `npm test`, full pytest, `openspec validate --all --strict`, book build and `docs-check.py` | — |

## arc42 views

Handbook pages do not change. The ADR index and the implementation map follow the mapping above.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Authors sizing media on Slides and in PDFs | `user-doc/README.md`, *Format content inside a Slide* → *Fit images on full slides* | Rewrite as *Size images and other media*. Cover the Presentation choices, the Document choices, cropping, and where to find them (the media tab → *Size and fit* → *Presentation size* and *Document size*). Keep the anchor `fit-images-on-full-slides` through a short sentence, or update the Preview paragraph's link. | Labels verified in the smoke test and, if possible, in the real host; `docs-check.py`; whole-section review |
| Authors upgrading | `user-doc/README.md`, the upgrade paragraph | Add one sentence about retired size, fit and autoscale values | Review against the retired-input notice text |
| Readers of the legacy reference | `apps/publisher/docs/presentation-document-options.md`, `width` and `height` rows | State that they apply as Fixed size | Source check |
