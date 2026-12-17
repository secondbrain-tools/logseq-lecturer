## Transition rows removed (pending integration)

This companion is a draft for reconciliation with the implementation and verification evidence; it is not a published implementation map.

Edits to `openspec/specs/suite-foundation/architecture/implementation-map.md`, table "Boundaries and composition":

1. Remove the row "Migrate from Publisher".
2. In the row "Capture snapshot (native identity)", remove the sentence "`app.logseq.snapshot` raises `PUBLISHER_GRAPH_NOT_MIGRATED` through `app.transition.publisher_graph`." The row then reads:

   | Capture snapshot (native identity) | Publishing acquisition | `app.logseq.native_identity` (core) derives every plugin property and class ident; a literal-ident rule in `scripts/architecture.py` rejects idents elsewhere. |

3. Remove the row "Publishing transition".

No other row names a transition module. After integration, a search of the file for `transition` finds only slide transitions, if any.
