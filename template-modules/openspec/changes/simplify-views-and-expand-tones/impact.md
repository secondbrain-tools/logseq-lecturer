# Impact: Simplify Views and expand Tones

## Reviewed baseline

The suite-foundation implementation map, contracts/README.md and the plugin's design-schema.js distinguish native identities from packaged consumer definitions. NativeAdapter currently warns and skips retired choices. The demo excludes three retired tags. No private graph was inspected.

## Owners and consumers

| Process and owner | Entry, boundary and external capability | Effect |
| --- | --- | --- |
| Install schema, Authoring | Setup in main.js drives SchemaInstaller through the injected Logseq SDK and settings store. | Revise the fingerprint and installable definitions. Preserve existing identities and values. |
| Edit publication, Authoring | Outline and inspector use ribbon-model.js, ribbon-view.js and guarded native saves. | Replace swatches, update validation, defaults, help, search and presets. |
| Plan output, Publishing | NativeProcessor binds NativeAdapter and TargetPlanner to the packaged projection and graph snapshot. | Consume the revised contract, distinguish old inputs from unknown corruption and preserve target precedence. |
| Publish direct output and Publish generation, Publishing | NativeProcessor supplies PresentationRenderer and DocumentRenderer with captured resources and the compiler. | Package and render the same icons in HTML and Typst. Reuse staging and publication boundaries. |

## Boundary assessment

Authoring supplies versioned definitions. Publishing consumes data through its own decoder. A build step distributes static art to both adapters. Neither core imports the other package. Existing SDK, resource and compiler ports suffice. No deployment or graph mutation is part of planning.

## Model, architecture, and documentation effects

Clarify Tone and View in the Authoring model and link the glossary. Reconcile the full control requirement after refine-content-ribbons and the surface requirement after refresh-suite-default-slides. The latter is an active addition absent from the integrated baseline. Merge it before this modification or compose both during integration. Preserve declare-theme-tokens, add-dark-colour-scheme and add-inverse-slide-variant behaviour. Review remove-publisher-transition and retire-image-text-fields for compatible projection ordering.

## arc42 impact

The building blocks remain valid. Update the owned implementation map and model includes through integration. No new runtime process or deployment view is required.

## User documentation impact

Authors need the new control, the upgrade consequences and examples across both outputs. Theme authors need the palette fallback and symbol ownership. The design maps the affected pages and checks.
