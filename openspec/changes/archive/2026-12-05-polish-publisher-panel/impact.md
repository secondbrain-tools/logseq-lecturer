# Impact

Authoring owns the Publisher panel in `apps/logseq-plugin`. The change is confined to the panel's presentation adapter: `index.html`, `src/ui.css`, `src/main.js`, `src/defaults-ui.js` and `src/report.js`. Graph reads, graph writes, the installer and the gateway are unchanged.

| Area | Impact |
| --- | --- |
| Setup | Results at maintenance actions, guarded Remove and conversion, backup reminder above the confirmation. Status derivation and the review flow are unchanged. |
| Operation report | Collapsed by default with a meaningful summary line. Routine start-up entries are not persisted. Copy and Save remain visible, Clear history moves into the expanded report. |
| Appearance and styles | Headed groups, inline validation, Undo for Restore shipped styles, dirty state, Ctrl/Cmd+Enter to apply. Settings keys and titles are unchanged. |
| Start values | Sticky save bar with status, content types grouped by family, optional filter to fields with a start value, Ctrl/Cmd+S to save. Stored preferences are unchanged. |
| Help and Diagnostics | Author task help, maintainer map in a disclosure, corrected control names, a return action from Diagnostics, build identity in Diagnostics. |
| Tests | Python smoke tests that click Clear history expand the report first. A new Node browser smoke covers the added requirement. |
| Documentation | `user-doc/README.md` panel description is reviewed against the new Help and report behavior. |
