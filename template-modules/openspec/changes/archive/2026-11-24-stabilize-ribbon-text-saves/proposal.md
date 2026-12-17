# Stabilize ribbon text saves

## Why and outcome

During [Edit publication](../../../specs/suite-foundation/domain-model.md), authors often change several ribbon fields in one pass. The outline save path disables all controls until it finishes. The inspector rebuilds the editor after a field save, and its save completion deletes a draft by field key alone. These are plausible contributors to the reported conflicts and lost or interrupted edits. The exact reported sequence has yet to be reproduced in Logseq.

Authors should be able to type, Tab or click into the next text field, and continue editing while the previous value is saved and verified. A genuine concurrent change to that property should preserve the author's draft and the current graph value.

## Scope and acceptance

- Save a changed text input, URL input or textarea when the author leaves the field in either ribbon surface. This covers eligible tagged and contextual fields. Keep explicit Save and existing keyboard commits available.
- Rapidly leave two changed text fields on the same node. Both values persist, focus follows the author, and the first completion leaves the second draft intact. An explicit Save overlapping the same focus departure produces one write.
- If the same field is edited again during a save, keep the newer draft and compare its eventual write against the verified result of the earlier local save. A native edit made in between remains detectable.
- Preserve typed validation, contextual eligibility, native read-back, graph targeting and existing input-specific blank-value semantics. Keep numeric and date controls, choices, structured artifact-list controls and preset previews on their existing commit triggers.

## Owning contexts and architecture

Authoring owns the workflow. Reuse the [suite implementation map](../../../specs/suite-foundation/architecture/implementation-map.md) and the existing native property adapter. The runtime and building-block views describe the affected collaboration. Authors need a short procedure for knowing when a text edit saves and recovering a pending draft.

## Capabilities

### Modified Capabilities

- `authoring-ribbons` defines focus-departure commits, draft ordering, feedback and recovery.
- `slide-context-formatting` permits the ribbon focus-departure trigger under its existing contextual write guards.

## Decisions and risks

Focus departure means a deliberate focus move within the application. Host teardown and window deactivation are lifecycle events. Logseq's read/check/write sequence can detect a conflicting value already visible to the guard. The design assumes no atomic compare-and-set support and makes no such guarantee. Native tests must establish the event order and read-back behavior on the supported host.
