# Proposal: Render diagrams with Pele

## Why and outcome

A lecturer needs readable diagrams in both outputs of Publish generation. A real flowchart with a subgraph loses a provider behind the database with the previous renderer. The same source in Bermaid 0.6 shows separate nodes. Use its engine for both forms of Mermaid input.

## Scope and acceptance

Keep the original labels, connections and group without overlap in the reported layout. Use local static SVG with visible colours in the Presentation and Document. Ship the JavaScript runtime in the Linux AppImage and prepare it for development. Do not require Node at publication time. Retain Draw.io export through a separately installed desktop program, not the proposed bundled editor. Its modified LGPL library sources were unavailable for redistribution. Keep video conversion external. Do not change Logseq or add a theme control. CSS compatibility, offline installation and stale cache hits are the main risks.

## Owning contexts and architecture

Publishing owns the conversion through the existing NativeProcessor binding. Distribution owns the standalone runtime and its provenance. Authoring remains unchanged. Use the suite-foundation implementation map.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

The suite-distribution/spec.md delta replaces the converter selection in the pending bundle-diagram-converters delta. The render-bermaid-diagrams requirement in suite-foundation/spec.md is unchanged.
