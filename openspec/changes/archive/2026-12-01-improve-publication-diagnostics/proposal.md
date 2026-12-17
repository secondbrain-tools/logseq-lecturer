# Proposal: Actionable publication diagnostics

## Why and outcome

When Plan output or Publish generation rejects a Publication, Publisher currently shows a message such as `PRESENTATION_SLIDE_REQUIRED [presentation] (6650a1f2-…)` in a modal error box. The internal code and node UUID do not tell an author what is wrong, where the problem is in the Logseq outline, or how to fix it. Planning also stops at the first node-level error, so authors correct problems one export at a time. Renderer warnings that carry a node UUID reach only the log.

The outcome is that every reported problem answers four questions in plain English: what is wrong, where it is, why it matters, and what to do. The location is expressed in terms the author can see in Logseq: Publication, Chapter, a numbered Slide reference with its title, a short content excerpt and the field's display name. The Logseq extension shows the same Slide references next to Slides in the outline, so an author can find "Slide S7" directly. Technical details remain available for support.

## Scope and acceptance

- Publisher reports each error and warning from Plan output and Publish generation with an English summary, the affected output, a Source location, an explanation and a corrective action. The code, node UUID, field key and target appear in a separate technical details section.
- A Source location names the Publication, the enclosing Chapter, the enclosing Slide by Slide reference and title, a content excerpt, and the field display name when a field is involved. For content outside any Slide, it names the preceding Slide.
- A Slide reference is the 1-based position of a Slide in the Publication's outline order. It is independent of output target, Visibility and generated slides. Publisher and the extension compute identical numbers for shared test vectors.
- The extension displays the Slide reference on each Slide in the outline without writing to the graph. A plugin-local setting can hide it.
- Plan output continues after a node-level error and reports all collected errors for a target up to a fixed limit. No generation is committed while errors remain.
- The desktop GUI shows problems in a problem list grouped by Publication and output, instead of a raw traceback in the log. Each entry can open its block in Logseq or copy a block reference. A separate copy action for support omits titles and content excerpts.
- Unknown or not yet described codes still receive a generic English message together with their Source location.

Acceptance example: an author exports a Publication in which a paragraph hangs directly under Chapter 2 "Architecture", after Slide S6 "Components". Publisher reports *Content is outside a slide*. The location reads "Chapter 2 'Architecture' › after Slide S6 'Components' › 'The interface between client and…'", and the report suggests indenting the block under a Slide or making it a Slide. In Logseq the author sees the S6 badge, opens the block via the problem list and fixes it. The next export succeeds.

## Non-goals

- Rendered page numbers in the presentation footer keep their existing meaning and are not redefined as Slide references.
- This change provides no problem list inside the Logseq extension, no communication channel from Publisher to the extension, and no markers in preview output. These remain possible follow-ups.
- No translation of messages. All messages are English. Localization is not designed here.
- Existing diagnostic codes, the generation lifecycle and failure atomicity are unchanged.

## Owning contexts and architecture

Publishing owns diagnostics, Source locations, the message catalog and their presentation in the desktop GUI and CLI. Authoring owns the outline display of Slide references. The Slide reference rule is a shared foundation rule that both deployments implement. It is tested against one set of shared vectors and needs no runtime dependency between the deployments.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suite-foundation` owns the Slide reference rule, actionable diagnostic reporting, collection of node-level errors during Plan output, and navigation from a diagnostic to its source.
- `authoring-ribbons` owns the outline display of Slide references and its plugin-local setting.

## Decisions and risks

- Slide references deliberately count authored Slides in outline order. They do not reproduce rendered footer numbers, which depend on Visibility, configured defaults and generated Contents or Bibliography slides that the extension does not resolve. The rationale is recorded in the proposed ADR in `architectural-decisions/`.
- Inserting a Slide shifts later references. Diagnostics therefore always pair the reference with the Slide title and keep the node UUID in the technical details.
- Two implementations of the numbering rule can drift. Shared vectors checked in both test suites mitigate this risk.
- The `logseq://` block link must be verified against the qualified Logseq version for DB graphs. If it is not supported, the GUI falls back to copying the block reference.
- Content excerpts and titles are user content. They appear in local display and in "Copy location". "Copy for support" excludes them, consistent with the existing native-diagnostics privacy rule.
- Collecting several errors changes how often the planner reaches later nodes after an error. Branch-level errors must skip their branch so that no follow-up errors are derived from an invalid ancestor.
- The active change `publish-stable-build-artifacts` modifies `native_processor.py` and user documentation. Apply must preserve that work.
