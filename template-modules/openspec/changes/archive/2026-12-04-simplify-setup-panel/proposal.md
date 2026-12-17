# Proposal: Simplify the Setup panel

## Why and outcome

The Setup tab of the Logseq extension is the entry point for the Authoring process Install schema ([suite-foundation domain model](../../specs/suite-foundation/domain-model.md#install-schema)). The tab currently shows every operation at once. Four equally weighted buttons (Preview changes, Install / update, Verify stored schema, Hide empty fields only) appear together with about six explanatory paragraphs. One paragraph is a release note, and several use internal terms such as UUID, cardinality and exporter support. The legacy visibility migration is always shown. The panel also has seven tabs. Diagnostics, the build identity and the tag catalogue sit beside everyday tasks. An author who opens Setup therefore has to work out which action applies to the current graph.

The outcome is a Setup panel that states the installation status of the current graph first and offers exactly one recommended next action. Install schema runs as a guided sequence: Preview changes, a plain-language summary and then an explicit confirmation. Options, maintenance operations and removal remain available but are collapsed by default. Explanatory text is limited to short statements at the point of action. Background information moves to the user guide. The panel navigation is reduced to the author's tasks.

The beneficiaries are authors who install or update the extension, and maintainers who support them. The interactive mockup reviewed in the planning conversation on 2026-12-01 is the visual basis. It is evidence of the intended direction, not an accepted specification.

## Scope and acceptance

Acceptance examples:

- An author opens Setup in a graph whose local installation record matches the current plugin schema. Setup shows "Up to date", the date of the last verified installation and no primary install action. Opening Setup issues no graph query.
- An author opens Setup after upgrading the plugin. Setup shows "Update available" and one primary action. That action runs Preview changes. The author sees a summary with counts, such as 12 new tags and 3 renamed fields, and the statement that existing content is not modified. The graph changes only after the author confirms with "Update now".
- Preview changes reports a conflict. Setup lists the blocking items and offers no confirmation action.
- An author changes the tag prefix after a preview. The previous preview is invalidated, and confirmation requires a new preview.
- An installation stops at a step. Setup shows "Installation stopped" with the last step and offers a review of changes as its primary action. This follows the existing recovery guidance in Show Install schema progress.
- The panel offers Setup, Start values, Appearance and Help as tabs. The commands "Publisher: diagnostics" and "Publisher: edit selected node" still open their views.

Non-goals:

- No change to installer phases, query deadlines, write order, verification, schema identities or stored values. Install schema and Show Install schema progress remain governed by the suite foundation requirements.
- No change to the behavior of the visibility migration or Uninstall schema, including the typed UNINSTALL confirmation and the migration backup acknowledgment.
- No automatic graph scan when Setup opens. No automatic installation.
- No restructuring of the Start values, Appearance or Selected node contents beyond their placement in the navigation.
- Plugin settings in Logseq's own settings dialog keep their keys and defaults. Only their descriptions are shortened and their references to renamed tabs are updated.

Compatibility limits: the installation record is plugin-local and is not synchronized with the graph. A graph installed on another device or from another plugin folder therefore appears as "Not checked on this device" rather than "Not installed". Setup offers Preview changes in that case and does not claim that the graph is empty.

## Owning contexts and architecture

Authoring owns Install schema and the extension panel. The change reuses the bindings in the [suite foundation implementation map](../../specs/suite-foundation/architecture/implementation-map.md): `src/main.js` composes SchemaInstaller, the settings store and the panel. The setup status is derived by a new pure presentation module without host I/O. It follows the existing pure presentation rules in `scripts/architecture-js.mjs`. Publishing is not affected.

## Capabilities

### New Capabilities

- `authoring-setup`: presentation of the Install schema entry point and the extension panel navigation. It covers the setup status, the guided confirmation, secondary options and maintenance, and task-based navigation. It references the suite foundation for Install schema behavior and does not restate it.

### Modified Capabilities

None. The suite foundation requirements Install schema and Show Install schema progress remain valid unchanged. Their operation names (Install / update, Preview changes, Verify stored schema) remain the process vocabulary. The changed button labels are mapped to them in the domain model assessment.

## Decisions and risks

- Setup status is derived from the existing plugin-local installation checkpoint plus a recorded schema fingerprint. Earlier checkpoints have no fingerprint and therefore show "Check needed" until the next successful installation or verification. This avoids a graph read when Setup opens. That read is avoided on purpose today, as the comment in `src/main.js` `open()` shows.
- Rename tag prefix: the user asked on 2026-12-02 for a prefix rename under Maintenance. The installer already renames tag titles with stable UUIDs when the prefix changes. Tag assignments and links in a DB graph refer to the tag entity, and Publisher finds tags by UUID and ident (`apps/publisher/app/logseq/repository.py`), so both follow a rename. Text that only mentions an old title does not follow it. That `#` links in block text follow the rename in the user's real graph is still to be confirmed in the manual check. Moving the prefix out of Options also closes a gap: an option changed while the status is Up to date previously had no action to apply it.
- Preview changes remains a mandatory first step before Install / update. The user agreed on 2026-12-02, on the condition that the preview is understandable and concise. The `authoring-setup` delta therefore sets explicit limits on the summary.
- Database timeouts: the user reported on 2026-12-02 that updates have repeatedly run into database query timeouts. The guided sequence runs the preflight read twice, once for the review and once inside Install / update, because the installer must not trust an earlier read. This increases the number of slow queries an update can meet. The change therefore specifies waiting, failed-review and stopped-update presentation and tests them with simulated deadlines. The deadlines themselves remain governed by Install schema in `suite-foundation` (`extend-installer-property-readback`). Reducing the read volume of the installer is not in scope. If timeouts persist on real graphs, it needs its own change.
- The interactive mockup used a mandatory backup checkbox before confirmation. The user decided on 2026-12-01 to use a one-line backup reminder at the confirmation action instead. A checkbox on every routine update adds friction without enforcing a backup. The existing visibility migration keeps its checkbox.
- Renaming the Styles tab to Appearance and moving Tag catalogue and Diagnostics under Help changes user-visible labels. The current user guide and the plugin setting descriptions are updated. Historical upgrade notes in `apps/logseq-plugin/docs/` keep their wording.
- Several UI smoke tests address Setup element IDs and tabs. They must be updated with the change, not weakened.
