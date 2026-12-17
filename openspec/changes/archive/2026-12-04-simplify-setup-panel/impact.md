# Impact: Simplify the Setup panel

## Reviewed baseline

- Requirements: `openspec/specs/suite-foundation/spec.md` (Install schema, Edit publication, Show Install schema progress) and `openspec/specs/authoring-ribbons/spec.md`. The ribbon spec governs field editing in the outline and inspector, not the Setup panel.
- Model: `openspec/specs/suite-foundation/domain-model.md`, sections Install schema and Edit publication.
- Implementation map: `openspec/specs/suite-foundation/architecture/implementation-map.md`, rows Install schema / Edit publication and the JavaScript architecture rules.
- Code inspected on the working tree based on `17fd040`: `apps/logseq-plugin/index.html` (Setup markup and tabs), `src/main.js` (`open`, `schemaOperation`, install/preview/verify bindings, `setInstallProgress`), `src/installer.js` (`plan`, `install`, per-graph checkpoint fields `phase`, `installedAt`, `lastStep`, `lastError`, `snapshot`, `verifiedCounts`), `src/startup.js` (`SETTINGS`, `invoke` tab mapping) and `scripts/architecture-js.mjs`.
- Active changes: `extend-installer-property-readback` has an integrated Install schema delta and pending acceptance. This change does not modify that requirement. `default-title-slides-to-presentation`, `publish-stable-build-artifacts`, `add-presentation-roadmap` and `accelerate-generation-and-preview` do not touch Setup. The working tree holds uncommitted edits in `src/main.js` and `src/outline-controls.js`. Apply must preserve them.
- Concurrent baseline work: during planning on 2026-12-01, uncommitted integration edits for `publish-stable-build-artifacts` appeared in `openspec/specs/suite-foundation/spec.md`, `domain-model.md`, `architecture/implementation-map.md`, `openspec/system-architecture/glossary.md` and `openspec/catalog.json`. They concern Publish generation, Current build and ADR-suite-004 only. They do not touch Install schema or Authoring entries. Integration of this change must re-read those files and merge after that work.
- Evidence gap: no measurement of how often authors open Setup on a device without a checkpoint. The "Not checked on this device" state is therefore designed defensively.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `authoring-setup` | New owner | Contract delta (ADDED) | Setup status, guided confirmation, secondary options and maintenance, and panel navigation |
| `suite-foundation` | Referenced process owner | Unchanged | Install schema and Show Install schema progress keep their full meaning. Operation names stay the process vocabulary. Progress is still shown in Setup. The retry direction to Preview changes is satisfied by the new review action, which runs Preview changes. |
| `authoring-ribbons` | Neighbouring UI owner | Unchanged | The inspector content (Selected node) keeps its ribbons. Only its tab entry becomes contextual. |
| Logseq plugin settings (`SETTINGS` in `src/startup.js`) | Configuration consumer | Implementation/docs only | Keys and defaults are unchanged. Descriptions referring to "Publisher / Styles" and "Publisher / Setup / Install or update" are rewritten. |
| Command palette, block menu, slash command, page menu, toolbar (`src/startup.js`) | Driving entry points | Implementation only | `invoke('diagnostics')` and `invoke('inspector')` must keep opening their views without a visible tab. |
| Publishing (`apps/publisher`) | Downstream consumer of graph schema | Unchanged | No schema, contract or stored-value change. |

## Boundary assessment

### Derive setup status (Authoring)

- Core owner: Authoring. A new pure function maps the plugin-local installation checkpoint and the current plugin schema fingerprint to a setup status. Create.
- Driving entry point: `open('setup')` and graph-change handling in `src/main.js`. Change.
- Application boundary: `src/main.js` reads the checkpoint through the existing `SettingsStore` and renders the status. Change.
- External capabilities: none at open. The function needs no outbound port, because the checkpoint is already in memory in `SettingsStore`.
- Adapters: `SettingsStore` (`src/store.js`). Reuse.

### Install schema with guided confirmation (Authoring)

- Core owner: Authoring, `SchemaInstaller.plan` and `SchemaInstaller.install`. Reuse. `plan()` additionally returns structured conflict and note details next to its unchanged strings. Change, additive. The installer additionally records the schema fingerprint in the checkpoint after successful stored verification. Change, additive field.
- Driving entry point: the Setup status card in `index.html` and its bindings in `src/main.js`. Change: preview and confirmation become one sequence, and the preview result is kept until options or the graph change.
- Plan summary: a pure function that turns the existing `plan()` result into counts by change kind and blocking conflicts. Create, in the same pure module.
- Ports and adapters: `LogseqGateway` and the setup gateway. Reuse without change.

### Verify stored schema and maintenance (Authoring)

- Reuse `SchemaInstaller.verify`, `configureEmptyDisplay`, `previewUninstall`, `uninstall` and the visibility migration bindings unchanged. A successful verification also refreshes the recorded fingerprint and verification time. Change, additive.
- The visibility migration entry moves under Maintenance. A notice appears only after a read-only check in the current graph found legacy values.

### Navigate the panel (Authoring)

- Driving entry points: tab buttons in `index.html`, `selectTab` and `open` in `src/main.js`, `invoke` in `src/startup.js`. Change.
- No outbound dependency.

## Model, architecture, and documentation effects

- Language: new Authoring term "Setup status" with five values, and the recorded "installed schema fingerprint". User-facing labels map to existing operation names. See [domain-model-changes.md](domain-model-changes.md). Glossary entry in `openspec/system-architecture/glossary.md` (Authoring section) requires a link at integration.
- Implementation map: the Install schema / Edit publication row and the JavaScript architecture rules section in `openspec/specs/suite-foundation/architecture/implementation-map.md` need the new pure module and its negative control at integration. Protected.
- Code and tests: `index.html`, `src/main.js`, `src/installer.js`, `src/startup.js`, `src/ui.css`, a new `src/setup-status.js`, `tests/installer.test.js`, `tests/startup.test.js`, a new `tests/setup-status.test.js`, and the UI smokes that address Setup IDs or tabs: `tests/ui-smoke.py`, `tests/authoring-ui-smoke.py`, `tests/page-defaults-hidden-ui-smoke.py`, `tests/structural-tags-ui-smoke.py`, `tests/native-diagnostics-ui-smoke.py`, `tests/native-authoring-ui-smoke.py`, `tests/defaults-auto-ui-smoke.py`, `tests/ribbon-ui-smoke.mjs`, `tests/design-authoring-ui-smoke.mjs` and `tests/ribbon-layout-ui-smoke.mjs`. `scripts/architecture-js.mjs` receives the new pure module and a negative control.
- Historical documents `apps/logseq-plugin/docs/UPGRADE-*.md`, `README-*-history.md` and `DIAGNOSTICS-0.7.2.md` keep their wording as dated history.
- ADRs: none affected. See [architectural-decisions.md](architectural-decisions.md).

## arc42 impact

No system-wide view changes. The runtime, building-block and deployment views do not describe the Setup panel. The glossary and the implementation map need the additions above at integration. `openspec/system-architecture/implementation-map.md` is a navigation page that links the owned map and needs no edit.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Authors installing the extension for the first time | `user-doc/README.md` § Install and connect: one sentence on Setup | Update: name the status card and the review-then-install sequence. Keep the reload statement. |
| Authors updating the extension | `user-doc/README.md` § Updates: "Preview additive schema changes" and the progress paragraph with **Install / update** and **Preview changes** labels | Update: new labels (Review and update, Update now, Review changes), the stopped-installation status and the "Not checked on this device" case. Keep the backup warning at the action. |
| Authors maintaining a graph (verify, hide empty fields, remove) | No current user-doc section. The texts exist only in Setup paragraphs that this change removes. | Create a short "Maintain the installation" section in `user-doc/README.md` that takes over the removed explanations: hide-empty behavior, legacy visibility conversion and removal blockers. |
| Authors looking for Diagnostics, Tag catalogue or appearance settings | `user-doc/README.md` § Preview and troubleshooting does not name the panel tabs | Update with one sentence: Diagnostics and Tag catalogue are under Help, appearance settings under Appearance. |
| Readers of `defaults.md`, `themes.md`, `presentation-contents.md`, `app-components.md`, `releases.md` | Checked for Setup, Styles tab and Diagnostics references. `app-components.md` and `presentation-contents.md` tell readers to preview and install the schema update in Setup and link to Updates. | No impact. These generic references stay correct, and the procedure detail lives in § Updates. |
