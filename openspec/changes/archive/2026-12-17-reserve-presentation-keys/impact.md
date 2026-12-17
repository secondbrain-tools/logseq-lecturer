# Impact: Reserve presentation keys

## Reviewed baseline

Reviewed the mount requirement and its revisit scenario, ADR-interactive-app-components-001, the suite map under App Component placement and mounting, the add-demo-graph delta, the current dice controls and their browser test. The browser test explicitly expects a focused Roll button to block Right. No VS Code App is present in the built-in catalog.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| interactive-app-components | Publishing supplies and mounts Apps. | Contract delta | Change the mount requirement and add declaration validation. |
| suite-foundation | Authoring supplies placements. Publishing composes the generation. | Reuse | IDs and generation ownership stay stable. |

## Boundary assessment

During Plan output and Publish generation, desktop and CLI reuse NativeProcessor and the composition resolver. Publishing changes TemplateCatalog and ArtifactManifest to interpret the App manifest and staged_composition to supply the validated selection to the browser. The generated runtime uses the existing DOM host and Reveal API. The App module still consumes mountComponent with the same arguments. No new port, graph read or source dependency crosses contexts.

## Model, architecture, and documentation effects

Review suite-foundation/domain-model.md (App Component and Component declaration) and the glossary links. Existing process names, translations, native projection and fallback remain applicable. The version 1 declaration in apps/lecturer-app/MODULAR_TEMPLATES.md gains an optional field. Update native catalog and export tests and the production app-components.spec.mjs. Earlier demo verification describes previous behavior.

## arc42 impact

Reuse the domain-model include, glossary, architectural-decisions index and ADR-interactive-app-components-001. No collaboration or trust boundary changes. Review the suite implementation map at integration.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Presenters using generated Slides | user-doc/app-components.md covers setup and dice controls. | Add navigation and recovery beside the existing usage instructions. Keep the demo tour and book navigation. |
| App developers selecting keys | The manifest section linked from contracts/README.md lists only IDs and entry. | Prepare an extension there. Keep Browser Pane guidance separate because iframe handling stays unchanged. |
