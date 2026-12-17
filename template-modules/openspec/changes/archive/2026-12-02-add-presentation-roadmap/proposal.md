# Add a Presentation roadmap

## Why and outcome

During Edit publication, authors need to choose the orientation slide that opens each chapter, and to place the same orientation on a specific authored slide when needed. Plan output currently treats the automatic Chapter Overview as a list of slides in one chapter. Its highlight is applied to those slide entries. The legacy presentation supplied a deck-wide chapter list with previous, current and upcoming positions.

A generated Presentation roadmap gives the audience that orientation. Chapter contents remains available to preview the slides in the current chapter. The author can combine both on a single slide.

Authors can name either list for their audience and navigate through generated contents slides with the same effective transition as ordinary Slides in the same context.

## Scope and acceptance

- Offer Off, Presentation roadmap, Chapter contents and Both for chapter starts. Publication sets the default and individual Chapters can override it. Offer the same content modes on an explicitly placed Contents block, including on an existing Slide.
- In a deck with Introduction, Methods and Results, the Methods roadmap lists all three in that order and marks Methods current. In Both with Side by side, the left list is the roadmap and the right list contains Methods slide titles. Stacked provides the same reading order.
- Let authors omit an individual Slide from Chapter contents with the existing Include in contents control. The Slide remains in the deck and its Chapter remains in the roadmap.
- In the existing Contents groups, offer separate plain-text headings for the two lists. A Publication supplies defaults, while a Chapter or placed Contents block can override its own headings. Reset follows the applicable defaults.
- In a presentation configured to Slide or Fade, automatic chapter-start and standalone Contents slides participate in forward and backward transitions. A Contents block within an authored Slide takes part in that Slide's transition.
- Preserve the rendering of existing automatic and placed Contents when the new mode is unset. Keep the document's main and per-chapter contents independent of the new presentation controls.
- Keep chapter creation, slide order, document eligibility, title styling and template selection outside the change.

## Owning contexts and architecture

Authoring owns native choices, editor placement and guarded writes through Edit publication. Publishing owns membership, suppression, and placement in Plan output, and consumes that result in the existing generated-content renderer and Publish generation composition. The foundation implementation map and contract ownership index apply.

## Capabilities

### New Capabilities

- `presentation-contents` specifies the generated presentation lists and their placement, composition and compatibility.

### Modified Capabilities

- `authoring-ribbons` adds controls, contextual applicability, and compatibility feedback for the new presentation modes.

## Decisions and risks

Use an additive native revision so a missing field preserves saved behavior. The existing placed Contents block has distinct publication and chapter scopes, and output-specific duplicate suppression. The new modes need an explicit rule for how that suppression interacts with Both.

The primary integration risk is whether generated links navigate to the intended Slide in exported Reveal decks. Check the supported presentation shells through their real navigation. The architecture handbook already describes the relevant runtime and adapters. The owned implementation map needs a focused binding update. The user guide needs an author-facing procedure for automatic setup, explicit placement, slide inclusion, and resetting to the previous behavior.
