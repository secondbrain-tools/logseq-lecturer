# Proposal: treat-linked-assets-as-media

## Why and outcome

Logseq stores a dropped or pasted file once per graph, as a native asset block. A picture that appears on several Slides therefore has to be a block that links the asset block, for example `[A grid of squares]([[asset block]])`. The Demo graph does this for every picture, video and diagram, and found two defects (`todo.md`, entries A7 and P3, observed on 2026-12-12 and 2026-12-13):

- **A7, Lecturer app.** A native asset block with a **Caption** is generated with its media twice: once as the figure and once inside the caption, in place of the caption text. A reference from running text to such a block inserts the media once more instead of the reference text "Figure 1".
- **P3, Lecturer plugin.** A block whose text links an asset block shows no Lecturer controls: no settings line, no pencil, no **Image** tab. The app generates the same block as a picture with its settings, so the two programs disagree.

Outcome: both programs follow one rule. A link to a native asset block shows the asset as media, unless the asset block has a Caption of its own; then the link is a reference to that figure. The caption of a native asset block is its caption text. A block that links an asset has the media controls of that asset's kind in Logseq.

## Scope and acceptance

In scope:
- the caption of a native asset block in the Presentation and the Document;
- a reference to a native asset block, in running text and as the only content of a block;
- the Lecturer controls of a block whose text links a native asset block;
- the Demo graph's workaround notes and `todo.md`.

Acceptance examples are the scenarios in `specs/slide-context-formatting/spec.md` of this change.

Not in scope:
- a block that links two or more assets: the app shows each as media, as today; the plugin offers the controls of their kinds, as for a block with two embedded pictures;
- Slide and Block backgrounds, which already read their linked asset;
- the Logseq **Image** tab of an asset block, which belongs to Logseq.

## Owning contexts and architecture

Publishing owns how content parts are planned (`apps/lecturer-app/app/authoring/content.py`, `planner.py`). Authoring owns content detection in the plugin (`apps/lecturer-plugin/src/outline-fields.js`, `src/content-context.js`). The rule is one requirement of `slide-context-formatting`, which already owns both the contextual fields in Logseq and the export of captions. No port, contract file or stored value changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `slide-context-formatting`: adds "Treat a link to a native asset block as its media".

## Decisions and risks

- **A caption on the asset block makes it a figure.** The lecturer's expectation in `todo.md` A7 is that a reference to a captioned block shows the figure's reference text. A link to an asset block without a caption keeps showing the media, which is how the Demo graph reuses one file on several Slides. The two cases are told apart by the asset block's own Caption.
- **The plugin reads the linked blocks.** It pulls the blocks that a block's text refers to, as it already does for backgrounds. The extra read covers the block's own references only and is part of the read that builds its controls.
- **Risk:** a block with an inline link to an uncaptioned asset inside a sentence now has media controls in Logseq. The app already shows such a link as media, so the controls match the output.
- **Unresolved:** none. ADR assessment: no ADR required (see `architectural-decisions.md`).
