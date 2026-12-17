# Design: Simplify the Setup panel

## Approach and decisions

The Setup panel becomes a status-first view. A pure presentation module derives the Setup status ([domain-model-changes.md](domain-model-changes.md)) from data already held in memory and summarizes Preview changes results. `src/main.js` keeps its role as composition and driving adapter. SchemaInstaller keeps all process behavior. Its only change is an additive checkpoint field. Markup and styling restructure `index.html` and `src/ui.css`. No new host capability, port or graph query is introduced.

Choices settled here:

- **Status source.** The status comes from the plugin-local checkpoint (`SettingsStore`) and `schemaFingerprint(schema)`. This preserves the existing rule that Setup does not read the schema on open (`src/main.js`, `open`). Verify stored schema is the explicit route to refresh it.
- **Fingerprint.** `schemaFingerprint` hashes a canonical JSON projection of `schema.tags` and `schema.properties`: keys, UUIDs, parents, types, cardinalities and choice UUIDs, sorted by key. It uses the existing `src/sha1.js`. Prefix, labels and help text are excluded.
- **Preview retention.** `main.js` keeps one `setupReview` value `{ graph, options }`. An option input event, a graph change or another `schemaOperation` start clears it. A review run counter discards results that arrive after Cancel. "Update now" calls the existing `installer.install` with the same options. The installer still runs its own preflight `plan()` and therefore still rejects conflicts that appeared after the review.
- **Backup reminder.** One sentence next to "Install now"/"Update now", without a checkbox. The user decided this on 2026-12-01.
- **Legacy notice.** It is shown when `migrationPreview` for the current graph reports records with status exact, inherited or review. No new scan is added.
- **Status edge cases.** A checkpoint without `phase` (for example one that holds only Start values) counts as Not checked on this device. An interrupted removal (`phase: 'uninstalling'`) counts as Installation stopped with the step "Remove unused schema". A failed Verify stored schema is held as a session flag per graph (`checkFailedGraph`). It keeps the status and switches the primary action to Review changes, so a damaged installation always has a repair route. Check needed offers Review and update as its secondary action for the same reason.
- **Report rendering.** The user reported repeated database timeouts during updates. Profiling the compiled bundle in the browser fixture showed that each appended report line rewrote the whole operation report (up to 512 KiB) and forced a layout. During one installation this blocked the plugin's main thread for 22–38 s, which also delays the handling of host replies. `coalesce()` in `src/report.js` now limits report rendering to one leading and one trailing render per 100 ms. The report text, its storage and Copy/Save are unchanged. In the same fixture, the longest main-thread task during an installation dropped to about 3.4 s, and the rest is fixture event work. This removes a plugin-side cause of delayed replies. It does not shorten Logseq's own query time.
- **Navigation.** Tabs are Setup, Start values, Appearance (the former Styles section, same element IDs) and Help. Help gains the tag catalogue section and a Diagnostics link. The `inspector` and `diagnostics` sections stay in the DOM. They are selected by `selectTab` without a visible tab, apart from the contextual Selected node tab. Section IDs remain stable for tests and commands.
- **Copy.** The Setup paragraphs about release contents, start values, Block type and exporter dates are removed. Their substance moves to the user guide (see the user documentation plan) or already lives in Start values and Selected node. `startup.js` `SETTINGS` descriptions are shortened to one sentence and refer to "Publisher → Appearance" or "Publisher → Setup → Options".

- **Rename tag prefix.** The prefix input moves from Options to Maintenance → Rename tag prefix and keeps the ID `prefix`. Ordinary reviews use the current prefix (`settings.tagPrefix`). Only Review rename uses the input. `setupReview` records its mode (`update` or `rename`) and options. Confirmation recomputes the options for that mode and compares them. `normalizePrefix` validates the input before any read. `summarizePlan` appends one example (`from → title`) to the renamed-tags line. The confirmation reads "Rename now" when every change is `rename-tag`. The rename runs through the unchanged `SchemaInstaller.install`. Options gets "Review and apply" (`apply-options`), which starts an ordinary review, and its changed indicator covers only the reset and hide-empty options.

## Hexagonal realization

### Show the Setup status (Authoring)

- Driving adapter and application entry point: `open('setup')`, the graph-change handler and a new `renderSetupStatus()` in `apps/logseq-plugin/src/main.js`.
- Domain rules and application implementation: `deriveSetupStatus({ checkpoint, fingerprint, checkFailed })` → `{ kind, title, text, recordedAt, lastStep, primary, secondary }` and `schemaFingerprint(schema)` in a new `apps/logseq-plugin/src/setup-status.js`. The module is pure. It imports only `sha1.js`.
- Outbound ports: none. The checkpoint is already loaded in `SettingsStore`, and the schema is a module constant.
- Driven adapters: `SettingsStore.get(token)` in `src/store.js` (reuse).
- Composition: `main.js` passes `store.get(graph)` and the fingerprint computed once at initialization.
- Source dependency direction: `main.js` → `setup-status.js` → `sha1.js`. `setup-status.js` must not import `api.js`, `installer.js`, `main.js` or DOM modules.
- Runtime flow: open → read token (already known) → derive → render. A missing token renders "Connecting to Logseq…" as today.
- Verification: `tests/setup-status.test.js`, `scripts/architecture-js.mjs` negative controls and `tests/setup-ui-smoke.mjs`.

### Confirm Install / update from a reviewed preview (Authoring)

- Driving adapter: the status card in `index.html` with `setup-primary` and `setup-secondary` (their action follows the derived status), and the review panel with `confirm-install`, `review-again`, `review-verify` and `cancel-review`. Bindings and `runReview`, `runInstall` and `runVerify` live in `main.js`. They replace `preview-install` and `install` as user-facing controls.
- Application implementation: `summarizePlan(plan)` → `{ lines, conflicts, notesLine, empty }` in `setup-status.js`. `lines` contains only non-zero change kinds as author-facing text. `conflicts` contains one sentence per conflict with the visible title and a suggested action. Review handling in `main.js` uses `schemaOperation`.
- Conflict structure: `SchemaInstaller.plan` currently returns conflicts and notes as preformatted strings, for example "Property X: expected …/…; found …". To phrase them without parsing text, `plan()` additionally returns `conflictDetails` and `noteDetails` as `{ kind, title }` entries next to the unchanged strings. Conflict kinds are `tag-title-taken`, `uuid-occupied`, `property-shape`, `node-restriction` and `choice`. Note kinds are `tag-title-kept` and `field-label-kept`. The existing strings stay the full report and keep the installer's preflight error unchanged.
- Outbound ports: existing `SchemaInstaller.preview` and `SchemaInstaller.install` (reuse). The only installer change is recording `state.schemaFingerprint = fingerprint` with the installed checkpoint in `install()`, plus a checkpoint update after a successful `verify()`.
- Driven adapters: `LogseqGateway` and the setup gateway (reuse).
- Composition: `new SchemaInstaller(gateway, schema, store, append, { setupGateway, fingerprint })` in `main.js`.
- Source dependency direction: `installer.js` → `setup-status.js` is not needed. The fingerprint value is injected.
- Runtime flow and failure: Review → `preview` (read-only) → summary. Confirm → `install` with progress in the status area. Failure → the existing checkpoint `failed` and the existing report, then the status becomes Installation stopped. There is no automatic retry and no rollback, as in `suite-foundation`.
- Verification: `tests/installer.test.js` (fingerprint recorded only after stored verification, absent on failure, refreshed by verify), `tests/setup-status.test.js` (summary counts and conflicts) and `tests/setup-ui-smoke.mjs` (review, cancel, option invalidation, conflict, confirm, failed check, slow and expired queries, stopped state).

### Keep options and maintenance secondary (Authoring)

- Driving adapter: `<details id="setup-options">` and `<details id="setup-maintenance">` in `index.html`. Existing controls keep their IDs: `prefix`, `reset-names`, `hide-empty-publisher`, `verify-schema`, `hide-empty-fields`, `visibility-migration`, `preview-uninstall`, `confirm-uninstall`, `uninstall`.
- Application implementation: `optionsDiffer({ prefix, resetNames, hideEmpty })` in `setup-status.js` for the collapsed indicator. The legacy notice is rendered from `migrationPreview` in `main.js`.
- Outbound ports: unchanged bindings.
- Verification: `tests/setup-ui-smoke.mjs`. `tests/ui-smoke.py` and `tests/authoring-ui-smoke.py` are updated for the collapsed sections and keep their migration and uninstall assertions.

### Organize the Publisher panel by author task (Authoring)

- Driving adapters: tab markup in `index.html`, `selectTab`/`open` in `main.js`, and `invoke` in `src/startup.js`.
- Application implementation: a contextual tab flag in `main.js`. `startup.js` keeps `view.selectTab(tab === 'diagnostics' ? 'diagnostics' : 'setup')` for the pre-initialization path.
- Outbound ports: none. The tag catalogue keeps its lazy `renderCatalogue()` on display.
- Verification: `tests/setup-ui-smoke.mjs` (four tabs, Help catalogue, Diagnostics from Help, footer and command, contextual Selected node tab). The Python and Node smokes that clicked the removed Selected node or Diagnostics tabs now use the `publisher-inspect` command or the footer entry.

## Delivery slices and risks

1. Setup status derivation and fingerprint recording (pure module, installer field, tests, architecture control).
2. Status card and guided review/confirmation in Setup.
3. Options and Maintenance grouping, legacy notice and copy reduction.
4. Panel navigation and plugin setting descriptions.
5. User guide and evidence.

Risks: removing the user-facing `preview-install`/`install` buttons breaks smokes that click them. Slice 2 updates those smokes in the same step. Smokes that load archived bundles (`old`/`seed` pages) keep clicking `#install`, because those bundles still have it. The earlier uncommitted edits in `src/main.js` were committed in `60b61ed` before Apply started. Rollback means reverting the plugin build. The additional checkpoint field is ignored by older versions.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `openspec/specs/suite-foundation/architecture/implementation-map.md` row "Install schema / Edit publication" (at `17fd040`) | Append: `setup-status.js` derives Setup status and plan summaries without host I/O. `main.js` composes it with SettingsStore and the injected schema fingerprint. | Same file, same row (integration) | Link and symbol check against the source |
| Same file, JavaScript architecture paragraph | Add `setup-status.js` to the pure presentation set with its negative controls | Same paragraph (integration) | `node scripts/architecture-js.mjs` negative control |
| Same file, Task-oriented Edit publication binding paragraph on compiled smokes | Add `tests/setup-ui-smoke.mjs` to the list of compiled gates run by `scripts/ribbon-smoke.mjs`. Mention that `coalesce()` in `report.js` throttles operation-report rendering. | Same paragraph (integration) | Symbol check |
| Domain model and glossary | See [domain-model-changes.md](domain-model-changes.md#publication-mapping) | As mapped there | Anchor check in the rendered book |
| `apps/logseq-plugin/src/startup.js` `SETTINGS` descriptions | Rewrite to one sentence with new navigation names; keys and defaults unchanged | Same file (Apply) | `tests/startup.test.js` keeps the keys and defaults |

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Status derivation for all five values and their primary actions | Unit: `tests/setup-status.test.js` with checkpoint fixtures (none, installed with matching or other fingerprint, installed without fingerprint, failed, installing, uninstalled) | Pure; no host |
| Fingerprint stability and sensitivity | Unit: same schema with a different prefix/labels → same digest; a changed property type or added choice → different digest | Pure |
| No graph read when Setup opens | Browser smoke `tests/setup-ui-smoke.mjs` with the fixture query counter unchanged across `open('setup')` | Mock SDK |
| Fingerprint recorded only after verified installation | Unit: `tests/installer.test.js`, success, verification failure and write failure paths | Mock gateway |
| Concise preview summary | Unit: `tests/setup-status.test.js` checks only non-zero lines, a condensed notes line, no UUID/type/cardinality text, and one actionable sentence per conflict kind. `tests/installer.test.js` checks that `conflictDetails`/`noteDetails` match the existing strings. | Pure; wording reviewed manually in Logseq |
| Database deadlines during review and update | Unit: `tests/installer.test.js` with mocked timers. A 30-second read-back deadline during Install / update leaves the checkpoint `failed` with the step and the previous fingerprint, so `deriveSetupStatus` yields Installation stopped. A failing preview read leaves the checkpoint unchanged and writes nothing. Browser smoke `tests/setup-ui-smoke.mjs`: a hanging query shows the waiting note after 8 s without a confirmation action. An expired query fails the review without writes. An install whose query expires shows Installation stopped, and a later review completes it. | Mock SDK and timers; real host latency only in the manual check |
| Main-thread blocking during installation | `tests/report.test.js` (coalescing) and the long-task bound in `tests/setup-ui-smoke.mjs` (under 10 s in the fixture; it was 22–38 s before) | Fixture timing; not a measurement of Logseq query time |
| Review, cancel, invalidation, conflict and confirm flow | Browser smoke `tests/setup-ui-smoke.mjs`, added to the required `npm run test:ribbon` gate | Mock SDK; real writes in the next row |
| Real installer against Logseq | Not extended. The fingerprint is a plugin-local store value. `tests/installer.test.js` exercises it through the real `SchemaInstaller` with the memory gateway. The isolated Logseq harness (`tests/e2e`) has no Setup UI test and needs a host download. | Gap: no automated real-host Setup run; covered only by the manual check |
| Setup flow in the real Logseq panel | Manual check in the user's Logseq with the unpacked build: open Setup, review, cancel, confirm and reopen. Record the observations in verification.md. | Inspection, not an automated gate |
| Pure-module dependency rule | `node scripts/architecture-js.mjs` with new negative controls (`import './api.js'`, `export * from './main.js'`, `import('./installer.js')`, `import './store.js'` in `setup-status.js`) | Real production graph |
| Rename tag prefix | Unit: `tests/setup-status.test.js` (rename example, options indicator without prefix). Browser smoke: rename review, Rename now, stable UUID, new current prefix, rejected unchanged/invalid prefix without queries, collision blocks, Options apply while up to date | Mock SDK; real `#` link behavior only in the manual check |
| Navigation and command entry points | `tests/setup-ui-smoke.mjs`, `tests/startup.test.js` | Mock SDK |
| Existing Python UI smokes | Updated for the new controls | Need Python Playwright and archived bundles; not part of CI |
| Whole suite and docs | `npm run check`, `npm test`, `npx --no-install openspec validate --all --strict`, `./scripts/book.sh build`, `docs-check.py --source-only` and the full `docs-check.py` | Render checks do not establish procedure correctness |

## arc42 views

No system-wide view changes. The implementation-map additions are listed in the mapping above and stay protected until integration.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Authors installing for the first time; plugin loaded | `user-doc/README.md` § Install and connect; new Setup markup | Update the last sentence: open Setup, read the status, choose Review and install, check the summary, confirm with Install now. Keep "reload alone does not migrate content". | Labels match `index.html`. Whole-section review. |
| Authors updating; backup available | § Updates (two paragraphs) | Rewrite with Review and update → Update now, the progress statement, Installation stopped → Review changes, and "Not checked on this device". Keep the backup warning first. | Labels match. The progress paragraph still matches Show Install schema progress. |
| Authors maintaining a graph | Removed Setup paragraphs (hide-empty, migration, uninstall) at `17fd040` | Create § Maintain the installation after § Updates. Cover Check installation, Apply hide-empty setting only, Convert legacy visibility values and Remove Publisher from this graph, with the existing warnings: back up first, removal refuses while content uses the tags, disabling the plugin leaves content intact. | No new behavior claims. Each statement traceable to the existing installer or migration code. |
| Authors renaming the tag prefix | `src/installer.js` rename-tag path; Publisher identification by UUID/ident in `apps/publisher/app/logseq/repository.py` | Add a Rename tag prefix bullet to § Maintain the installation, covering what follows the rename and what does not, and a sentence on Options → Review and apply | Labels match `index.html`. The `#` link claim is pending the manual check |
| Authors looking for tools | § Preview and troubleshooting | Add one sentence on the Help, Diagnostics and Appearance locations | Anchor check |
| All readers | `user-doc/SUMMARY.md` | No change; the new section sits inside README.md | `docs-check.py` |
