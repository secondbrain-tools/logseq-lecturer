# Impact

The toolbar gains one intermediate menu, including before Setup. Configuration commands and the inspector remain available. Inline controls gain a focusable action on eligible rows. Reused native hosts, delayed reads, changes of graph and moves require fresh checks. Existing tag identities, Start values, Slide references, outputs and manual tagging remain compatible. The separate Arrange proposal concerns layout and does not change this eligibility policy.

## Slide reference impact

- `apps/lecturer-plugin/src/api.js` no-impact — Reading the current page identity for the toolbar leaves native tag decoding and presentation eligibility unchanged.
- `apps/lecturer-plugin/src/main.js` no-impact — The action writes the same installed tag as manual entry and reuses Start values and refresh. The same authored outline yields the same Slide reference sequence.
- `apps/lecturer-plugin/src/outline-controls.js` no-impact — Offers and pending indicators are temporary controls. They contribute no nodes to the presentation and leave reference calculation unchanged.
- `openspec/changes/add-lecture-tag-actions/specs/authoring-ribbons/spec.md` no-impact — The requirement governs where an author can assign a tag. Existing presentation eligibility and numbering rules apply to the resulting tagged blocks.
