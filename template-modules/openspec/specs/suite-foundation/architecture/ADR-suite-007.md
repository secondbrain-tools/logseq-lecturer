# ADR-suite-007: Include graph-resolved Chapter starts in Slide references

Status: Accepted  
Date: 2026-12-02  
Scope: Suite foundation, Authoring and Publishing

## Context

ADR-suite-005 defines a graph-derived Slide reference used in both the Logseq outline and Publisher diagnostic locations. Presentation contents can now add a Chapter-start slide immediately before a Chapter's own Slides. Users want to locate that position while editing and avoid writing generated information back into Logseq.

The applications can read the same native facts. Publisher also knows external export inputs and computes the actual rendered deck. Those additional inputs include visibility defaults, target filtering, other generated content and Reveal sequence behavior.

## Decision

Use the graph-derived reference decision and eligibility rules in the suite foundation requirement *Number Slides by outline position*. Add an established Chapter-start position to the same S sequence while preserving the original independent applications and read-only behavior. Keep the rendered deck's ordinal in the deck. Continue to make diagnostics understandable through the authored Slide's reference, title and UUID.

This decision supersedes the part of ADR-suite-005 that limits all positions to authored Slides and makes the sequence independent of Chapter-start eligibility. Its decisions on independent graph-based calculation, authored hidden Slides, no graph persistence, shared vectors and diagnostic anchors still apply.

## Alternatives considered

- Keep authored S references and show only a text marker for generated Chapter starts. This preserves current numbering and leaves a Chapter-start position without the requested reference.
- Read the last export's generated-slide map through the preview service. This can supply exact footer numbers for that export. It introduces a dependency on a running service and shows numbers from an older revision until another export.
- Replicate the entire Publisher plan in the plugin. This would require external configuration, output resources and target-specific generation decisions at an Authoring boundary. The deployed applications would be harder to keep compatible.

## Consequences

Changing a Chapter's effective graph-derived eligibility can renumber later authored Slides and Chapter positions. The graph-only calculation can show an unresolved marker and can diverge from the rendered deck. Both deployments must receive equivalent facts and use the same shipped defaults. Future visibility and placement changes require the impact review and parity checks in the suite foundation spec.
