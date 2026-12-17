# Design: Reserve presentation keys

## Approach and decisions

Keep the existing App entry map and send enabled IDs as separate JSON only for opted-in placements. Use the same escaping as the entry map. Handle reserved events in capture before a Component can stop propagation. Preserve native keyboard operation for text and selection controls. Use the deck's own step operations so fragments remain steps.

## Hexagonal realization

### Publish generation and mount App Components in Publishing

Extend the suite map under App Component placement and mounting. Paths below are relative to apps/lecturer-app/app.

- Desktop and CLI enter NativeProcessor as before. template_architecture/catalog.py TemplateCatalog._load_manifest validates the optional map. template_architecture/models.py ArtifactManifest holds an immutable selection of IDs.
- renderer/composition_static.py staged_composition binds the exact App and Component IDs during placement resolution. Invalid declarations fail at catalog load before commit. No additional storage or port is necessary.
- renderer/resources/runtime/native-runtime.js consumes the generated data, finds the placement through the composed event path and handles keys only inside the host. Suppress default action and further handling on reserved navigation. Release focused opt-ins on Escape. Keep the existing Reveal keyboardCondition for Component-owned keys. Avoid advancing a paused deck or bypassing overview.
- Source dependencies remain inward. Catalog and composition use the existing value type. The browser depends only on generated data, DOM and the bundled Reveal API. No new import, re-export, generated schema or native Authoring changes are required.

## Delivery slices and risks

First verify declarations and export. Then exercise the event path with real button clicks and a consuming handler. Existing declarations default to deck navigation on regeneration. Remove the optional field before rolling back to a reader that rejects additional keys. Older generated outputs retain their bundled behavior. Trusted App code and embedded frames remain outside event isolation guarantees.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| specs/interactive-app-components/spec.md | Merge the delta separately. | openspec/specs/interactive-app-components/spec.md | Retain mounting scenarios and reconcile concurrent demo additions. |
| Version 1 manifest interface | Publish companions/component-keyboard.md separately. | apps/lecturer-app/MODULAR_TEMPLATES.md under Declare a native app component | Exercise the example and check the contracts/README.md anchor. |
| Implementation map | Reconcile the realization above during integration. | openspec/specs/suite-foundation/architecture/implementation-map.md under App Component placement and mounting | Check symbols and wiring against tests. |

Reuse the model and ADR assessments for navigation and definitions.

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| App manifest | tests/native/test_app_components.py checks optional, invalid and mixed declarations. | No independent domain service changes. |
| Generated deck | Playwright tests/e2e/production-specs/app-components.spec.mjs exercises actual exports, native controls, key consumption, opt-in and Escape. | Chromium, in-page only. |
| Dependencies | npm run test:architecture with negative controls, npm run check and npm run migration:check | The Python and plugin scans do not verify DOM dispatch. |
| Documentation | Run both docs-check.py modes and scripts/book.sh build. Validate OpenSpec strictly. | Check rendered guidance separately from the browser procedure. |

## arc42 views

The current handbook includes the same model and decision. Reuse its navigation. No new runtime participant or diagram is needed.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Presenters using generated Slides | Dice task and installation in user-doc/app-components.md | Add concise keyboard guidance to that page and reuse book navigation. | Review the full page, demo overlap, rendered page and Roll procedure. |
| Integrators with a version 1 App | Existing declaration and browser module interface | Stage the contract addition mapped above. | Review example, migration, iframe limitations and preserved links. |
