# Architectural decisions: rename-to-logseq-lecturer

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| One-time rewrite of the native identity (plugin ID, API keys, UUID namespace) in the authoring contract | No ADR required | The user decided on 2026-12-05 that this is a one-time rename of an unpublished product and needs no ADR. The contract files are rewritten in place before the first publication; no extension revises an identity, so the chain structure and ADR-suite-011 stay as they are. Rationale and procedure are in `design.md` (One-time contract rewrite). |
| ADR-suite-011 (versioned extensions) | Reuse existing | Unchanged. It governs every revision after the rename. |
| ADR-suite-009 (readable artifact locations by identity metadata) | Reuse existing | Ownership records keep working; the Publisher-named owner file is read as a fallback (design). |
| ADR-suite-001 (monorepo with owned deployment boundaries) | Reuse existing | Folder rename changes paths, not boundaries. |
| Migrate from Publisher as a plugin process | No ADR required | Follows the existing Install schema / Setup pattern; behavior is in the `authoring-setup` delta. |
| Settings adoption, runtime aliases, folder and package names | No ADR required | Reversible implementation details in design. |

## Records and publication mapping

No new or superseded records. Maintained ADRs keep their text and status. Path
references to `apps/publisher` and `apps/logseq-plugin` inside accepted ADRs are
historical and stay; the implementation map carries the current paths.

## Consistency and unresolved decisions

- The one-time rewrite is consistent with ADR-suite-011 because the rewritten chain
  has the same layers, order and operations, and no layer changes an identity
  established by an earlier one.
- The host-API probe (design) may change the removal step, not this assessment.
