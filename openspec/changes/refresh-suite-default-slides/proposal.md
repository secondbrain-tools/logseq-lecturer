# Proposal: refresh-suite-default-slides

## Why and outcome

The Presentation that Suite Default produces is readable, but it looks cramped and flat. A review of the 123 Slides of the Demo graph's tour on 2026-12-13 traced this to the template, not to the content (`design.md`, "Review findings"):

- The window shows a white border around every Slide as soon as a Theme sets a background that is not white.
- The footer and the slide number keep one size in every window, so they are too large in a small Preview and too small on a projector, and they do not start where the Slide's content starts.
- Almost every distance of the template is a share of the document's root text size (16 px), while the text of a Slide is 42 px. A Card has 16 px of padding, two paragraphs are 6 px apart, and the content begins 16 px from the Slide's edge.
- The Slide title is 48 px beside 42 px body text and is forced into capitals. A figure caption is as large as body text, and the title of a Card looks like its first paragraph.
- A Card has rounded corners and a Callout has square corners with a full outline; nested, they read as boxes in boxes. The tone labels are letters and punctuation (`i`, `!`, `✓`, `★`), and Warning and Danger share `!`.
- On a generated chapter-start slide the Chapter's title is the smallest heading. On a Title Slide the title, the subtitle, the date and the author are four bold lines of nearly one size.

Outcome: a Publication that uses Suite Default without any setting of its own gets Slides with clear margins, a clear order of text sizes, consistent surfaces, and chapter-start and Title Slides whose headline is the largest text. The author changes nothing in the graph.

## Scope and acceptance

In scope, for the Presentation output of the template `suite-default`:
- the colour of the frame around the scaled Slide;
- the size and the position of the footer and of the slide number;
- the distances that the template itself sets on a Slide;
- the text sizes and the capitalization of Slide titles, chapter headings, figure captions and the titles of Cards, Callouts and Groups;
- the surfaces of Card, Callout, Statement and Hero, and the tone labels;
- the arrangement of a generated chapter-start slide and of the Title Slide styles Plain and Banner;
- the accent colour of the bundled Theme `default` and the way the template derives its surface colour;
- the user guide's Themes page, the template's README, and the Demo graph's profile, title Slide and screenshots of the Presentation.

Acceptance examples are the scenarios in `specs/neutral-default-theme/spec.md` of this change.

Not in scope:
- the PDF: its look was not reviewed, and no Typst file changes;
- the nine Table views: they keep their look and their distances;
- new settings: fonts for the PDF, a heading font, fields for text size, margin or title case, a second accent colour, footer content, a logo position, and a dark variant of a Slide need fields of the authoring contract and are separate changes;
- a design of its own for a chapter opening that shows the Chapter's number: the generated slide's content stays as Plan output defines it;
- code without syntax colours in the generated tour, formulas that are too small (`todo.md`, entry A6) and default views that reach plain texts (entry A12): these are defects of the renderer and the runtime, not of the template's look;
- other Templates and the local Themes outside this repository.

Compatibility: an existing Publication that uses Suite Default looks different after its next generation. No stored value is read differently, and a **Theme spacing** that an author set keeps its length. A committed generation keeps its captured resources, and a copy of the template that a user made is not changed (both are existing guarantees of `neutral-default-theme`).

## Owning contexts and architecture

The change belongs to Publishing. The work is in the template artifact `suite-default` (`template-modules/templates/suite-default/`) and in the manifest of the Theme `default` (`template-modules/themes/default/`). The bundled copies are derived from these sources as today. No port, no field of the authoring contract and no behaviour of Authoring changes. The renderer's HTML is unchanged; the template styles the classes and attributes that the renderer already writes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `neutral-default-theme`: seven added requirements on the look of a Presentation of Suite Default. The existing requirements keep their text.

## Decisions and risks

- **Change Suite Default in place (proposed).** The findings are defects of the default design, and a second Template or Theme would leave every new Publication with the old look. The cost is that existing Presentations change on their next generation.
- **Accent of the Theme `default` (decided).** `#1b5f7a` replaces `#365f78`: the same family of colour, more saturated, contrast 7.1 : 1 on white. The user confirmed the value on 2026-12-13.
- **Risk: Slides that fit today.** Body text becomes smaller (42 px to 36 px) and the content area becomes smaller as well. The Demo graph's check, which requires every Slide but one at full size, guards this for 123 Slides.
- **Risk: local Themes.** A Theme outside this repository that positions its own decoration against the present footer or padding can need an adjustment. The template keeps the names of its present custom properties; the user checks the local catalog after Apply.
- **Sequencing.** Apply starts on branch `fix-demo-graph-findings`, whose changes `add-demo-graph` and `span-columns-in-place` are not integrated. Two further changes are being applied in the same checkout (`report-only-real-generation-problems`, `treat-linked-assets-as-media`); they touch the Demo graph's tools and documents, which this change also edits (`design.md`, "Demo graph").
- ADR assessment: no ADR required (see `architectural-decisions.md`).
