# Design: Show schema install progress

## Install schema / Authoring

`apps/logseq-plugin/src/installer.js` emits the phase name, completed phase count and current step through an optional observer passed with the Install / update action. A phase transition records the preceding phase as complete. The application retains all existing graph checks, progress logs and write ordering. The final phase includes verification and the installed checkpoint.

`apps/logseq-plugin/src/main.js` binds the observer and displays its state in a native labeled progress element below the Setup actions in `apps/logseq-plugin/index.html`. Use host theme tokens in `apps/logseq-plugin/src/ui.css`. Announce phase changes and terminal results in a polite status region, with step text readable on demand. A timer shows a wait hint after eight seconds without a phase or step update. Clear that timer on the next update, on settlement, on graph change and on disposal. Browser presentation does not block or retry host requests.

## Publication and reconciliation mapping

| Source | Action | Maintained target | Check |
| --- | --- | --- | --- |
| Suite foundation delta | Merge under separate integration | `openspec/specs/suite-foundation/spec.md` | Review against current Install schema and the active read-back delta. |
| Updates procedure | Explain the progress bar and wait in Apply | `user-doc/README.md#updates` | Check Setup terminology, neighboring guidance, source and rendered links. |
| Imported changed paths | Refresh only affected entries | `docs/migration/destination-changes.json` | Run the migration checker. |

## Verification strategy

Exercise the production installer with an observer and a stalled write or verification. Run the compiled Setup panel through the SDK fixture for a slow phase, success, failure and retry. Inspect light and dark rendering, narrow widths, accessible names and live status. Run the plugin tests, bundle integrity, architecture checks and configured book checks. The revised code uses the existing host adapter without changing its query or mutation contracts.

## Architecture views

The existing implementation map covers the Setup, application and adapter boundaries. No new cross-context dependency or runtime view is needed.
