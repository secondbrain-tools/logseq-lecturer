# ADR-suite-006: Resolve development builds as an explicit pair

Status: Proposed  
Date: 2026-12-02  
Scope: Suite development orchestration

## Context

The plugin can install a schema before Publisher receives a registered runtime extension. An isolated candidate and the default development process can share the same product version while loading different contracts. The coordinated release procedure binds actual artifact bytes, and the development commands currently start components independently.

## Decision

Resolve and verify both sides through the same development orchestration. Use the published baseline by default. Allow an active change's companion inputs only through explicit selection and stage them privately. Identify the verified pair by the bundle fingerprint and the manifest digest actually loaded. Keep the two deployed applications independent.

## Alternatives considered

- Automatically infer the latest active change. Overlapping changes and stale projections make the result dependent on local checkout history.
- Use the product version or bump it for every local build. The number cannot establish which runtime manifest was loaded.
- Endorse the roadmap-specific local activation marker. It depends on ignored state and only covers a single change and one entry point.

## Consequences

An incompatible working tree fails earlier. Developers must select coherent inputs and may need an isolated checkout when concurrent changes diverge. The harness can verify a pair without changing the shipped workflow or writing a Logseq graph.
