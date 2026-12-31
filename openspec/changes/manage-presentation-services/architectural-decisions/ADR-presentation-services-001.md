# ADR-presentation-services-001 — Separate service selection, execution authority and instance ownership

Status: Proposed

Date: 2026-12-31

Scope: Publishing

## Context

A Lecture can move between machines. A presenter can install code-server, run a container or already have a dashboard running. A global enabled list can include unrelated tools. A runtime ID alone cannot establish what will run or who may terminate it. A local process handle cannot prove ownership of a container or an existing server.

## Decision

Resolve the selected delivery's captured runtime declarations against local permissions and reviewed profiles. Keep the resulting execution plan private to the authorized opening. Use one application lifecycle with provider-owned handles for a process group, a container or an external attachment. Require ownership evidence for cleanup. Bind the browser to the current healthy destination independently of how that destination was obtained.

## Alternatives considered

A separate start button for each product duplicates authorization, diagnostics and cleanup. Calling Docker through a generic shell script loses the distinction between a finished client and a running container. Recording an executable and host port in Logseq couples a portable Lecture to one machine and gives authored data inappropriate authority.

## Consequences

New applications can reuse the runtime contract. Operators must review changes to executable settings. After interruption the app needs durable, provider-specific evidence and sometimes a visible cleanup warning. A connected external service remains under its operator's control. The desktop and detached server need a consistent profile revision.

## References

See the [service contract](../specs/presentation-services/spec.md), [implementation plan](../design.md) and [existing implementation map](../../../specs/suite-foundation/architecture/implementation-map.md).
