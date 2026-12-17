# Domain model and language assessment

## Assessment

**Reuse existing.** The [Publishing model](../../../specs/suite-foundation/domain-model.md) owns Publication, Current build, Generation, Follow preview, Publish direct output and Publish generation. A faster open still selects the same completed output. A faster export still completes at the established publication boundary. Capture snapshot preserves the existing source and host-session identity. The [App Component specification](../../../specs/interactive-app-components/spec.md) owns per-deck app initialization and per-placement mount behavior.

## Changed meaning and terminology

The proposal applies the existing names and meanings. Opened file versions and cached digest evidence are adapter details. Browser readiness is a measured interaction milestone for the requested Slide. App initialization, placement mounting and inference readiness remain distinct from that milestone.

## Consequences and open questions

The proposed behavior is in the suite foundation delta. Browser tracing determines which work can move across the first usable paint while satisfying the existing App Component contract. The glossary entries, definitions and existing transport and configuration names remain applicable.

## Publication mapping

The maintained model and glossary already cover the terms used by the delta. There is no model companion to publish.
