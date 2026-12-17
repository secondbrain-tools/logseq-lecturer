# Architectural decisions for optional Generation history

## Assessment

| Choice or existing ADR | Disposition | Reason and status |
| --- | --- | --- |
| Direct publication alongside immutable Generation delivery | New ADR | The Current build becomes the publication authority in direct mode. This changes recovery and Preview consistency boundaries. ADR-suite-010 is proposed. |
| Incremental Current build and Generation projection in ADR-suite-004 | Reuse existing | Keep its file ownership, stable-path and changed-file strategy in both modes. Keep the immutable source and retry behavior for history mode. The proposed decision extends the source and recovery choices for direct mode. |
| Live Preview delivery and readable location decisions in the active overlays | Reuse existing | Preserve existing routes, identity ownership, location allocation and numbered positions. |

## Records and publication mapping

| Inspected basis | Change-local record | Maintained target |
| --- | --- | --- |
| [ADR-suite-004](../../specs/suite-foundation/architecture/ADR-suite-004.md), the [Preview overlay](../accelerate-generation-and-preview/) and [readable paths overlay](../readable-hierarchical-output-paths/) | [ADR-suite-010](architectural-decisions/ADR-suite-010.md) | Publish an approved record to `openspec/specs/suite-foundation/architecture/ADR-suite-010.md`. Link it from the arc42 decision index after the target exists. Preserve the existing records and their statuses. |

## Consistency and unresolved decisions

The directory name and reuse rules are common to both modes. Complete direct publication authorizes a live Preview revision and history publication authorizes a Generation. The exact journal and mode receipt formats are implementation details subject to the recovery probes in the design. Recheck the proposed ADR identity before integration and record the actual acceptance status separately from publication.
