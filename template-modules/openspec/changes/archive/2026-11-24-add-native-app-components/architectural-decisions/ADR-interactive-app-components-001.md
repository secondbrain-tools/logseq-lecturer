# ADR-interactive-app-components-001: Mount selected app components in the Publisher deck

Status: Proposed
Date: 2026-11-23
Scope: Publishing app composition and Reveal runtime

## Context

The native export already captures selected artifacts and initializes one
Reveal deck. The local interactive apps currently depend on legacy hosts and
deck initialization assumptions. A placement needs a durable representation
in the native graph and an interface that remains usable as app frameworks
and Themes change.

## Decision

Use native typed placements and an app-owned, versioned module interface.
Publisher resolves the declaration from the selected catalog, controls the
host and its visibility, and supplies the existing deck. The selected app
module owns interaction inside that host. The graph supplies identifiers and
static content. Executable code comes from the selected and captured app
resources. This proposal records the implementation direction from the
discussion of LLM Grundlagen.

## Alternatives considered

- Restore legacy role and slot discovery. This couples authored text,
  template DOM and app bootstrap and leaves placement ownership ambiguous
  when names repeat.
- Require browser Custom Elements for every app. Custom elements can use
  the proposed interface, while a mandate would require rewriting existing
  Preact demos to achieve the same placement behavior.
- Use Browser Pane for every interactive view. An iframe remains useful for
  independent URL-based applications. The bundled demos need slide context
  and lifecycle access inside the Publisher deck.

## Consequences

App packages remain independently implementable. Publisher owns lifecycle
compatibility and can report missing components while planning a generation.
An in-page app module runs with the privileges of other selected app code in
that deck. Reusable component support inherits the existing catalog trust
boundary. Apps designed for isolation continue to use the separate Browser
Pane contract.

## References

- [Feature requirements](../specs/interactive-app-components/spec.md)
- [Design and implementation mapping](../design.md)
- [Accepted suite deployment decision](../../../../specs/suite-foundation/architecture/ADR-suite-001.md)
