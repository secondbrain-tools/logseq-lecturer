# Proposal: typeset-content-with-the-text

## Why and outcome

Building the Demo graph found five places where generated content does not follow the size or the flow of the text around it (`todo.md`, entries A6, A8, A9, A14 and A15, observed on 2026-12-12 and 2026-12-13):

- **A6, formulas.** On a Slide an inline formula is about a fifth of the height of its letters, and it has a white background. The formula is a picture of a Typst page at 11 pt, inserted at its natural size. While planning this change a second defect was found: the page is as high as the formula above its baseline, and m-jaxon moves the formula down by its descent, so the part below the baseline (the stem of μ, a subscript) is cut off. The PDF inserts the same picture at a fixed size.
- **A8, generated lists.** **Font size** and **Font scale** of a placed Contents block have no effect on the Slide. The same holds for a placed Bibliography: the Presentation renders both lists without the block's text style.
- **A9, titles at the foot of a page.** The PDF leaves the title of a Group as the last line of a page and starts its first child on the next.
- **A14, numbered code.** In the PDF the lines of a code block with line numbers touch, because each group is a grid without a row gap.
- **A15, code colours.** Code on a Slide is shown in one colour, and its highlight steps do not appear. The Presentation runtime loads the syntax highlighter after the first Slide and then calls `window.hljs`. The highlighter file defines only the Reveal plugin `RevealHighlight`, so nothing is coloured, while every block is marked as done. Added to this change on 2026-12-14, because it concerns how code is set on a Slide.

Outcome: a formula is set at the size of its text in both outputs, whole and without a background; a generated list takes the text size of its block; a block's text stays with its first child; numbered code keeps its line distance; code on a Slide has the colours of its language and its highlight steps.

## Scope and acceptance

In scope: the formula picture and its placement in both renderers; the Presentation's rendering of Contents and Bibliography blocks with a text size; the PDF's own text of a block with children; numbered code in the PDF; syntax colours and highlight steps of code in the Presentation runtime. Acceptance examples are the scenarios in `specs/content-typesetting/spec.md`.

Not in scope:
- **Font size** and **Font scale** in the PDF. The contract declares both fields inapplicable to the Document (`integration-matrix.json`, status `target-inapplicable`); this change does not add them.
- Display formulas larger than the text (as some LaTeX classes do). A display formula uses the same rule and stays centered.
- The Demo graph's text about formulas; it describes no size.

## Owning contexts and architecture

Publishing owns all four: `app/media/math.py` (formula picture), `app/native_processor.py` (media entry), `app/renderer/block_renderer.py` and `resources/native.css` (Presentation), `app/renderer/typst_renderer.py` and `resources/native.typ` (Document), `app/renderer/resources/runtime/native-runtime.js` (Presentation runtime). No port, contract file or stored value changes. The Suite Default receipt hashes these modules and is sealed again.

## Capabilities

### New Capabilities

- `content-typesetting`: how formulas, code, block text and generated lists are set relative to the text.

### Modified Capabilities

None. `presentation-contents` places and composes the list but says nothing about its text size; the new requirement on generated lists lives with the other text-size rules.

## Decisions and risks

- **One em of the formula is one em of the text.** MathJax describes a formula in thousandths of an em with its baseline at 0 (the `viewBox` of its SVG). Both renderers size the picture from these numbers. This is how MathJax sets formulas in a browser. Formulas in the PDF become larger than before (the inline example from 6.8 pt to about 8.8 pt at 10 pt text).
- **The picture is MathJax's own SVG.** The Typst page around it is dropped. The page added nothing but the cut-off and the background; Typst still runs MathJax, so no Node process is needed.
- **A block's own text is sticky in the PDF.** Typst's `block(sticky: true)` keeps a block on the page of the next one; it is used for the own text of a block with children only.
- **The highlighter stays off the critical path.** It still loads after the first Slide is shown; when it has loaded, the runtime starts the Reveal plugin itself and lets Reveal count the fragments of the highlight steps.
- **Risk:** a very long block text with children could move to the next page as a whole. Typst allows a sticky block to break when it does not fit on a page, so no content is lost.
- **Unresolved:** none. ADR assessment: no ADR required (see `architectural-decisions.md`).
