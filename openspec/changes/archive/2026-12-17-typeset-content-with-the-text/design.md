# Design: typeset-content-with-the-text

## Approach and decisions

- **Formula picture (A6).** `render_math` still compiles a Typst page with `m-jaxon.render`, so MathJax runs without Node. `mathjax_svg` then takes MathJax's own SVG out of the page (the base64 `image` inside it) and drops the page with its white fill and its cut-off. The SVG's `viewBox` is in thousandths of an em with the baseline at y = 0; from it the result gets `em = {width, height, depth}`. The SVG's `vertical-align` in `ex` is removed and its size is written in `em`, so that no viewer resolves `ex` with its own font.
- **Placement (A6).** The media entry of a formula carries `em`. The Presentation writes `height:<height>em` and, inline, `vertical-align:-<depth>em` on the `img`. The Document writes `#box(baseline:<depth>em)[#image(…, height:<height>em)]`, and `height:<height>em` for a display formula. Both follow the text size where the formula stands. An entry without `em` keeps the previous placement.
- **Numbered code (A14).** The grid of a numbered group gets `row-gutter: par.leading`, the leading that `raw` uses between lines without numbers.
- **Own text with its first child (A9).** `DocumentRenderer.node` wraps the own text of a block that has children in `#block(sticky:true,width:100%)[…]`, unless a child carries a page setting. Chapters and Slides already print their title as a heading, which Typst keeps with the next line.
- **Code colours (A15).** When `resources/runtime/highlight.js` has loaded, `loadHighlighter` creates the plugin with `RevealHighlight()`, calls its `init(deck)`, which colours every `pre code` and copies a block once per further highlight step as a fragment, then `deck.sync()` so that Reveal counts these fragments, and numbers the copies (`numberCode`, the step that `deck.initialize` already ran). Then the document element gets the class `pub-code-highlighted`. A failure is written to the console; the code stays readable without colours.
- **Generated lists (A8).** `BlockRenderer.text_size` returns the `font-size` declaration of **Font size** and **Font scale**; `appearance` uses it as before. `render_node` wraps the list of a Contents or Bibliography block in `<div class="pub-node pub-generated-host" style="font-size:…">`. Every such block has a resolved Font scale (default 1), so the wrapper is always present.

## Hexagonal realization

### Formula media (Publishing)

- Entry point: `NativeProcessor._media` for `generate`, `check` and Preview.
- Adapter: `app/media/math.py` (Typst with m-jaxon), unchanged in its inputs; the result gains `em`.
- Consumers: `BlockRenderer.part` and `DocumentRenderer.part`, kind `math`.

### Document typesetting and Presentation rendering (Publishing)

- `app/renderer/typst_renderer.py` (`node`, `part`), `app/renderer/resources/native.typ` (`pub-code`), `app/renderer/block_renderer.py` (`text_size`, `render_node`, `part`).
- `app/renderer/resources/runtime/native-runtime.js` (`loadHighlighter`, `numberCode`), part of the staged Presentation runtime; `highlight.js` and its hash stay unchanged.
- No port changes; no dependency between the renderers is added.

## Delivery slices and risks

1. Tests first: `tests/native/test_typesetting.py`, `scripts/proof_typesetting.py` with `tests/e2e/production-specs/typesetting.spec.mjs`.
2. Formula picture and placement; numbered code; sticky own text; generated lists.
3. Receipt, `todo.md`, Demo graph run.

Risks: formulas in existing PDFs grow by about 30 % (the inline example from 6.8 pt to 8.8 pt at 10 pt text); a Slide with many formulas may be scaled down by its content fitting.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/content-typesetting/spec.md` | Create the capability | `openspec/specs/content-typesetting/spec.md`; catalog entry | `openspec validate --all --strict` after merge |

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Formula picture is whole, without background, with its em extent | `test_typesetting.py`: `render_math` for `\mu = 3.5\,n` and `x_{i}^{2}` | Real Typst and m-jaxon |
| Presentation formula size, baseline and Font scale | `typesetting.spec.mjs`, "an inline formula …", on the fixture of `proof_typesetting.py` (real planner, renderer and Suite Default template, Chromium) | Fixture deck, not the Demo graph |
| PDF formula size | `test_typesetting.py`: PDF rasterized with `pdftoppm`, dark pixels between two words | Real Typst; measured at 288 dpi |
| Numbered code line distance | `test_typesetting.py`: word positions with `pdftotext -bbox` | — |
| Own text with first child | `test_typesetting.py`: 30 Groups after fillers of growing length; title and child on one page | Child is unbreakable code, the worst case |
| Generated list text size | `test_typesetting.py` (markup) and `typesetting.spec.mjs` (computed size of the entries) | Contents only; Bibliography uses the same branch |
| Code colours and highlight steps on a Slide | `production-specs/media.spec.mjs` on the fixture of `scripts/migration/proof_media.py`: 6 coloured code elements, number tokens in Python, three independent steps, 6 distinct code ids | Fixture deck; the fixture now sets **Size** Fixed, which its frame of 35 % × 120 px needs since media sizing |
| Demo graph | `npm run demo:generate` | Needs the isolated Logseq |

## arc42 views

No view changes.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Author | `user-doc/` | None: the guide describes no formula size, code line distance or page break after titles | — |
| Maintainer | `todo.md` A6, A8, A9, A14, A15 | Add **Implemented** lines and table rows | — |
