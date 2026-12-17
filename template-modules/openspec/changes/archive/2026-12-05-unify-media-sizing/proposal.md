# Proposal: Unify media sizing

Status: planned, 2026-12-05. The user made all five decisions on 2026-12-05 and accepted ADR-suite-011.

## Why and outcome

Authors size an image, video or diagram through five mechanisms that have no shared model:

- **Media fit** (Contain, Cover, Natural).
- **Media width** and **Media height**, shared by both outputs.
- **Presentation media width/height** and **Document media width/height**, hidden as advanced output overrides.
- **Media autoscale** (Off, Shrink first, Fill space) and its minimum height, proposed by the active change `add-slide-media-autoscale`.
- Template size limits that the author cannot see.

Evidence from the *Command Line Agents* Publication, checked on 2026-12-05 in Chromium and Firefox at 1280×720:

- **Fit mixes two questions.** In both renderers (`block_renderer.py` and `typst_renderer.py`) Contain and Cover set the frame to the column width, and Natural keeps the file's size. Contain and Cover also decide how the picture fills the frame. The names describe only the second question. The difference between Contain and Cover is visible only when the frame's proportions differ from the picture's.
- **The frame size is not what authors expect.** On *Ralph Wiggum Loop* a portrait image (350×572) in a half-width column becomes 776 × 1268 px with the default Contain. The whole Slide is therefore reduced to 0.563, and the reduced content occupies only the left 56 % of the content area.
- **A hidden limit decides the size.** On *Agentic Orchestration mit Subagents* the diagram is limited to 500 px by `native.css`, although the content area has 714 px. The Reveal theme `white.css` limits images to 95 %, but that percentage has no effect in a cell with automatic height, which is why the Ralph image can reach 1268 px.
- **The mechanisms conflict.** Combined with Cover, a height reduction by Media autoscale crops the picture instead of making it smaller.

The beneficiaries are Presentation and Document authors. The outcome is one concept with two questions:

1. **How large is the medium?** This is answered per output, because a Slide is a fixed area and a Document flows across pages.
2. **What happens when the frame and the picture have different proportions?** This is shared by both outputs and is asked only where it can matter.

Proposed terms, not yet established: *Media size* (the per-output choice) and *Media cropping* (the shared choice). They retire the shared width and height fields, the Natural choice of *Media fit* and the not yet integrated *Media autoscale*. The remaining Media fit choices become Media cropping, and the output-specific width and height fields become the dimensions of Fixed size. The process *Fit slide content* from `add-slide-media-autoscale` remains and becomes the process that applies the Presentation's Media size.

## Scope and acceptance

### Presentation Media size

| Choice | Meaning | Today's equivalent |
| --- | --- | --- |
| **Fit to slide** | Starts at the preferred size and gives up height before the text is reduced. | Shrink first |
| **Fill free space** | Also grows into free height of its bounded box. | Fill space |
| **Fixed size** | Uses exactly the set width and height. If the Slide overflows, the whole content is reduced uniformly. | Off with Width/Height |
| **Original size** | Uses the file's intrinsic size, at most the column width. | Natural |

Fit to slide and Fill free space accept an optional preferred height and minimum height. Their frame follows the picture's proportions, so they always show the whole picture and the alignment applies. Fit to slide starts at the preferred height, which defaults to a visible template value instead of today's hidden caps. Fill free space can grow beyond it, up to the column width.

### Document Media size

| Choice | Meaning |
| --- | --- |
| **Text width** | Fills the text column and is limited by a maximum height relative to the page, so that one medium never needs more than one page. |
| **Original size** | Uses the file's intrinsic size, at most the column width. |
| **Fixed size** | Uses exactly the set width and height. |

The Document has no shrink or fill choice: overflow moves to the next page instead of reducing other content, and the Typst compiler cannot reliably measure the free height that remains on a page.

### Shared Media cropping

**Show whole image** (today Contain) or **Fill frame and crop edges** (today Cover). This is offered only for Fixed size with both width and height set, because it has no effect otherwise.

### Acceptance examples

- With the Presentation default Fit to slide, *Ralph Wiggum Loop* renders at content scale 1, and the group uses the full content width. A simulation on the current export gives an image frame of 776 × 715 px.
- With Fill free space, the diagram on *Agentic Orchestration mit Subagents* fills the 714 px content area, about 543 px visible at 1280×720, as it does today with Fill space.
- After the schema update, the replaced fields are retired through the existing retired-input mechanism: their stored values stay in the graph, are not offered for editing and are ignored by generation with a warning, and the author sets Media size again where needed.
- In the Document, a tall portrait image with Text width does not exceed the maximum page height and stays on one page.
- The contextual menu asks two questions instead of five fields. Media cropping is absent unless both dimensions of a Fixed size are set.

### Non-goals

- Focal points or crop coordinates.
- Filling the remaining height of a Document page.
- Font-size reduction other than the existing uniform content scale.
- Background media; these have their own Fit and Position fields.
- Backwards compatibility: existing values of the replaced fields are not converted (user decision, 2026-12-05).
- Making Fill free space the default. This is a possible later step after authors have used Fit to slide as the default.

## Owning contexts and architecture

**Authoring** owns:
- the new native fields and their contextual presentation;
- the schema update that retires the replaced fields.

**Publishing** owns:
- the decoded settings;
- the HTML renderer and the Presentation runtime (*Fit slide content*);
- the Typst renderer.

The two contexts communicate only through the versioned authoring projection, as in `add-slide-media-autoscale`. The adopted boundaries in the [suite foundation implementation map](../../specs/suite-foundation/architecture/implementation-map.md) apply.

## Capabilities

### New Capabilities

- `media-sizing`: the meaning of Media size per output and Media cropping, their defaults and preferred-size sources, and the retirement of the replaced fields. It is the single owner of how large a medium renders before Fit slide content runs.

### Modified Capabilities

- `slide-content-fitting`: this capability is added by `add-slide-media-autoscale` and is not yet integrated. Its separate media choice is removed, Fit to slide and Fill free space take part in fitting, and Fixed size and Original size media keep their size. The order of fitting, the alignment and the Preview notice stay unchanged.

Not modified: `authoring-setup`. Retired fields stay installed and use the existing retired-input handling, so Setup obligations do not change ([impact.md](impact.md)). `slide-context-formatting` refers to the applicable media controls generically and needs no delta.

## Decisions and risks

Decisions made by the user on 2026-12-05:

1. **Default for all Publications.** Fit to slide is the Presentation default for every Publication, including existing ones. No backwards compatibility is required.
2. **Relation to `add-slide-media-autoscale`.** This change takes over that change's two authoring fields (*Media autoscale* and its minimum height) and replaces them with Presentation Media size. The rest of that change stays: the corrected overflow measurement, the left-aligned scaling origin, the distribution of height among media, and the Preview notice. Because no backwards compatibility is required, the two changes can be integrated in either order. If `add-slide-media-autoscale` is integrated first, its two fields are removed here like the other replaced fields.
5. **No conversion of existing values.** The shared width and height fields, Media autoscale and the Natural choice of Media fit are retired without converting stored values.

Accepted by the user on 2026-12-05, as proposed in [design.md](design.md#approach-and-decisions):

3. **Document maximum height.** 50 % of the page's body height in Suite Default.
4. **Presentation preferred height.** Suite Default keeps 500 px as a visible template value; the ineffective 95 % theme rule is not relied on.

Risks:

- **Visible change to existing decks.** The new default and the dropped values change every overflowing deck and every medium with a set Fit, width or height. The verification needs before and after measurements over real Publications, as in `add-slide-media-autoscale`.
- **Contract.** Fields are retired and revised, not only added. The authoring extension format accepts only additions today, so it needs new operations ([ADR-suite-011](architectural-decisions/adr-suite-011.md)). Other active changes must be rechecked for colliding extensions.
- **Shared values.** A shared width or height that one output treats as Fixed size and the other as a preferred size could surprise authors. The design must state which shared values exist after the change.
