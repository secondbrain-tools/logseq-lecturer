# Design: place-logos-in-template-slots

## Approach and decisions

The Theme side adds one token type. An image token's value is a file of the Theme; composition resolves it like any token, and the generation captures the file like any Theme resource. Suite Default declares four logo tokens and a size token and places the logos in its shell.

The graph side adds one block type. Capture snapshot reads the Logo blocks under the referenced Design profile with their images. One pure rule selects, for a slot and a Slide, the Logo block or else the Theme's logo. Both renderers ask that rule.

### Theme side

Manifests:

```yaml
# Template suite-default
theme-tokens:
  logo-title:         {type: image,  outputs: [presentation], description: Logo of a Title Slide.}
  logo-title-dark:    {type: image,  outputs: [presentation], description: Logo of a dark Title Slide.}
  logo-corner:        {type: image,  outputs: [presentation], description: Logo of every other Slide.}
  logo-corner-dark:   {type: image,  outputs: [presentation], description: Logo of every other dark Slide.}
  logo-corner-height: {type: length, outputs: [presentation], default: 40px, description: Height of the corner logo.}

# Theme campus
include-paths: [logos/mark.svg, logos/mark-white.svg]
tokens:
  logo-corner: logos/mark.svg
  logo-corner-dark: logos/mark-white.svg
```

- `token_value` in `app/authoring/styling.py` accepts the type `image`: a relative path inside the Theme. A declaration of this type with a default fails with `TEMPLATE_TOKEN_DECLARATION_INVALID`.
- `TemplateCompositionResolver._theme_tokens` keeps, for an image token, the Theme that supplied the value, because the path is relative to that Theme.
- `NativeProcessor._payload` checks the file against the supplying Theme's `include-paths`, as it does for resource roles, and maps it to `themes/<theme id>/<path>` in the generation. The function is `bind_image_tokens`. Failures: `THEME_TOKEN_FILE_UNDECLARED`, `THEME_TOKEN_FILE_MISSING`, `THEME_TOKEN_FILE_UNSUPPORTED`, each with Theme, token and file. A PNG or JPEG file is checked by opening it with the image library the app already depends on; an SVG file is checked by its root element. A file with another ending is not supported.
- A value for an image token in **Theme extensions** fails with `THEME_TOKEN_INVALID` and the field `theme_extensions`, by the existing rule for a wrong type.
- Image tokens are not written as CSS custom properties. They reach a Template through the logos described below. `resources/theme.json` lists them with their captured paths.

### What the renderers and a Template receive

New module `apps/lecturer-app/app/authoring/logos.py`, pure functions:

- `logo_for(slot, scheme, blocks, theme)` returns the captured location of the logo or nothing. `slot` is `title` or `corner`; `scheme` is `light` or `dark`.
  - `blocks`: the Logo blocks of the profile in outline order, each with use, Slides and location. Selection order as the requirement states.
  - `theme`: the resolved image tokens and the Theme's logo resource. For `title`: `logo-title-dark` on a dark Slide, then `logo-title`, then the resource. For `corner`: `logo-corner-dark` on a dark Slide, then `logo-corner`.
- With a Template that declares no logo token, only the slot `title` exists.

`PresentationRenderer`:
- Title Slide: the markup `<img class="pub-theme-logo" …>` before the title stays; its source is `logo_for('title', scheme, …)`.
- Every Slide: `slide.logo` in the shell context holds the corner logo's location or nothing, already decided for the Slide's scheme and decoration.

`DocumentRenderer`: the title block's logo is `logo_for('title', 'light', …)`; the Theme's `document-logo` stays the fallback there.

### Suite Default

| File | Change |
| --- | --- |
| `manifest.yaml` | The five token declarations. |
| `presentation.html` | The block `slide_title` prints `<div class="suite-title-row">` with the title and `<img class="suite-logo" src="…" alt="">` when `slide.logo` is set, and the title alone otherwise. |
| `template/headings_lists.css` | The optional heading marker also applies to a title in the title row. |
| `template/layout.css` | `--logo-corner-height: var(--pub-token-logo-corner-height, 40px)`. |
| `template/native-adapter.css` | The logo is placed at the top right of the content area, level with the title; a Slide that has a logo reserves the logo's width and a gap at the end of its title row. The row is a flex container, so the image's own proportions give its width. A negative bottom margin equal to its height keeps the logo from taking height from the content. |

The logo lies inside the scaled Slide, so it scales with it and needs no script. It is centred on the title's first line.

### Graph side

Field and type:

| Kind | Key | Name / label | Choices | Contract path |
| --- | --- | --- | --- | --- |
| Block type | `logo` | `DesignProfile.Logo`, selector label "Logo" | — | — |
| Field | `logo_use` | Use for | `all` (All), `title` (Title Slide), `corner` (Corner) | `logo.use` |
| Field | `logo_slides` | Slides | `all` (All), `light` (Light), `dark` (Dark) | `logo.slides` |

- The plugin defines the type beside the background block types with `contexts: ['design-profile']` and attaches the two fields. The type selector listed every block type everywhere. It now offers a type whose choice names `contexts` only where the block's direct parent has one of them; Logo is the only such type. A stored type stays visible.
- The revision file `apps/lecturer-app/app/contracts/logo-authoring-extension.json` holds the type and the two fields; `manifest.json` lists it last. `npm run contracts:check` compares it with the plugin's projection.

Capture, in `SnapshotAcquirer._capture_data` after the profile row is read:
1. Read the direct children of the profile with `repository.children_for`.
2. Keep the rows that carry the type Logo; ignore the others without reading further.
3. Add the kept rows to the support rows, and record their order as the profile's logo list in the snapshot.
4. The asset reader acquires their images with the Publication's media, so each becomes an asset and a dependency of the digest. A changed Logo block or image changes the digest, which is what Follow preview and the watcher compare.

Decoding, in `app/logseq/target_snapshot.py`, which already adapts native rows: `logo_blocks(snapshot)` applies the rule of one image and nothing else (`LOGO_SINGLE_IMAGE_REQUIRED` with the block as source, in the manner of `background_media`) and reads the two fields. Content below a Logo block fails in the same way during capture; an empty line there is ignored. `used_blocks` then keeps the blocks that the output shows, so that the Document acquires one image only.

A block of the type Logo inside a Publication's outline is dropped by the planner with the notice `LOGO_OUTSIDE_DESIGN_PROFILE` and the block as source; the check of contexts in `build_publication` lets it pass.

### Established during Apply

- The target builder requests the images of the Logo blocks together with those of the Publication (`required_assets`). The snapshot reads the blocks and records them as support rows.
- The type selector and the ribbon appear for a tagged block under a Design profile without further work. An untagged image block has no ribbon, as outside a Slide everywhere; the author tags it, or uses the Lecturer panel.
- On a Slide without a title the logo lies at the top right of the content area and can cover content there.
- `scripts/contracts-check.mjs` did not apply the added types of a later revision to the fields of an earlier one. It does now.

## Hexagonal realization

### Edit publication (Authoring)

- Driving adapter and entry point: the type selector and ribbon of the Lecturer plugin.
- Implementation: schema definition of the type and fields, help, ribbon placement, the new context.
- Outbound contract: the authoring projection, extended additively by one type and two fields.
- Verification: the plugin's unit tests, its compiled ribbon harness and its Logseq end-to-end tests.

### Capture snapshot (Publishing)

- Driving adapter and application entry point: unchanged (`SnapshotAcquirer` behind Generate, Preview and the watcher).
- Implementation: the four steps above.
- Outbound port: the existing native repository (`children_for`) and asset reader; none added.
- Representative failure flow: the Design profile has 300 child blocks, one of them a Logo. One query returns the children; one row is kept; the node limit and the time budget of the snapshot apply as for the Publication's outline.

### Plan output and Publish generation (Publishing)

- Domain rules: `app/authoring/logos.py` (`logo_for`, `used_blocks`); `token_value` for the type `image`.
- Application implementation: `NativeProcessor._payload` binds image tokens and Logo block assets to their locations in the generation and passes both to the renderers.
- Driven adapters: `PresentationRenderer`, `DocumentRenderer`, `app/renderer/template_shell.py` (context `slide.logo`), the Template files.
- Source dependency direction: `app.renderer` and `app.native_processor` import `app.authoring.logos`; `app.authoring` imports neither. `npm run test:architecture` proves it.
- Representative runtime and failure flow: Generate captures a profile with two Logo blocks. `logo_blocks` finds two images in the second block and raises `LOGO_SINGLE_IMAGE_REQUIRED` with that block's source. No renderer runs; the committed generation stays; the diagnostic leads to the block in Logseq.
- Verification locations and commands: see "Verification strategy".

## Delivery slices and risks

1. **Foundation.** Protected snapshot; establish the three remaining choices that can be read from code.
2. **Image tokens.** Type, binding, failures, fallback from the logo resource in `logo_for`. Result: a Theme sets a logo by token; existing Themes are unchanged.
3. **Suite Default.** Tokens, corner logo, dark logos, size, bundled copy and inventory. Result: the scenarios of the second requirement hold.
4. **Logo block.** Contract revision, capture, decoding, precedence, both outputs, regeneration. Result: the scenarios of the third requirement hold.
5. **Plugin.** Type, context, fields, schema version.
6. **Documentation.**

Slices 2 and 3 are complete without slices 4 and 5. If slice 4 shows that capture needs more than the four steps, the change is split there (`proposal.md`, "Decisions and risks").

Risks:
- **Capture cost and stability.** One more query per capture. The repeat-read protocol of the snapshot covers the new rows, because they are part of the digest.
- **A large profile page.** Only direct children are read, and only Logo rows are kept.
- **Logo and title on a narrow title row.** A wide logo with a long title leaves little room; the long-title scenario guards against overlap, and `logo-corner-height` bounds the logo.
- **Rollback.** Removing the logo tokens from Suite Default's manifest returns today's Title Slide logo; Logo blocks then act on the Title Slide only. The contract revision stays, as ADR-suite-011 requires.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/neutral-default-theme/spec.md` of this change | Merge three added requirements | `openspec/specs/neutral-default-theme/spec.md` | After `declare-theme-tokens` and `add-inverse-slide-variant` are merged; `openspec validate --all --strict`; integration only |
| `specs/authoring-ribbons/spec.md` of this change | Merge one added requirement | `openspec/specs/authoring-ribbons/spec.md` | Integration only |
| Implementation map, bindings of Capture snapshot | Append: "`SnapshotAcquirer` also reads the Logo blocks directly under the referenced Design profile and records them, with their images, as support rows, assets and dependencies." | `openspec/specs/suite-foundation/architecture/implementation-map.md` | Symbols exist as named; integration only |
| Implementation map, "Template composition and neutral design" | Append: "`app.authoring.logos` selects the logo of a slot from the profile's Logo blocks, the image tokens and the Theme's logo resource." | The same file | Integration only |
| `contracts/README.md` | Add "Logo" to the Authoring-owned revisions | The same file | Apply; `npm run contracts:check` |
| `apps/lecturer-app/MODULAR_TEMPLATES.md` | Add the token type `image`, `slide.logo` and the fallback from the logo resource | The same file | Apply; read the section |
| `template-modules/templates/suite-default/README.md` | Add the five tokens | The same file | Apply; `scripts/builtin_inventory.py` |
| `user-doc/defaults.md`, `user-doc/themes.md` | See "User documentation plan" | The same files | Apply; `docs-check.py` |
| `todo.md`, entry A16 | Note the wish this change covers | The same file | Apply |

No model, glossary or ADR file is mapped.

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| `logo_for`: selection order, fallbacks, a Template without logo tokens | Native unit tests, new `apps/lecturer-app/tests/native/test_logos.py` | Pure rule |
| Image tokens: inheritance, undeclared and missing file, unsupported file, text in Theme extensions | The same file with Themes in a temporary catalog and the real composition and `_payload`; the Slides show only the winning file; the replaced file of the Base theme stays in the generation, because a stylesheet of the Base theme may use it | Real catalog and capture of Theme files |
| Existing Theme with `presentation-logo` and `document-logo` | Present tests of the Theme resources, unchanged; one added assertion that no other Slide has a logo | Real renderers |
| Capture of Logo blocks; other children ignored; digest changes with a Logo block and with its image | Native tests against the repository double that the snapshot tests use, and a test of the Demo harness (`demo/tools/tests/build.spec.mjs`) that adds a Logo block to a copy of the Demo graph source, builds it in a real Logseq and generates both outputs | The double proves the rule; the real graph proves the adapter. The real run is announced with its duration. |
| One image per Logo block; Logo block inside a Slide | `test_logos.py` through decoding and planning: the failure with the block as source; the notice and the absent image | Real application path |
| Scenarios of "Show a title logo and a corner logo in Suite Default" | Browser test, new `tests/e2e/production-specs/logos.spec.mjs`, with decks from a new fixture script `scripts/logos_fixture.py`: bounding boxes of logo, title and content area; the source of the image on a standard and an inverse Slide; no logo with hidden decoration; no overlap for a title of 120 characters; the height for two token values | Real Template and runtime in Chromium. The fixture logos are small SVG files written by the fixture script. |
| Scenarios of "Take a logo from the Design profile" in the Presentation | The same browser test with a snapshot that carries Logo blocks | The snapshot is built by the fixture, not read from Logseq |
| The logo in the PDF's title block | Native test: the Typst source names the block's captured image, and the document compiles | Real compiler; the placement on the page is not measured |
| Content height unchanged by a logo | `logos.spec.mjs`: the content area with and without a logo, for three sizes | Real Template; the fitting itself is unchanged |
| Plugin: type suggested under a Design profile only; the two controls; storing and reset | The plugin's unit tests (`npm test`), ribbon harness (`npm run test:ribbon`) and Logseq end-to-end tests (`npm run test:e2e`) | The end-to-end run uses a real Logseq and is announced with its duration |
| Contract revision | `npm run contracts:check` | Packaged revision against the plugin's projection |
| Bundled copy equals the source | `python3 scripts/builtin_inventory.py`; `test_neutral_theme.py` | Real Template and renderer |
| Source dependencies | `npm run test:architecture` | `app.authoring` stays free of renderer and repository |
| Documentation | `./scripts/book.sh build`, `docs-check.py --source-only`, `docs-check.py`; whole-page reading | Links and rendering |

Not covered: a real logo of an institution. The lecturer tries the university's marks, in a Theme and in a Design profile, before the change is closed.

## arc42 views

No view changes (`impact.md`, "arc42 impact").

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Author who wants a logo; has a Design profile | `user-doc/defaults.md`, the profile setup example | Add a unit with the steps: paste the image under the profile, choose the type Logo, optionally "Use for" and "Slides"; a second block for dark Slides; where the logo appears; the three conditions when it does not appear | The steps are followed once in a real graph during the end-to-end run |
| Author without a Design profile | The same unit | One sentence: a logo from the graph needs a Design profile; link to its setup | Link check |
| Maintainer of a Theme | `user-doc/themes.md`, "Select an independent theme" | Extend the example by two logo files and their tokens; state that `presentation-logo` keeps working and that a profile's Logo block replaces the Theme's logo | The example is the Theme of one native test |
| Maintainer of a Template or copy | `user-doc/themes.md`, "Customize a template copy" | Add the declaration of image tokens, `slide.logo` and the size token | Whole-section reading |
