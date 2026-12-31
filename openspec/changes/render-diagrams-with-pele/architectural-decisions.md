# Proposed decision: Run the Bermaid engine locally

## Status and scope

Proposed for integration with the pending private converter decision in bundle-diagram-converters. It replaces that proposal's Mermaid and Draw.io choices, retaining its FFmpeg and release boundaries.

## Context and decision

The earlier native renderer overlaps nodes in a grouped flowchart. The older beautiful-mermaid renderer loses the label of a forward reference in the same example. Use the same Pele version as Bermaid 0.6.0, supplied as a reviewed wheel resource with a private QuickJS-NG executable in Linux distributions. A browser or system Node dependency is not necessary to compute layout. Keep execution outside the application process. Do not execute diagram content as code.

Keep Draw.io Desktop external. The public editor snapshot contains a compiled libavoid module without its modified sources. The runtime also requires separate codec redistribution evidence. Do not ship the editor or download it on development startup. A local Draw.io installation keeps the existing export path without distributing those components. Reconsider bundling only with complete redistribution materials.

## Publication mapping

Incorporate the decision in the proposed suite-distribution amendment to ADR-suite-002 from bundle-diagram-converters, not as a second independent converter decision. Preserve all unaffected provisions. Reconcile the decision list and the suite-foundation implementation map during authorized integration.

## Consequences

The wheel needs an external qjs command. QuickJS compatibility, static colour resolution, cache identity, distribution bytes and attributions must be checked on updates. Exact Logseq fonts and every custom theme are not promised. Reconsider the binding if upstream starts requiring browser-only APIs.
