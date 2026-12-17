# Proposal: Add slide media autoscale

## Why and outcome

When a Slide's content is taller than its content area, the Reveal runtime in `apps/publisher/app/renderer/resources/runtime/native-runtime.js` (`fitContent`) shrinks the whole content area with one uniform transform. Authored media therefore cannot become visibly larger on a full Slide. A larger authored height increases the overflow, and the runtime shrinks text and media together. On an overfull Slide with an image of preferred height H and other content of height R in a content area A, the image appears at only A·H/(R+H). Doubling H enlarges it far less than twice, and the text shrinks further. The scaled content was also anchored at the top center, so it appeared indented relative to the Slide title.

**Correction during Apply (2026-12-04).** The planning measurement of Slide 6 of the *Command Line Agents* Publication was misread. The "1075 px needed" was the scaled logical canvas, not the content. The actual cause of its 0.665–0.70 scale was a measurement defect. The runtime measured every outline cell, including auto-height cells. The H3 cell reports about 3 px of margin overhang that scaling cannot remove, so every one of the 8 passes shrank by the same ratio: (69/66)^8 ≈ 1.43. With the corrected measurement, the unchanged Slide 6 renders at 0.976 with Off. Media autoscale remains useful for genuinely overfull Slides; the same deck has Slides at 0.61 and 0.56. See [evidence](evidence/).

Authors of presentations benefit. With an opt-in **media autoscale** choice, media gives up or takes height before the runtime shrinks the text. Uniform scaling remains the last resort and keeps the content aligned with the Slide title. Preview tells the author when the current Slide is still noticeably reduced. The proposed terms are *Media autoscale* (an authored value) and *Fit slide content* (the Publishing process that applies it). [domain-model-changes.md](domain-model-changes.md) defines both. They are proposals, not established terms.

## Scope and acceptance

- An author can set a presentation-only media autoscale choice on media content: Off, Shrink first or Fill space. Off preserves today's result except for the left-aligned scaling origin.
- With Shrink first, an overfull Slide renders its text at full size when the image can shrink, at most to its minimum height, and the content then fits. If the content still overflows, the image stops at its minimum and the remaining overflow is resolved by uniform scaling. The uniform scale is larger than it is with Off.
- A Slide whose content fits is not scaled because of margin or ink overhang in an auto-height cell.
- With Fill space, an image on a Slide with spare height grows to use that space and keeps its aspect ratio through the existing media fit.
- An authored media minimum height bounds the shrink. When it is unset, the minimum is 25 % of the bounded content box.
- Scaled content stays aligned with the Slide title's left edge.
- Preview shows a status message when the current Slide's content is uniformly reduced below 95 %. Audience and presenter outputs show no message.
- Document (Typst PDF) output, Slides without the choice, Slides with **Expand content height**, and output without the browser runtime keep their existing rendering.

Non-goals: changing the default for existing Publications, automatic font-size reduction other than the existing uniform scale, reflowing content across Slides, and generation-time layout measurement. A later change can propose a different default after authors have used the choice.

## Owning contexts and architecture

Authoring owns the native fields, their schema installation and the editing surface. Publishing owns the decoded settings, HTML rendering and the browser runtime that measures and fits the content. The two contexts communicate only through the versioned authoring projection: a new additive authoring extension registered in the packaged contract manifest. The adopted boundaries in the [suite foundation implementation map](../../specs/suite-foundation/architecture/implementation-map.md) apply. Fitting is a property of the rendered browser layout. The runtime adapter therefore owns it, and the Python planner does not.

## Capabilities

### New Capabilities

- `slide-content-fitting`: how a presentation Slide fits authored content into its content area. It covers the media autoscale choices, minimum height, the order of media adjustment and uniform scaling, the scaling origin, and the Preview notice.

### Modified Capabilities

None. `slide-context-formatting` already shows media fields for detected media content through their content kinds. The new fields use that mechanism without changing its obligations. Follow preview behavior in `suite-foundation` is unchanged. The notice is an added Preview status that the new capability owns.

## Decisions and risks

- **Default stays Off.** Existing decks keep their appearance. This is an assumption made during planning. Changing it later is a separate decision.
- **Measurement is browser-only.** Layout depends on fonts, image intrinsic sizes and the viewport, so automated evidence must come from a real browser over real exported HTML. Unit tests of the renderer alone are not sufficient.
- **Convergence.** Changing media height can change the width of side-by-side content and its line wrapping. The algorithm needs a bounded number of passes and a tolerance. A multi-column fixture must show that the result is stable.
- **Contract coordination.** The additive extension must not collide with another active change's extension ordering or schema version. `refresh-auto-preview-before-pdf` and `accelerate-generation-and-preview` are active and add no authoring fields, but integration must recheck this.
- **Working-tree change.** The left-aligned scaling origin (`transform-origin: top left` in `native-runtime.css`) is already in the working tree without OpenSpec coverage. This change takes ownership of it and its verification.
