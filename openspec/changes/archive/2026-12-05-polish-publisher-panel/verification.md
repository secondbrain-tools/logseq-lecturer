# Verification

Recorded on 2026-12-05 in the local checkout. This records Apply evidence only; it is not integration, acceptance or release.

## Results

| Check | Result |
| --- | --- |
| `npm test` (apps/logseq-plugin) | 538 passed, 0 failed. Includes two new `tests/report.test.js` cases for routine entries and the summary line. |
| `npm run check` | 141 JavaScript files checked; schema valid. |
| `npm run build` and `npm run check:build` | Bundle rebuilt; release 0.9.0 build `77150bae7e9bb126` verified against 76 input hashes. |
| `tests/panel-polish-ui-smoke.mjs` | 7 of 7 checks passed against the compiled bundle: collapsed report and summary, tab semantics and Diagnostics return, guarded removal with outcomes at the action, conversion guard, style errors with line and column, Undo restore, Escape in fields, unpersisted routine messages, Start values groups, filter and sticky bar. |
| `tests/setup-ui-smoke.mjs` | 14 of 14 checks passed. |
| `tests/ribbon-ui-smoke.mjs`, `inline-save-ui-smoke.mjs`, `slide-context-ui-smoke.mjs`, `outline-header-ui-smoke.mjs` | Passed. A first run of the ribbon smoke failed because `button{display:inline-flex}` changed the forced-colors `::after` indicator of outline tabs in the shared-document fixture; the buttons were returned to inline-block sizing and the smoke passed. |
| `tests/design-authoring-ui-smoke.mjs` | Fails with and without this change on the same media assertion. Pre-existing; not addressed here. |
| Python Playwright smoke tests (`tests/*.py`) | Not run: Python Playwright is not installed in this environment. They wait for "Ready." in the rendered report, which routine entries still show. |
| `impeccable detect` at 1100 px | Only the advisory `flat-type-hierarchy` remains; it reflects Logseq's own text scale. The fallback `low-contrast` finding is resolved. |
| Visual inspection | Setup, Start values, Appearance and Help at 1100 and 390 px in light and dark fallback themes; no horizontal page overflow at 390 px. Real Logseq themes were not checked. |
| `openspec validate polish-publisher-panel --strict` | Valid. |
| `docs-check.py --source-only` | Local documentation sources verified. |
| Protected paths | `openspec/specs/**`, `openspec/catalog.json` and `openspec/system-architecture/**` hashes unchanged from the Apply snapshot. |

## Finding disposition

| Findings | Disposition |
| --- | --- |
| F1, F3, F4, F8, F9, F13, F14, F15, F23, F24, F29 | Implemented. |
| F2, F5, F10, F12, F16, F19, F20, F21, F25, F26, F27, F28 | Implemented. |
| F17, F22 | Partly: mode and value controls were already separate; content types are grouped. Keyboard shortcuts were added; no new slash commands. |
| F6 | Partly: the graph line shows the graph name and the footer the schema version. Toggle titles are kept because the plugin settings page and diagnostics use them; descriptions name the effect. |
| F11 | Partly: the hide-empty-only sentence states how it differs from the Options setting. The baseline keeps both. |
| F7, F18 | Declined: prescribed by the `authoring-setup` baseline. |

## Integration receipt

Requirement sync, authorized by the user on 2026-12-05: the three added requirements were appended unchanged to `openspec/specs/authoring-setup/spec.md`. `openspec validate authoring-setup --strict` reports the spec as valid, `catalog.py scan` reports a valid catalog with no unlisted main specs, `ddd.py check` passes structurally and `docs-check.py --source-only` passes.

No companion publication is required. The domain model, ADRs, contracts and glossary are unchanged by this change, and the catalog already registers `authoring-setup`, so the catalog needs no change.

Archive, authorized by the user on 2026-12-05: the reconciliation review found no dependent consumer to update. The implementation map describes `src/report.js` at a level that remains accurate, so it needs no change. `user-doc/README.md` was delivered during Apply as mapped descriptive documentation, and the glossary defines no new term. `integration.json` records the final merged `authoring-setup` spec and the change inputs; `closure.py check` passed before the archive move.
