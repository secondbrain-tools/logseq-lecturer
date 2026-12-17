# Impact: typeset-content-with-the-text

## Reviewed baseline

- Branch `fix-demo-graph-findings-2`, from `fix-demo-graph-findings` (`83ecac6`).
- No baseline capability describes the size of formulas, the line distance of code or page breaks after a block's text. `presentation-contents` ("Place and compose presentation contents") places a Contents list; `slide-content-fitting` scales a Slide's content as a whole.
- Code:
  - `apps/lecturer-app/app/media/math.py`: `render_math` compiles a Typst page with `m-jaxon.render` and returns its SVG. Measured on 2026-12-13: for `\mu = 3.5\,n` the page is 30.7 × 6.8 pt with a white fill; the formula inside is moved down by 2.7 pt, so its descent lies outside the page. The embedded MathJax SVG has `viewBox="0 -666 3981.6 882"` and `vertical-align: -0.489ex`.
  - `apps/lecturer-app/app/native_processor.py` (`_media`): stores `{'url','path'}` per formula.
  - `apps/lecturer-app/app/renderer/block_renderer.py`: `<img class="pub-math">` without size; `resources/native.css` gives `.pub-math` no height.
  - `apps/lecturer-app/app/renderer/typst_renderer.py`: `#box(baseline:20%)[#image(…)]` at the natural size of the picture.
  - `block_renderer.render_node` returns the generated list of a Contents or Bibliography block without `appearance`, so no `font-size` style is written.
  - `typst_renderer.node`: the own text of a block is followed by its children inside one breakable block; nothing keeps them together.
  - `resources/native.typ`, `pub-code`, branch `numbers`: `grid(columns:(auto,1fr),column-gutter:6pt,..cells)` without `row-gutter`.
- `apps/lecturer-app/app/renderer/resources/runtime/native-runtime.js` (`loadHighlighter`): after `highlight.js` has loaded it calls `window.hljs.highlightElement`, guarded by `window.hljs&&`. The file defines `window.RevealHighlight` only (checked on 2026-12-14), so no block is coloured. The Reveal deck is created with the plugin only when `RevealHighlight` exists at that moment, which it never does, so `data-line-numbers` steps are not split either.
- Contract: `integration-matrix.json` declares `font_scale` and `font_size` effective for the Presentation and inapplicable to the Document; its `consumerHashes` are informative (`test_capabilities.py` keeps an outdated hash at `full`).

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `content-typesetting` | New owner | New capability | Five requirements. |
| `presentation-contents` | Consumer: the placed list | Unchanged | Placement and composition stay as specified. |
| `slide-content-fitting` | Consumer: a Slide is scaled after its content is set | Unchanged | Larger formulas take more room, which the fitting already handles. |
| `document-heading-numbering` | Unrelated | Unchanged | — |

## Boundary assessment

- **Media entry of a formula.** Gains `em`: height, width and depth in em. Both renderers read it; a missing entry still raises `MATH_MATERIALIZATION_REQUIRED`.
- **Formula picture.** A different file (MathJax's SVG); the media identity of a formula is unchanged, the stored file name follows its content as before.
- **Presentation DOM.** The generated list of a Contents or Bibliography block is wrapped in one element `pub-generated-host` that carries its text size, as every other block carries it on its own element. No style or script of the runtime or the built-in templates selects the list as a direct child of its cell (checked with `grep` on 2026-12-13).
- **Typst source.** A block's own text before its children is wrapped in `#block(sticky:true)`; numbered code gets a row gap.
- **Presentation runtime.** Code on a Slide gains the elements of the highlighter and, for highlight steps, one fragment per further step, as the Reveal plugin creates them. The staged runtime files and their hashes (`libraries.json`) are unchanged; `native-runtime.js` is not hashed.
- **Template receipts.** The changed renderer files are inputs of the sealed Suite Default receipt; a new receipt is sealed.

No cross-context contract, port of another context or shared kernel changes.

## Model, architecture, and documentation effects

- Domain model, glossary and process definitions: not affected; see `domain-model-changes.md`.
- `openspec/specs/content-typesetting/spec.md`: new capability during integration; the catalog gets its entry then.

## Slide reference impact

- `apps/lecturer-app/app/native_processor.py` no-impact — The height of a formula is passed to the renderers; the planned Slides and each Slide reference are unchanged.

## arc42 impact

No view changes.

## User documentation impact

The user guide does not describe formula sizes, numbered code in the PDF or page breaks after titles. It says that **Font scale** applies to a block; that now also holds for a Contents or Bibliography block, so no sentence is wrong. `todo.md` A6, A8, A9, A14 and A15 are updated.
