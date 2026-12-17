# Proposal: Reserve presentation keys

## Why and outcome

After a presenter clicks Roll, the focused button blocks even an unused Right arrow. Presenters should be able to advance immediately while an editor can keep its own shortcuts.

## Scope and acceptance

Reserve plain Left, Right and Space for Reveal in ordinary in-page Components. Preserve editing and selection. Let an App opt individual IDs into keyboard handling and let Escape return focus to the Presentation. Clicking Roll then pressing Space should advance once without rolling again. An opted-in editor should keep Space until Escape. Leave iframes, Logseq settings, Document output and unrelated shortcuts alone.

## Owning contexts and architecture

Publishing owns the Component declaration and generated browser runtime under the suite implementation map and ADR-interactive-app-components-001. Update presenter guidance and prepare the App developer contract. Existing arc42 views still describe the same collaboration.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interactive-app-components` changes focused key handling and validates a per-ID opt-in.

## Decisions and risks

The existing mount requirement and dice browser test assume focused controls keep all keys. Update both expectations. Enter remains available for buttons. Existing Apps with custom keyboard handlers may need the opt-in when regenerated.
