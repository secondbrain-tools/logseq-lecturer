# Design: refresh-suite-default-slides

## Review findings

Measured on 2026-12-13 in Chromium, in the generated tour of the Demo graph (revision `94c9b8a`, slide canvas 1600 × 900, Reveal margin 0.05, window 1280 × 720 unless stated). Lengths are canvas pixels.

| Finding | Measured | Cause |
| --- | --- | --- |
| White border around the Slide | Frame `rgb(255,255,255)`, Slide `#fdfcf9` | The runtime's `reveal.css` is linked after the template's stylesheets and sets `.reveal-viewport{background-color:#fff}`; the template's rules for `body` and `.reveal-viewport` have the same or a lower specificity and lose. |
| Footer of one size | Footer and slide number 20.8 px in the window at a slide scale of 0.76; they would be 20.8 px at any scale | Both elements are children of `.reveal`, outside `.slides`, and are sized in `rem`. |
| Footer not aligned | Footer begins 64 px from the window's edge, the content 44 px | `--pad-left: 4rem` for the footer, `--pad: 1rem` for the Slide. |
| Distances too small | Slide padding 16 px; Card padding 16 px; paragraphs 6.4 px apart; body to children 12 px; gap of a layout 16 px without a Theme spacing, 5.3 px with the Demo profile's `8pt` and the gap Small | `rem` (16 px) beside a text size of 42 px; in `native-adapter.css`, `layout.css`, and in the renderer's `native.css` and `layouts.py` (fallback `1rem`). |
| Weak order of sizes | Title 48 px, chapter heading 32 px, body 42 px, figure caption 42 px, tone label 33.6 px | `native-adapter.css`, `headings_lists.css`. |
| Capitals | Slide titles, chapter headings and all title metadata in capitals | `--r-heading-text-transform: uppercase` of `reveal-theme/white.css`. |
| Card title | Same weight and size as the Card's children | No rule. |
| Surfaces | Card: radius from the Theme (10 px in the Demo profile, else 14 px), 1 px border. Callout: radius 0, 1 px outline in the tone colour | `native-adapter.css`. |
| Tone labels | Text glyphs `i`, `!`, `✓`, `★`; Warning and Danger both `!` | The renderer writes `<span class="pub-status"><span aria-hidden="true">i</span> Information</span>`; the template does not style the glyph. Icons for every tone are in `template/tabler-icons/`. |
| Chapter-start slide | Chapter title 32 px, list heading 48 px, twelve entries at 42 px in the accent colour | The template has no rule for `.pub-presentation-contents`; headings fall under the rules for `h1` and `h2`. |
| Title Slide, Banner | Title 48 px; subtitle, date and author 42 px; all bold and in capitals | `native-adapter.css`. |

Not caused by the template and not addressed here: the code block of the tour has no syntax colours in the generated Presentation (the block carries `data-pub-highlighted` but no token elements); `todo.md` entries A6 and A12.

## Approach and decisions

One approach: the template gets a small set of lengths and sizes that are relative to the Slide's text, and every rule of the template that concerns the reviewed elements uses them. Nothing outside the two artifact folders changes.

- **Stay inside the template.** The renderer's `native.css` serves every Template. The template therefore overrides the three renderer rules that use `rem` (`.pub-node .pub-body p`, `.pub-node>.pub-body:not(:empty)+.pub-children:not(:empty)`, and the fallback of `--pub-gap`) in `native-adapter.css` instead of changing them.
- **A default for the Theme spacing.** `theme.css` sets `:root { --pub-spacing: .6em; }`. The renderer writes a Design profile's or Theme's value into a `<style>` element after the template's stylesheets, so an authored length still wins. A custom property that holds an `em` length is resolved where it is used, so the gap of a layout follows the text size of that layout.
- **Frame.** `native-adapter.css` paints `html body.reveal-viewport` in `var(--suite-background)`; the selector outranks the runtime's `.reveal-viewport`. An authored Slide colour is drawn by Reveal's background layer above the body, as today.
- **Footer.** `layout.js` writes three custom properties on `.pub-reveal` when the deck is ready and on every `resize` event of the Reveal instance (`window.LecturerDeck`): the scale of the slide canvas and its left and bottom offset in the window, read from `getScale()` and from the bounding box of the `.slides` element. The footer and the slide number use them for text size and position. The elements stay where they are in the frame, so the rule of the baseline that decoration lies outside the scaled canvas holds.
- **Tone icons.** A rule per tone class draws the icon as a mask in the tone colour on the glyph element and hides the glyph's text. The mapping is the one that `semantic-blocks.css` already declares (`--sb-icon-*`): Information `info-circle`, Success `circle-check`, Warning `alert-triangle`, Danger `shield-exclamation`, Important `exclamation-circle`. The element keeps `aria-hidden`, and the label's text stays.
- **Chapter-start slide.** Rules for `.pub-generated-slide .pub-presentation-contents`: a grid with the Chapter's title on the left and the lists on the right when the lists are stacked; the title above and the lists side by side below when the layout is `side-by-side`. Entries use the muted colour; the entry with `aria-current="location"` uses the accent and weight 700. No markup changes, so the Chapter's number is not shown (proposal, "Not in scope").
- **Title Slide.** Banner keeps its place at the lower left and its accent fill; only sizes, weights, capitalization and padding change. Plain gets a short accent rule above the title; the rule applies to every Title Slide that is not Banner, so that a deck rendered without a Title Slide style attribute shows it as well. A full-height panel was shown in the review's prototype and is not adopted: it would change what "Banner" means for Themes that put a photo behind it.
- **Title colour.** The Slide title takes the text colour, and the chapter heading above it keeps the accent. The baseline's scenario "Change a palette once" stays true: the headings that bear the accent (chapter heading, content headings, links, tone-neutral marks, the Plain Title Slide's rule) use the resolved accent. The browser test `neutral-theme.spec.mjs` checked the palette on the title's text; it checks it on the Plain Title Slide's rule now.
- **Accent of the Theme `default`** is `#1b5f7a` (proposal, "Decisions and risks").

### Values

Canvas pixels at 1600 × 900; `em` refers to the Slide's body text.

The paddings, the default spacing and the distances below a title and above children are the largest values with which every Slide of the Demo graph's tour still shows at full size; larger values made content fitting reduce three tour Slides with two columns of Callouts to 85–89 %.

| Element | Today | Proposed |
| --- | --- | --- |
| Body text (`--r-main-font-size`) | 42 px | 36 px |
| Slide padding (top, sides, bottom) | 16, 16, 41.6 px | 40, 56, 72 px, as `--pad-top`, `--pad`, `--pad-bottom` |
| Chapter heading | 32 px, 600, capitals | 0.58em, 600, capitals, letter-spacing 0.09em, accent |
| Slide title | 48 px, 600, capitals, accent, 32 px below | 1.6em (`--suite-title-size`), 600, as written, text colour, 0.4 of its own size below |
| Paragraphs of one block | 0.4rem apart | 0.3em |
| Body to children | 0.75rem | 0.25em |
| Default Theme spacing (`--pub-spacing`) | none; fallback `1rem` | 0.6em |
| Default radius | Card 14 px, Callout 0 | 0.4em for both, from `--pub-radius` |
| Card | padding 1rem; fill text 4 %; border text 18 % | padding 0.5em 0.7em; fill accent 6 % in the background; border accent 18 %; a soft shadow |
| Callout | padding 1rem; 1 px outline; fill tone 8 % | padding 0.35em 0.65em 0.4em 0.8em; no outline; a bar of 0.2em in the tone colour at the left; fill tone 9 % |
| Title of a Card, Callout or Group with children | 400 | 600 |
| Tone label | 0.8em, glyph | 0.56em, capitals, letter-spacing 0.09em, icon of 1.5em |
| Statement | rule above, 600 | bar of 0.22em at the left, padding 0.15em 0 0.15em 0.7em, 1.45em, 600 |
| Hero | 1.35em | 1.7em, 600 |
| Figure caption | 1em, text colour | 0.62em, muted |
| Footer and slide number | 1.3rem in the window | 18 px (`--footer-font-size`) times the canvas scale, at the content's left and right edge, centred in the bottom inset |
| Chapter-start slide | title 32 px; entries 1em, accent | title 2.65em, as written; entries 0.9em, muted; current entry accent, 700 |
| Title Slide | title 48 px; subtitle, date and author 42 px; all 600, capitals | title 2.3em, 600; subtitle 1.05em, 400; date and author 0.65em, 400; as written |
| Surface colour (`--suite-surface`) | text 4 % in the background | accent 6 % in the background |
| Accent of the Theme `default` | `#365f78` | `#1b5f7a` |

The caption of a table (`.pub-table-block > figcaption`) and every Table view keep their present rules.

## Hexagonal realization

### Publish generation with Suite Default (Publishing)

The record "Template composition and neutral design" of the maintained implementation map applies unchanged. The delta is inside two catalog artifacts:

- Driving adapter and application entry point: unchanged (`NativeProcessor`, `PresentationRenderer.render`).
- Domain rules and application implementation: none changes.
- Outbound ports and contract references: none changes. The template consumes the renderer's markup and the custom properties `--pub-*` that `PresentationRenderer` writes; both are unchanged.
- Driven adapters and external mappings: `template-modules/templates/suite-default/template/theme.css` (colour roles, default spacing and radius, text sizes), `native-adapter.css` (frame, Slide padding, titles, surfaces, tone labels, captions, footer, Title Slide), `layout.css` (the properties `--pad`, `--pad-top`, `--pad-bottom`), `headings_lists.css` (chapter-start slide), `layout.js` (canvas scale and offsets for the footer), `README.md`; `template-modules/themes/default/manifest.yaml` (accent).
- Composition location and concrete bindings: unchanged. `apps/lecturer-app/scripts/migration/vendor_artifacts.py` derives `app/builtin_artifacts/` from `apps/lecturer-app/builtin-public-inventory.json`, whose digests are updated for the changed files; `scripts/builtin_inventory.py` checks both.
- Source dependency direction: no source dependency is added. `layout.js` uses the Reveal instance that the runtime publishes on `window`, as it does today for `getRevealElement` and `getSlides`.
- Representative runtime flow: the browser loads the generated `index.html`; the template's stylesheets apply; on `lecturer-ready` and on `resize`, `layout.js` updates the three properties of the footer. A failing property update leaves the footer at its fallback size and position (the properties have defaults for a scale of 1).
- Verification locations and commands: see "Verification strategy".

## Delivery slices and risks

1. **Frame and footer.** Two defects with one observable result each; no design value is involved.
2. **Distances and text sizes of a standard Slide.** Padding, default spacing, paragraphs, title, chapter heading, captions, block titles.
3. **Surfaces and tone labels.** Card, Callout, Statement, Hero, icons; surface colour; accent of the Theme (after the user's decision).
4. **Chapter-start slide and Title Slide.**
5. **Bundled catalog, receipt, documentation, Demo graph.**

Each slice leaves a complete Presentation. Rollback is the reversal of the slice's commits; no stored data is involved.

Risks and their checks:
- *Slides that no longer fit.* `npm run demo:check` requires every Slide of the three demonstration Publications at full size, except the one that demonstrates fitting, which must stay between 60 % and 100 %.
- *Authored spacing changes by accident.* The scenario "Keep an authored spacing" is a test.
- *A long roadmap.* A chapter-start slide with more entries than fit scrolls today (`native.css`); the test of the scenario "Open a Chapter with both lists" and a fixture with thirty Chapters show that it still does and that the title stays visible.
- *Local Themes.* `--pad`, `--footer-font-size` and every `--suite-*` property keep their names. `--pad-left` and `--footer-dist` lose their effect, because the footer follows the content's edges. The README and the user guide say so.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/neutral-default-theme/spec.md` of this change | Merge seven added requirements | `openspec/specs/neutral-default-theme/spec.md` | `openspec validate --all --strict` after the merge; integration only |
| Implementation map, "Template composition and neutral design", sentence on the tests that exercise the bindings | None: the sentence names no test file and covers "real generated-browser checks" in general (checked during Apply) | `openspec/specs/suite-foundation/architecture/implementation-map.md` | None |
| `template-modules/templates/suite-default/README.md`, "Customization entry points" | Add the properties for inset, text size and title size; name the two properties without effect | The same file | Apply; `scripts/builtin_inventory.py` |
| `user-doc/themes.md` | See "User documentation plan" | The same file | Apply; `docs-check.py` |

No model, glossary, ADR or configuration contract is mapped (see `domain-model-changes.md` and `architectural-decisions.md`).

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Every scenario of the seven added requirements | Browser test in `apps/lecturer-app/tests/e2e/production-specs/` against a deck that a fixture script renders from `template-modules` with the real `PresentationRenderer` (as `scripts/presentation_template_fixture.py` does), read through computed styles, bounding boxes and the accessibility name | Real template, renderer and runtime in Chromium; no Logseq. Sizes are compared as ratios and positions with a tolerance of one pixel. Each test is written first and seen to fail against the present template. |
| Existing behaviour of the template | The present tests of `presentation-templates.spec.mjs`, `content-fit.spec.mjs`, `test_neutral_theme.py`, `test_presentation_templates.py` | A test that fixes a value this change replaces is changed with a reason in `verification.md`. |
| Bundled copy equals the source | `python3 scripts/builtin_inventory.py`; `test_neutral_theme.py` (receipt against the changed files) after `proof_templates.py --template suite-default` and `vendor_qualifications.py` | Real template, renderer and compiler |
| Slides still fit | `npm run demo:check` | 123 Slides of the tour and the Slides of the two other Publications; needs the isolated Logseq (about twelve minutes for a new profile) |
| Source dependencies | `npm run test:architecture` | No new edge is expected; the run proves it. |
| Whole-deck look | Generate the Demo graph and read every Slide of the tour once; record the reading and its findings in `verification.md` | Inspection, not a test. A finding becomes a test where a ratio or a position can express it. |
| Documentation | `./scripts/book.sh build`, `docs-check.py --source-only`, `docs-check.py` | Links and rendering; the Themes page is also read as a whole. |

## Demo graph

The Demo graph is the largest consumer in the repository and shows the result.

- `demo/graph/profile.yaml`, profile "Demo": remove `theme_font: DejaVu Sans` and `theme_spacing: 8pt`. The Slides then use the template's font and its relative spacing. The PDF of the tour does not change, because DejaVu Sans and 8 pt are the document renderer's defaults.
- The same file, profile "Demo handout": add both values there, so that the Demo graph still uses every field of the authoring contract (`npm test`). The cheat sheet's PDF does not change for the same reason.
- `demo/graph/tour/00-title.yaml`: raise `background_media_opacity` from 0.3 to 0.85. At 0.3 the backdrop looks washed out beside the banner (review of 2026-12-13); the value is checked again when the whole deck is read.
- Retake the three screenshots of the Presentation (`--surface presentation`) and `plugin-ribbon-profile-theme.png`, and update `assets/screenshots/manifest.json` with the tool.
- `user-doc/demo.md` and `demo/README.md`: correct statements about the profile, if any remain after the other changes in the checkout.
- `todo.md`: add an entry for code without syntax colours, and one entry that lists the settings named under "Not in scope" of the proposal.

`demo/README.md`, `user-doc/demo.md`, `todo.md` and the Demo tools are being edited by two other changes in the same checkout. Apply reads their current state first and edits only the lines named here.

## arc42 views

No view is affected (impact, "arc42 impact").

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Author choosing a starting design | `user-doc/themes.md`, "Choose a starting design" | Replace "a restrained blue-gray accent" by the description of the look after this change, in one or two sentences | Read the section against a generated Presentation |
| Author setting colours, spacing and radius | The same page, "Change colors through a Design profile" | Add: without a **Theme spacing** the distances of a Slide follow its text size; a length that you set is used as it is, on Slides and in the PDF | The scenario "Keep an authored spacing" |
| Author styling Title Slides | The same page, "Style Title Slides and presentation edges" | State what Plain and Banner show after this change; keep the paragraph on footer and edges | Whole-section reading; the paragraph on the local Theme stays unverified here and is left as it is |
| Maintainer of a template copy | The same page, "Customize a template copy"; the template's README | Add the properties `--pad`, `--pad-top`, `--pad-bottom`, `--r-main-font-size` and the title size to the table of entry points; note that a copy made before this change keeps its old look | `docs-check.py`; the README is part of the bundled artifact |

The page is reviewed as a whole after the edits; it has nine sections and is not split by this change.
