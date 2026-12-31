## Structural tag assignment during Edit lecture

In Authoring, the toolbar SDK model registered in `apps/lecturer-plugin/src/startup.js` dispatches to `main.js`. Its `openToolbar` uses `OutlineMenu` and the current page identity. The inline adapter in `outline-controls.js` uses tracked outline reads and binds the action to the owning native row. Both ask `structureAction` in `structure-actions.js` for eligibility, using the installed inventory, tag inheritance and native parent reads.

`main.js` binds `assignTag` through `RibbonSaves` and the exclusive `SchemaInstaller` session. `assignStructureTag` uses the injected `LogseqGateway` for page identity, native reads, tag assignment and verification. The graph session guards writes. Initialization uses `initializeDefaults` and the editor receives the confirmed action via `OutlineControls.tagAssigned`. The current page adapter is `LogseqGateway.currentPageUuid` in `api.js`.

After read-back, `AuthoringController.acknowledgeTag` records the structural tag for the current graph and block. The controller handles the remaining changes from `eventEdits` and `snapshotEdit` without initializing the same addition again. A removal ends the acknowledgement.

The production module graph and negative controls in `scripts/architecture-js.mjs` check the policy boundary. The plugin tests in `tests/structure-actions.test.js` exercise stale inputs and verification. `tests/authoring-changes.test.js` checks delayed notifications and fresh additions. `tests/e2e/specs/structure-actions.spec.mjs` exercises toolbar routing, inline interaction and native persistence in an isolated Logseq graph.
