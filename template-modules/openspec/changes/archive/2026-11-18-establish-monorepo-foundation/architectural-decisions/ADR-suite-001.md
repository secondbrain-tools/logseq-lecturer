# ADR-suite-001: Snapshot monorepo with owned deployment boundaries

Status: Accepted
Date: 2026-11-18
Scope: Suite

## Context

The current native Publisher worktree differs from main. The plugin has local producer/documentation changes. The requested migration must preserve those inputs and existing runtime independence.

## Decision

Adopt a clean snapshot monorepo with explicit import hashes and retain the original repositories as historical sources. Keep Python and JavaScript deployment packages independent, sharing owned data contracts. Authority: the user selected this strategy and requested implementation of the complete plan.

## Alternatives considered

Import both Git histories: retains commit ancestry but increases migration complexity and carries unrelated historical structure. Keep separate repositories: preserves existing setup but retains sibling-path and release coordination problems.

## Consequences

One reviewed component pair and CI surface. Historical commit ancestry remains in the original repositories; import-manifest.json provides exact source provenance. Existing source dependency violations are individually recorded and ratcheted rather than claimed eliminated.
