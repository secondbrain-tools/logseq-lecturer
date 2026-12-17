# Proposal: apply-settings-and-sources-as-authored

## Why and outcome

Building the Demo graph found three places where the app does not use the graph as the author set it up (`todo.md`, entries A2, A12 and A13, observed on 2026-12-12 and 2026-12-13):

- **A2, recycle bin.** Logseq 2.0.2 keeps a deleted page in its recycle bin: the page keeps its tags, gets `:logseq.property/deleted-at` and the parent page `Recycle`. The app still lists a deleted Publication, generates it with `generate --all`, and accepts a deleted Design profile or Source. The plugin offers a deleted Design profile in its picker.
- **A12, block defaults.** A Design profile with **Default block view** Callout and **Default block tone** Info made every text in a table cell, every picture and every code block an "Information" callout. A table has its own **Default table view**, and pictures and code have no use for a callout frame.
- **A13, heading numbering.** The user guide says that an unset Publication value of **Document → Headings → Numbering** follows the Design profile. The contract declares no default scope for the field, so a value on the Design profile has no effect. The archived design of `add-document-heading-numbering` intended normal Design profile inheritance.

Outcome: the recycle bin is not part of the graph's Publications; block defaults apply to text blocks; a Design profile's heading numbering reaches the PDF.

## Scope and acceptance

The lecturer decided on 2026-12-13:
- A12: the default view and tone apply to text blocks only; table cells, pictures and code stay Plain unless set on the block.
- A13: an unset Publication value takes the Design profile's value. This is a contract change.

In scope: discovery, Group membership, Design profile and Source references in the app; the plugin's Design profile picker; the resolution of block defaults; a contract extension for `document_heading_numbering`. Acceptance examples are the scenarios in the three spec deltas.

Not in scope:
- The plugin's other uses of tagged nodes (structure context, tag styles, start values). They read the context of an open block, which the author sees in Logseq; a recycled block is not open in the outline.
- Restoring a page from the recycle bin. Logseq removes the mark; the app then lists the page again without any action.
- A **Default block layout**; the decision covers view and tone only.

## Owning contexts and architecture

- Native graph access (`app/logseq/repository.py`, `snapshot.py`) owns what counts as a Publication, Group, Design profile or Source; the recycle rule is one predicate there.
- Authoring (`app/authoring/resolver.py`) owns default resolution.
- The contract chain (`app/contracts/`, the plugin's `config/authoring-semantics.js` and its projections) owns the default scopes of fields; a new extension revises `document_heading_numbering` as ADR-suite-011 provides.
- The plugin's inspector (`src/main.js`) owns the Design profile picker.

## Capabilities

### New Capabilities

- `recycled-pages`: the recycle bin is not part of the graph's Publications, Groups, Design profiles and Sources.
- `block-type-defaults`: to which blocks the default block view and tone apply.

### Modified Capabilities

- `document-heading-numbering`: an unset Publication value takes the Design profile's value.

## Decisions and risks

- **A node is recycled when it or one of its ancestors has `deleted-at`.** This covers a deleted page, a block Publication on a deleted page and a page moved to the recycle bin with its sub-pages.
- **A Group skips a recycled member with a warning** instead of failing, so the rest of the Group can still be generated.
- **A text block** is a block that is not inside a table and whose content is not a single picture, video, diagram, code block or display formula. A display formula is included with pictures because it is also a picture in both outputs.
- **Risk:** Publications that rely on a block default for cells, pictures or code look different after the change. The lecturer chose this behavior; the user guide states it.
- **Risk:** Publications with heading numbering on their Design profile get numbered headings, as the user guide already promised.
- **Unresolved:** none. ADR assessment: ADR-suite-011 applies; no new ADR (see `architectural-decisions.md`).
