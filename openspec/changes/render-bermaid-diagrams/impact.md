# Impact: Render Bermaid diagrams

## Reviewed baseline

The suite-foundation Capture snapshot and plan output requirement, its implementation map and model, slide-context-formatting, media-sizing and generation-notices already cover captured inputs, controls and output differences. The [Bermaid reader](https://github.com/hdansou/logseq-bermaid/blob/393d5be8a84f9f709d270ba4bb852d5763b40025/src/macro.ts) joins direct children. Its numeric argument is preview width. The [Mermaid plugin](https://github.com/benjypng/logseq-mermaid-plugin) also uses a UUID suffix and a scale argument.

## Owners and consumers

Authoring's inspector and outline share content hints. Publishing's desktop, automatic generation and CLI share NativeProcessor. Only suite-foundation needs a delta. Existing HTML and Typst media consumers, caption settings and packaged projections in apps/lecturer-app/app/contracts remain compatible. No schema writes or settings keys are needed.

## Boundary assessment

Reuse the implementation map's Edit lecture, Plan output and publication entry points. Extend the local media adapter for an optional executable. Keep source selection inside planning, not the converter. Check lecture plans without converting. The plugin and the app continue to exchange native data only.

## Model, architecture, and documentation effects

No public API, maintained definition, ADR or glossary changes are needed. Reconcile the additional converter binding in the implementation map at integration.

## arc42 impact

The runtime view's editing and shared generation paths still apply. The adapter detail belongs in the map, not a second view.

## User documentation impact

The media page covers formatting; troubleshooting covers tools. Neither provides a source format reference. Add one navigable reference and link both existing procedures to it.
