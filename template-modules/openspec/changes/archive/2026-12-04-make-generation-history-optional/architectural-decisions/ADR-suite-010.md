# ADR-suite-010 Stage and install direct exports with optional Generation history

**Status** Proposed. The request makes history opt-in and asks for direct creation and updates by default. Acceptance and maintained publication are pending.

## Context

[ADR-suite-004](../../../specs/suite-foundation/architecture/ADR-suite-004.md) projects completed Generations into stable directories. This provides a complete immutable source for Preview and recovery and writes another representation for filesystem users. The default workflow needs the readable build and live Preview. Users may still want retained Generations and their pinned links.

## Decision

Use the shared staging and target validation process in both modes. In direct mode install changed files in the reserved Current build with a recovery journal and activate a completed revision for Preview after installation. Keep one live publication selection per output scope and Publication. Commit immutable Generations and project them to the Current build when history is enabled. Continue resolving retained pins through the existing Generation store when authors change modes.

## Alternatives

- Keep immutable Generations in both modes and immediately collect earlier versions when history is off. This preserves a simple immutable read path and still requires the Generation store and Current build projection for every export.
- Install a complete sibling directory and switch a directory reference. This introduces filesystem and path semantics that vary across supported hosts. Whole-directory replacement would also need to preserve user-owned files and matching files in existing builds.
- Install changed files directly after staging with a recoverable publication boundary. This reuses existing paths and unchanged-file handling and requires the direct Preview reader to verify resources against the selected revision.

## Consequences

Direct mode requires temporary space for staged output and recovery. Preview receives a completed revision, and resource delivery verifies the bytes it serves. Independent filesystem readers can observe per-file installation. Each published PDF replacement is a complete file. An interrupted install is subject to recovery before later Preview delivery or another attempted install. Previously retained Generations remain subject to the established history retention rules.

The [lifecycle requirement delta](../specs/suite-foundation/spec.md), [implementation map](../../../specs/suite-foundation/architecture/implementation-map.md) and [design verification](../design.md#verification-strategy) describe the behavior, ownership and recovery evidence.
