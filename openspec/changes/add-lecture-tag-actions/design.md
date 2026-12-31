# Design

In Edit lecture, the toolbar registered by startup.js invokes main.js and the host OutlineMenu. Settings opens Setup even without a current page. OutlineControls binds actions to the native main row and reuses revision-scoped reads. The policy in structure-actions.js uses formattingTypes, model identities and injected reads. Its assignment function rechecks the proposal against live data before adding the native tag through LogseqGateway and verifying it. main.js supplies RibbonSaves, SchemaInstaller, graph sessions, defaults, automatic editing and refresh. The graph check covers core imports and negative controls. Native tests exercise the production UI and database.

OutlineMenu opens immediately with Settings and a disabled placeholder. Only that open menu can receive the page action. Resolving eligibility preserves focus. A parent or Structure reference must have a single raw value and resolve to one identity.

OutlineControls tracks an inline assignment in memory by graph and block from activation through native verification. A replacement row can show the pending indicator without reading the graph during an exclusive operation. The indicator changes after 30 seconds without cancelling or repeating the write. The existing verified assignment callback removes the offer before Start values and the next outline refresh. A failed assignment releases the block for another guarded attempt.

The explicit action owns Start values after read-back. AuthoringController matches the graph, block and assigned tag when processing the corresponding DB notification. It excludes only that addition from initialization and preserves unrelated changes. Removal permits another addition.

## Documentation map

| Reader and need | Basis and delivery | Check |
| --- | --- | --- |
| New authors entering Setup | Toolbar routing in authoring-setup. Update user-doc/install.md. | Check Settings in the host and verify navigation. |
| Marketplace and ZIP users looking for Setup | Align website/content/installation.md and apps/lecturer-plugin/README.md with the toolbar menu. Allow for earlier Marketplace versions that open Setup directly. | Review both entry points and run the website checks. |
| Returning authors and CLI users | Reconcile panel entry steps in user-doc/updates.md, user-doc/command-line.md and user-doc/troubleshooting.md. | Inspect the routes and check links. |
| Authors tagging existing outlines | Inline choices in authoring-ribbons. Update user-doc/first-lecture.md alongside manual entry. | Exercise both modes and check the rendered tutorial and links. |
| Maintainers tracing writes | Extend openspec/system-architecture/runtime.md with the interaction and prepare the owned implementation map addition for integration. | Compare guarded writes, refreshed reads and module checks with the code. |

Use the configured books and docs-check.py. Existing navigation, tag-entry illustrations and independent procedures remain relevant. No new book or page is needed.
