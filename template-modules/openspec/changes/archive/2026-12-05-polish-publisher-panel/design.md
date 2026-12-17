# Design

## Presentation adapter

All changes stay in the panel's presentation adapter. `main.js` remains the composition root for the panel; graph access goes through the existing `LogseqGateway`, `SchemaInstaller` and `DefaultSettings` services.

| Concern | Binding |
| --- | --- |
| Outcomes at actions | `bind(id, fn, event, resultId)` routes success text and failures to a `.action-result` element beside the action. `schemaOperation` recomputes guarded controls after it re-enables controls. |
| Guarded actions | `updateGuards()` enables `#uninstall` only for the exact word and `#apply-visibility` only with a current-graph preview and the backup acknowledgment. The installer keeps its own guard. |
| Operation report | `OperationReport.routine(message)` renders a message without persisting it. `summaryLine(text)` returns the latest non-routine entry; both live in `src/report.js` and have unit tests. |
| Appearance | Headed groups in `index.html`. Restore keeps the previous configuration in memory for Undo. JSON parse errors are mapped to line and column. Dirty state and Ctrl/Cmd+Enter on the editor. |
| Start values | `DefaultsUI` groups content types by the family before the first dot, offers a filter to fields with a start value and saves on Ctrl/Cmd+S. The action bar is sticky. |
| Navigation | `role=tablist`, `role=tab`, `aria-selected`, `aria-controls`, arrow and Home/End keys. Diagnostics has "Back" to the previous tab. |
| Copy | One outcome sentence per control. Remaining guarantees stay word for word inside a "How this works" disclosure. Help leads with author tasks and the catalogue. |

## Verification and publication mapping

| Basis and audience | Target or check |
| --- | --- |
| Authors using the panel | Review `user-doc/README.md` sections on Setup maintenance and Help. |
| Report helpers | `tests/report.test.js` for routine entries and summaries. |
| Panel behavior | New `tests/panel-polish-ui-smoke.mjs` against the compiled bundle; existing `tests/setup-ui-smoke.mjs`. |
| Build and contracts | `npm test`, `npm run check`, `npm run check:build`; `openspec validate polish-publisher-panel --strict`. |
| Visual | Screenshots of each tab at 1100 and 390 px in light and dark fallback themes. |
