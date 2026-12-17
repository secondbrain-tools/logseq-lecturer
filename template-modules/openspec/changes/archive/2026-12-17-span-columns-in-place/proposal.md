# Proposal: span-columns-in-place

## Why and outcome

A PDF with two text columns cannot hold a wide element between two paragraphs today. The Lecturer app prints every element with **Span columns** that has children, and every element with a **Columns** value of its own, on a page of its own. A short block with **Span columns** is not printed where it stands: it floats to the top of its page. The Demo graph's cheat sheet had 13 pages for the content of three because of this (`todo.md`, entry A10, with the observation of 2026-12-13).

Outcome: an element across the text columns is printed where it stands. The text columns end above it and continue below it on the same page. A wide table, a wide layout or a wide figure no longer costs a page break and no longer leaves the reading order.

## Scope and acceptance

In scope:
- an element with **Span columns**, a figure with **Across document columns** and an element with the **Columns** value 1, each inside a part of the PDF that has two text columns;
- an element with the **Columns** value 2 inside a part that has one text column;
- the text columns above such an element: the part of the text that fits on the rest of its page is divided between both columns;
- page breaks and column breaks in a PDF that contains such elements;
- a list with bullets and a figure that contain a page break: both fail to generate today (design, "Markers and flat emission");
- the texts of the four notices that the app reports in this area;
- the user guide and the places of the Demo graph that describe today's behaviour.

Acceptance examples are the scenarios in `specs/document-text-columns/spec.md` of this change.

Not in scope:
- dividing the last page of a part that is longer than the rest of its page: such a part fills the columns in order, as the last page of every two-column PDF does today;
- an element with **Span columns** inside a table cell: it stays in its cell, as today;
- an exact decision in a PDF with many elements across the columns: the decision is corrected a limited number of times (second requirement);
- a PDF without any such element: its output does not change.

## Owning contexts and architecture

The change belongs to Publishing. The work stays in the document renderer of the Lecturer app (`apps/lecturer-app/app/renderer/typst_renderer.py` and its Typst module `app/renderer/resources/native.typ`). No port, no contract field and no Authoring behaviour changes: the plugin already stores the three settings.

## Capabilities

### New Capabilities

- `document-text-columns`: how a PDF arranges text columns around an element that runs across them. No maintained spec describes text columns today.

### Modified Capabilities

None. `media-sizing` is unchanged: the maximum height of a picture stays a share of the page's body height (design, "Media limits").

## Decisions and risks

- **Column containers instead of page columns, only where needed.** Typst 0.15 has no element that spans page columns in place and does not balance columns (`verification.md`, planning evidence). A PDF that contains a spanning element is therefore set with one page column, and its two-column parts are column containers. A PDF without such an element keeps page columns and its exact output.
- **Balance by measuring.** The part above a spanning element is divided between both columns by a search over measured layouts. It costs layout time for that part only.
- **A bounded decision.** Whether a divided part fits on the rest of its page is known only from the previous layout pass of Typst. The decision is corrected twice and then kept, so that the layout always settles (design).
- **Risk: a part that overflows its measured height would be printed over the following element.** The divided part is an unbreakable block of the height that the measurement confirmed, and a part that does not fit on the rest of the page is not divided at all.
- **Sequencing.** Apply starts from commit `f261977` on branch `add-demo-graph`, whose change `add-demo-graph` is not integrated. That change's cheat sheet and `todo.md` describe today's behaviour and are brought in line by this change's Apply (design, "Demo graph").
- **Unresolved:** none. ADR assessment: no ADR required (see `architectural-decisions.md`).
