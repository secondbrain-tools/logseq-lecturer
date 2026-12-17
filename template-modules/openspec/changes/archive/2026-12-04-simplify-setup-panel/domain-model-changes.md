# Domain model and language changes: Simplify the Setup panel

## Assessment

| Scope | Disposition | Sources / reason |
| --- | --- | --- |
| Authoring: Install schema (process) | Reuse existing | `openspec/specs/suite-foundation/domain-model.md#install-schema`. Scope, start and completion are unchanged. Preview changes remains read-only, and Install / update completes only after stored schema verification and the installed checkpoint. |
| Authoring: Edit publication (process) | Not affected | The change does not alter field editing. Plugin-local settings remain separate from graph data. |
| Authoring: Setup status (value) | Change required, addition | Not established. Proposed below. |
| Authoring: installed schema fingerprint (value) | Change required, addition | Not established. The existing checkpoint records `phase`, `installedAt`, `lastStep`, `lastError`, `snapshot` and `verifiedCounts` (`apps/logseq-plugin/src/installer.js`). Proposed below. |
| Publishing | Not affected | No contract, schema or stored-value change. |

## Changed meaning and terminology

### Setup status (proposed addition)

Before: not established. Setup showed static text, and an author learned the installation state only by running Preview changes or Verify stored schema.

Proposed meaning: in Authoring, the Setup status is the extension's local assessment of whether Install schema has been completed for the current graph with the current plugin schema. It is derived from the plugin-local installation checkpoint of that graph and the fingerprint of the plugin's schema definitions. It is not a reading of the graph. It is identified by the graph token and has exactly one of these values:

- **Not checked on this device**: no checkpoint exists, or the last checkpoint records a completed removal. The graph may still contain Publisher definitions installed elsewhere.
- **Update available**: the last checkpoint records a completed installation whose fingerprint differs from the current plugin schema fingerprint.
- **Up to date**: the last checkpoint records a completed installation or a successful verification with the current fingerprint.
- **Installation stopped**: the last checkpoint records an installation that started or failed and did not complete.
- **Check needed**: the last checkpoint records a completed installation without a fingerprint. This is the state of every checkpoint written before this change.

Invariants: deriving the status performs no graph query and no write. The status never claims more than the checkpoint records. In particular, "Up to date" means "verified on this device at the recorded time", not a guarantee about later edits by other devices. Changing graphs re-derives the status for the new graph token.

Lifecycle: Install / update moves the status to Installation stopped when it begins writing. The status becomes Up to date only together with the existing installed checkpoint. A successful Verify stored schema records the current fingerprint and moves Check needed or Not checked on this device to Up to date. A failed verification leaves the status unchanged and reports the problems. Uninstall schema moves the status to Not checked on this device.

### Installed schema fingerprint (proposed addition)

A deterministic digest of the plugin's schema definitions (tag and property keys, UUIDs, types, cardinalities and choices) as installed or verified. It is a storage value in the plugin-local checkpoint and not a graph property. Its only purpose is to compare a past installation with the current plugin schema. Tag prefix and display labels are excluded, because they do not decide whether an update is required.

### Labels of existing operations (wording only)

The operation names in the suite foundation remain the process vocabulary. The user interface uses task-oriented labels that map to them as follows:

| Operation (process vocabulary) | User interface label |
| --- | --- |
| Preview changes | "Review and install", "Review and update", "Review changes" |
| Install / update | "Install now", "Update now" (confirmation after a preview) |
| Verify stored schema | "Check installation" |
| Preview changes and Install / update with a new tag prefix | "Review rename", "Rename now" (Maintenance → Rename tag prefix) |
| Hide empty fields only | "Apply hide-empty setting only" |
| Uninstall unused schema | "Remove Publisher from this graph" |

This mapping does not change meaning. Requirements keep the operation names.

## Consequences and open questions

- Affected requirements: the new `authoring-setup` delta uses these terms. Suite foundation requirements are unchanged.
- Code and tests: a pure `deriveSetupStatus` function and a `schemaFingerprint` function, the checkpoint field `schemaFingerprint`, and tests named after these terms.
- Compatibility: the checkpoint gains one optional field. Older plugin versions ignore unknown checkpoint fields, because they spread the stored object (`{ ...plan.old }`). Checkpoints without the field show Check needed. No graph data is affected.
- No open questions. The backup confirmation form (a reminder sentence, decided on 2026-12-01) does not affect the model.

## Publication mapping

| Existing source / inspected basis | Proposed section or change-local draft | Maintained destination |
| --- | --- | --- |
| `openspec/specs/suite-foundation/domain-model.md` § Install schema (at `17fd040`) | § Setup status and § Installed schema fingerprint above | `openspec/specs/suite-foundation/domain-model.md`, new subsections under Authoring after Install schema |
| `openspec/system-architecture/glossary.md` § Authoring | Two rows: Setup status (Value) and Installed schema fingerprint (Value), linked to the sections above | `openspec/system-architecture/glossary.md` § Authoring, alphabetical order |
