# Keep Logseq responsive while editing notes and Lectures

## Why and outcome

An author can use the same graph for ordinary work and teaching. A note should feel like native Logseq even if a different page contains a Lecture. On Slides, typing and moving paragraphs should remain responsive while controls appear. Auto Generate should observe the selection without competing unnecessarily with the editor.

The [local comparison](verification.md) identified two problems with different owners. Lecturer incurred work on unrelated pages and a large Lecture. Native Logseq also lost freshly typed characters after a move with all Lecturer software absent. A slower move may prolong exposure to that problem. The evidence does not establish that causal link.

## Scope and acceptance

Prioritize ordinary pages in empty and mixed graphs, then relevant content in the outline, then the incremental effect of Auto Generate. Compare each workload with a fully absent plugin and measure the same branch before and after the change. Verify the text and structure that Logseq actually retained, including after reload. Report host failures separately. A performance improvement cannot excuse an extra lost edit, missing controls or stale output. The [qualification plan](design.md#qualification-protocol) proposes review thresholds for this change.

Keep native keyboard handling, schema, typed saves, tag defaults, Slide references, Preview, public settings and both output modes compatible. Do not intercept typing, restore a stale string, impose an editing delay, patch Logseq, disable features by default or weaken independent observation. A separate upstream report can use the reproduction in the findings. No external submission is part of this proposal.

## Owning contexts and architecture

Authoring owns Edit lecture and the plugin's native event handling. Publishing owns Capture snapshot, automatic generation and Follow preview. Apply the [architecture policy](../../../schemas/ddd+arc42+user-doc/templates/architecture-policy.md) and [implementation map](../../../specs/suite-foundation/architecture/implementation-map.md) with the overlays in [impact](impact.md).

## Capabilities

### Modified Capabilities

- `authoring-ribbons` bounds discovery, refresh and passive editor work on unrelated and relevant content.
- `suite-foundation` bounds redundant observation and export attempts for Auto Generate and preserves independent recovery.

## Decisions and risks

The largest risk is treating missing data as proof that a block is irrelevant. An ordinary page can contain a Slide, a sidebar can show a different outline, and a move can change the eligibility of descendants. Use conservative recovery in those cases. A production classifier requires both deterministic regression checks and end-to-end performance qualification. No new public contract or architectural decision is needed beyond the proposed requirements.
