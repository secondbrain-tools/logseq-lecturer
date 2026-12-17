# Design: add-inverse-slide-variant

## Approach and decisions

Authoring gains two choice fields and publishes them through a new revision of the authoring contract. A Template lists the variants it supports in its manifest. The Presentation renderer writes the variant and a dark-or-light mark onto each Slide element. Suite Default redeclares its colour roles for an inverse Slide from three Theme tokens with derived defaults, and its frame script carries the current Slide's variant to the area around the Slide.

### Field and contract

| Key | Label | Choices | Contract path | Target | On |
| --- | --- | --- | --- | --- | --- |
| `slide_variant` | Slide variant (ribbon on a Slide: Variant) | `standard` (Standard), `inverse` (Inverse) | `appearance.slideVariant` | presentation | Slide, Publication, Design profile |
| `chapter_start_variant` | Chapter-start variant | `standard` (Standard), `inverse` (Inverse) | `contents.chapterStart.variant` | presentation | Chapter, Publication, Design profile |

- On a Publication and a Design profile `slide_variant` is the default of their Slides, in the same way as the transition. The settings resolver needs no new rule for it.
- The plugin defines `slide_variant` beside the Slide's background fields and `chapter_start_variant` beside the other `chapter_start_*` fields, which `src/ribbon-model.js` already places in the group "Presentation chapter-start slide" of the Contents tab. Help goes into `config/property-help.js`. The two choices are shown directly.
- The schema version rises by one; `npm run schema:export` writes the projection.
- The revision file `apps/lecturer-app/app/contracts/slide-variant-authoring-extension.json` holds the two field records and their choices, in the format of `title-slide-style-authoring-extension.json`. `manifest.json` lists it last and records its hash. `npm run contracts:check` compares it with the plugin's projection.

### Template declaration

```yaml
slide-variants: [standard, inverse]
```

- `TemplateCatalog` reads the list into `ArtifactManifest.slide_variants`, as it reads `title-slide-styles`. An entry other than the two stable IDs fails with `TEMPLATE_SLIDE_VARIANT_INVALID: <template> / <entry>`.
- `NativeProcessor` passes `composition.template.slide_variants` to `PresentationRenderer.render`, beside `title_slide_styles`.

### Rendering

`PresentationRenderer`, for each authored Slide:

1. Resolve the variant: for an authored Slide `appearance.slideVariant` from its settings, which already include the Publication's and the Design profile's default; for a generated Chapter-start Slide `contents.chapterStart.variant` of its Chapter's settings, and else the Publication's default `appearance.slideVariant`; for any other generated Slide the Publication's default. No value means `standard`.
2. If the variant is not `standard` and the Template does not list it, use `standard` and add the notice `SLIDE_VARIANT_UNSUPPORTED` with the Slide's source, the variant and the Template's ID. Its text is added to `app/authoring/diagnostic_text.py`.
3. Decide the mark: resolve the variant's background and text colour — for `standard` the Theme's `theme_background` and `theme_text`; for `inverse` the tokens `inverse-background` and `inverse-text`, each falling back to the other standard colour — and call `is_dark(background, text)`.
4. Write `data-slide-variant="standard|inverse"` and `data-slide-scheme="light|dark"` on the Slide element and offer `slide.variant` and `slide.scheme` to a Template shell.

The steps 2 to 4 apply to generated Slides as well. A notice names the element whose own field asks for the variant: the Slide, the Chapter for a Chapter-start Slide, or once the Publication when the value is a default.

`is_dark` is a pure function in `app/authoring/styling.py`: it compares the relative luminance (WCAG definition) of the two colours and returns true when the text is lighter. The existing colour parser of that module reads the values.

### Suite Default

| File | Change |
| --- | --- |
| `manifest.yaml` | `slide-variants: [standard, inverse]`; three entries in `theme-tokens`: `inverse-background`, `inverse-text`, `inverse-accent`, each `type: color`, `outputs: [presentation]`, no default. |
| `template/theme.css` | The derived roles (muted, surface, border and the others that mix background, text and accent) move into a rule that applies to the document and to an inverse scope, so they are computed again where the base roles change. The inverse scope sets `--suite-background: var(--pub-token-inverse-background, var(--pub-text))`, `--suite-text: var(--pub-token-inverse-text, var(--pub-background))` and `--suite-accent: var(--pub-token-inverse-accent, <accent mixed toward the inverse text>)`. The standard values stay available under names of their own for the code block. |
| `template/semantic-blocks.css` | The fills and accents of tones are derived in the same shared rule. |
| `template/native-adapter.css` | The inverse scope applies to `section[data-slide-variant="inverse"]` and to the deck's frame while it carries the same attribute. A code block resets the roles to the standard values. `[data-slide-scheme="dark"] .pub-math` gets a filter that inverts lightness and keeps hue. |
| `template/layout.js` | On a Slide change, copy the current Slide's `data-slide-variant` to the footer and the edge decoration and, as `data-frame-variant`, to the page. The elements around the Slides get it, never an ancestor of the Slides: a Slide would otherwise inherit the colours of the current one during a transition. |
| `app/media/math.py` | Render a formula without a page fill. The image had an opaque white box behind the glyphs, which an inverted Slide would show as a black box. |

The exact mix for the derived accent and the exact filter are chosen during Apply against the contrast and formula tests; the requirement fixes the outcome, not the formula.

A Theme's own stylesheets are linked after the Template's and can address `[data-slide-variant="inverse"]` directly for anything the tokens do not cover, for example its edge decoration.

### Remaining choices

Chosen during Apply: the footer, the edge decoration and the page carry the frame's variant; the formula filter is `invert(1) hue-rotate(180deg)`; accents are mixed with 40 % and tones with 50 % of the inverse text colour.

## Hexagonal realization

### Edit publication (Authoring)

- Driving adapter and entry point: the ribbon of the Lecturer plugin, unchanged.
- Implementation: schema definition, help and ribbon placement. The plugin holds no rule about what a variant looks like and does not know which variants a Template supports.
- Outbound contract: the authoring projection `apps/lecturer-plugin/docs/authoring-contract.json`, extended additively.
- Verification: the plugin's unit tests and its compiled ribbon harness.

### Plan output and Publish generation (Publishing)

- Driving adapter and application entry point: unchanged (`NativeProcessor`).
- Domain rule: `is_dark` in `app/authoring/styling.py`; the fallback of the two inverse colours beside it, as one function `variant_colors(theme, variant)`.
- Application implementation: `PresentationRenderer` as described under "Rendering".
- Outbound ports and contract references: none added. Inbound contract: the new revision file, applied by `app.contracts.extensions.extend_authoring`.
- Driven adapters: `app/template_architecture/catalog.py` and `models.py` (manifest key), `app/renderer/template_shell.py` (context), the Template files.
- Composition location and concrete bindings: `NativeProcessor._payload` passes the declared variants and the resolved Theme tokens to the renderer; both exist there after `declare-theme-tokens`.
- Source dependency direction: `app.renderer` imports `app.authoring.styling` already. No edge is added; `npm run test:architecture` proves it.
- Representative runtime and failure flow: a Slide asks for `inverse`; the selected Template is a local copy without `slide-variants`. The renderer writes `data-slide-variant="standard"`, adds `SLIDE_VARIANT_UNSUPPORTED` with the Slide's source and the Template's ID, and continues. The generation is committed and the notice links to the Slide.
- Verification locations and commands: see "Verification strategy".

## Delivery slices and risks

1. **Foundation.** Protected snapshot; a browser helper that measures the contrast of an element against its background and the lightness of an image's glyphs; try the formula filter with a black and a coloured formula.
2. **Variant and mark.** Contract revision, manifest key, renderer attributes, notice. Result: every Slide element carries its variant and scheme; a Template without variants reports the notice.
3. **Suite Default.** Tokens, roles, frame, code block, formulas, bundled copy and inventory. Result: the scenarios of the second requirement hold.
4. **Ribbon.** Field, help, placement, schema version.
5. **Documentation.**

Risks:
- **Roles computed once.** A role derived at the document level does not follow a base role that changes on a Slide. The shared rule fixes this; the callout and table scenario guards it, because both use derived fills.
- **Standard Slides change in a dark Theme.** Formulas become light there. This is the intended repair of an existing defect and is stated under "Compatibility" in the proposal.
- **Same script as the footer change.** Both changes add lines to the Slide-change handler of `template/layout.js`. They are applied one after the other; the second is rebased on the first.
- **Rollback.** Removing `slide-variants` from Suite Default's manifest turns every inverse Slide into a standard one with a notice. The contract revision stays, as ADR-suite-011 requires.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/neutral-default-theme/spec.md` of this change | Merge two added requirements | `openspec/specs/neutral-default-theme/spec.md` | `openspec validate --all --strict`; after `declare-theme-tokens` is merged; integration only |
| `specs/authoring-ribbons/spec.md` of this change | Merge one added requirement | `openspec/specs/authoring-ribbons/spec.md` | Read with the tab assignment of `refine-content-ribbons`; integration only |
| Implementation map, "Template composition and neutral design" | Append: "A Template lists its Slide variants in `slide-variants`; `PresentationRenderer` writes each Slide's variant and its dark-or-light mark, which `app.authoring.styling.is_dark` decides." | `openspec/specs/suite-foundation/architecture/implementation-map.md` | Symbols exist as named; integration only |
| `contracts/README.md`, list of Authoring-owned revisions | Add "Slide variant" with a link to the revision file | The same file | Apply; `npm run contracts:check` |
| `apps/lecturer-app/MODULAR_TEMPLATES.md`, "Manifest fields" and the shell interface | Add `slide-variants`, `data-slide-variant`, `data-slide-scheme` | The same file | Apply; read the section |
| `template-modules/templates/suite-default/README.md` | Add the variant and the three tokens | The same file | Apply; `scripts/builtin_inventory.py` |
| `user-doc/README.md`, `user-doc/themes.md` | See "User documentation plan" | The same files | Apply; `docs-check.py` |
| `todo.md`, entry A16 | Note the wish this change covers | The same file | Apply |

No model, glossary or ADR file is mapped.

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| `is_dark` and the fallback of the inverse colours | Native unit tests, new `apps/lecturer-app/tests/native/test_slide_variant.py` | Pure rules, including equal colours and short hex forms |
| Scenarios of "Render a Slide in a variant that the Template supports" | The same file: real snapshot decoding, planner and `PresentationRenderer`; the attributes in the HTML, the notice with its source for a Template without variants, generated Slides, and an unchanged Typst source for the Document | Real application path without a browser |
| A graph without the field | The same file: a snapshot without the property yields `standard` on every Slide | An older schema is represented by the snapshot |
| Contract revision; manifest key | `npm run contracts:check`; catalog tests for a valid and an invalid `slide-variants` | Packaged revision against the plugin's projection |
| Colours of an inverse Slide, the frame and the footer; branded tokens; a Theme that sets nothing | Browser test, new `tests/e2e/production-specs/slide-variant.spec.mjs`, with decks from a new fixture script `scripts/slide_variant_fixture.py`: computed colours of Slide, title, paragraph, frame and footer before, on and after the inverse Slide | Real Template and runtime in Chromium |
| Contrast of text, links, list markers, callout and table rows | The same browser test with the contrast helper of slice 1: at least 4.5 to 1 for text, 3 to 1 for markers, with the Theme `default` | Measured on computed colours of the fixture's elements, not on every possible content |
| Formulas on dark and light Slides | The same browser test: draw the formula image as displayed into a canvas and compare the mean lightness of its opaque pixels with the Slide's background; a black and a coloured formula | Automated pixel measurement; no stored image is evidence |
| Code block | The same browser test: equal computed background and colour on a standard and an inverse Slide | Highlighting colours inside the block are covered only as far as `todo.md` A15 leaves them working |
| Photo behind light text | The same browser test: the background layer is present and the title's colour is the inverse text colour | — |
| Existing look and fitting | `suite-default-look.spec.mjs`, `neutral-theme.spec.mjs`, `content-fit.spec.mjs`, `theme-tokens.spec.mjs`, `test_neutral_theme.py` | Must pass without changed expectations |
| Ribbon: control, default state, storing, reset, Title Slide, Block | The plugin's unit tests (`npm test`) and compiled ribbon harness (`npm run test:ribbon`) | Real ribbon code against the harness's graph double |
| Install schema installs the field; a choice is stored and read | The plugin's Logseq end-to-end tests (`npm run test:e2e`) | Real Logseq; a long run that is announced with its duration |
| Bundled copy equals the source | `python3 scripts/builtin_inventory.py`; `test_neutral_theme.py` | Real Template and renderer |
| Source dependencies | `npm run test:architecture` | No new edge |
| Documentation | `./scripts/book.sh build`, `docs-check.py --source-only`, `docs-check.py`; whole-page reading | Links and rendering |

Not covered: a real branded Theme with edge decoration on an inverse Slide. The lecturer tries one such Theme before the change is closed.

## arc42 views

No view changes (`impact.md`, "arc42 impact").

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Author who wants a Slide that stands out; knows the Slide ribbon | `user-doc/README.md`, the passage on the Slide's tabs | Add a short unit: the control, what changes and what does not (images, diagrams, code), the photo example, the advice to give a dark-lined diagram a block background, and how the variant differs from Slide type, Title Slide style, View and Tone | The photo example is the fixture of one browser test |
| Author who gets the notice | The same unit | One sentence: a Template without variants shows the Slide in standard colours | Read against the notice text |
| Maintainer of a Theme | `user-doc/themes.md`, the Theme token section from `declare-theme-tokens` | Add the three tokens with their defaults and one example | The example is the Theme of one browser test |
| Maintainer of a Template or copy | `user-doc/themes.md`, "Customize a template copy" | Add `slide-variants`, the two attributes and what an older copy does | Whole-section reading |
