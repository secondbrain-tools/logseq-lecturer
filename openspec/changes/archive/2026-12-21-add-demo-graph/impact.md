# Impact of adding a Demo graph

## Reviewed baseline

- Checkout: `e59e825` on 2026-12-12, plus the active changes listed below as far as they are implemented in that tree.
- Specs: `openspec/specs/interactive-app-components/spec.md` (all requirements), `openspec/specs/suite-distribution/spec.md` (*Distribute the reviewed public catalog*, *Compose built-in and custom template catalogs explicitly*), `openspec/specs/command-line-automation/spec.md` (*Generate Publications from the command line*, Check).
- Model and decisions: `openspec/specs/suite-foundation/domain-model.md`; ADR-interactive-app-components-001 (app-owned module interface, inline in the deck); ADR-suite-003 (catalog roots); ADR-suite-014 (shared application boundary and command contract).
- Implementation map: `openspec/specs/suite-foundation/architecture/implementation-map.md` § App Component placement and mounting, § Command-line automation, § Required checks.
- Active changes that this plan depends on or touches:
  - `remove-internal-template-catalog` (7 of 7 tasks, not integrated): its delta removes *Supply native components for the local LLM and ANN App Presets*, and its proposal states that `template-modules/` holds exactly the built-ins that the app ships. This plan relies on both.
  - `refine-content-ribbons`, `refresh-desktop-appearance`, `add-dark-colour-scheme`, `add-tray-icon`, `adopt-lecturer-logo`, `show-generation-progress` (all tasks done, not integrated): the screenshots show their implemented state.
  - `default-title-slides-to-presentation` (0 of 5 tasks): changes one ribbon label (proposal, U6).
- Code and tools inspected: `template-modules/**/manifest.yaml`; `apps/lecturer-app/builtin-public-inventory.json`; `apps/lecturer-app/scripts/migration/vendor_artifacts.py`; `scripts/builtin_inventory.py`; `scripts/suite.py`; `apps/lecturer-app/app/renderer/resources/runtime/native-runtime.js` (component start and mount); `apps/lecturer-app/MODULAR_TEMPLATES.md` § Declare a native app component; `apps/lecturer-app/tests/native/test_neutral_theme.py` (`test_public_checkout_root_resolves_without_local_artifacts`); `apps/lecturer-app/tests/native/test_app_components.py`; `apps/lecturer-app/tests/fixtures/catalog/apps/fixture-explainer/`; `apps/lecturer-app/tests/e2e/` (`runtime.mjs` `withHost`, `host.mjs`, `native-schema.mjs`, `native-media.mjs`, `production-specs/pipeline-native.spec.mjs`, `production-specs/app-components.spec.mjs`); `apps/lecturer-plugin/tests/e2e/` (`runtime.mjs`, `ribbon-ui.mjs`, `specs/ribbon.spec.mjs`); `apps/lecturer-app/tests/native/test_publish_page.py` (`_window`); `apps/lecturer-plugin/docs/authoring-contract.json` and `apps/lecturer-app/app/contracts/`.
- Evidence gaps: the unknowns U1 to U5 of the proposal. The Logseq connector of the planning session was not reachable, so no live graph was inspected.

## Owners and consumers

| Use case / owner | Driving entry point | Application boundary | Ports and adapters | Disposition |
| --- | --- | --- | --- | --- |
| Build the Demo graph / suite foundation (development tooling) | New command `npm run demo:graph` | None in the product. The tool calls Install schema through the plugin's Setup and Edit publication through Logseq's plugin editing API, as the end-to-end harnesses do. | Reuse: `withHost`, `initializeGraph`, `call` of `apps/lecturer-app/tests/e2e`; reuse or extend `nativeValue` and `seedNativeAssets`. | Create: tool and source. Product code unchanged. |
| Generate the demo Publications / Publishing | New command `npm run demo:generate`, which runs `python -m app … generate` | `app.application.generation.generate` through `app.cli` | Existing Logseq gateway and renderers | Reuse, unchanged |
| Start an App and mount its occurrences / Reveal browser runtime | Generated Presentation | `native-runtime.js` (`startApp`, `updateAppComponents`) | New app-owned module `template-modules/apps/lecturer-demo/app/include.js` behind the existing `initializeApp` and `mountComponent` interface | Create: artifact files. Runtime unchanged. |
| Distribute the reviewed public catalog / suite distribution | `npm run build`, `scripts/builtin_inventory.py` | `apps/lecturer-app/builtin-public-inventory.json` and `app/builtin_artifacts/` | `vendor_artifacts.py` | Change: inventory entries and the vendored copy for the new App. Contract unchanged. |
| Capture demo screenshots / suite foundation (development tooling) | New command `npm run demo:screenshots` | None in the product | Playwright on the isolated Logseq; the Tk window staged as in `test_publish_page.py`; Playwright Chromium on the Preview | Create: tool |

Consumers:

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `interactive-app-components` | Owner of the App Component contract | Contract delta | ADDED *Supply the built-in demonstration App*. |
| `demo-graph` | New owner | Contract delta | New capability, four requirements. |
| `suite-distribution` | Owner of the public inventory rule | Implementation only | New inventory entries follow the existing rule; the release gate keeps rejecting unapproved files. |
| `command-line-automation` | Provides `generate` and `check` | Unchanged | The demo uses the commands as specified. |
| `authoring-setup`, `authoring-ribbons` | Provide Install schema and the ribbons | Unchanged | The demo uses and shows them; it changes neither. |
| `suite-release-ci` | Release packages | Unchanged | No release artifact is added (D4). The demo tooling is not packaged. |
| `slide-content-fitting`, `media-sizing`, `presentation-contents`, `document-heading-numbering`, `neutral-default-theme`, `slide-context-formatting`, `presentation-selection` | Features shown in the demo | Unchanged | Used as specified. |

Tests and files that change with the App:

- `apps/lecturer-app/tests/native/test_neutral_theme.py`: unchanged. `test_public_checkout_root_resolves_without_local_artifacts` requires the same manifests in `template-modules/` and `app/builtin_artifacts/`; it passes only after the inventory and the vendored copy contain the App.
- `apps/lecturer-app/tests/native/test_app_components.py`: gains one export case for `lecturer-demo`.
- `apps/lecturer-app/tests/e2e/production-specs/app-components.spec.mjs`: this spec still expects the removed LLM and ANN Apps while its fixture now returns the stand-in Apps. This change rewrites its mounting and shared-state checks for `lecturer-demo`. It is not in the list that `scripts/release.py native` runs; Apply records which command runs it.

Reported, not changed: the scenarios "Initialize the shared LLM app before opening a demo" and "Revisit one of two ANN placements" of *Mount independent component occurrences in the native Reveal deck* and the scenario of *Author an App Component placement* name Apps that are no longer in the repository. `remove-internal-template-catalog` keeps them as examples of the external catalog. Rewording them is a separate decision.

## Boundary assessment

The Demo graph adds no core and no port. Its tools are driving clients of existing entry points and live outside the two product packages: the app's wheel contains `app/**` only, and the plugin ZIP is built from a fixed file list in `scripts/suite.py`, so neither can pick up `demo/`. The tools may import the end-to-end harness modules, which are development-only as well.

The App is browser code that the Reveal runtime loads through the existing contract. It needs no outbound capability: no network, no storage, no other App. Its state logic is a pure module with an injected random function, so that it is testable without a browser.

No cross-context contract changes. The Demo graph source uses the field keys of the exported authoring contract, which is the published projection from Authoring to Publishing.

## Model, architecture, and documentation effects

- Domain model: one proposed term, **Demo graph**, owned by the new capability. Authoring and Publishing meanings are reused (see [domain-model-changes.md](domain-model-changes.md)).
- Requirements: new `demo-graph`; one ADDED requirement in `interactive-app-components`.
- Implementation map (protected, published at integration): § App Component placement and mounting names the built-in App and its tests; a new § Demo graph names the tools and commands; § Required checks names the demo checks. Drafts are in the design's publication mapping.
- ADR: one new record, ADR-suite-017 (see [architectural-decisions.md](architectural-decisions.md)).
- Catalog (protected): a new entry for `demo-graph` at integration.
- Reference documentation outside the protected tree: `apps/lecturer-app/MODULAR_TEMPLATES.md` § Declare a native app component still uses `llm-explainer` as its only example; it gains a pointer to the built-in App.
- Configuration and API references: none change. No setting, command or contract key is added to the product.

## arc42 impact

- `openspec/system-architecture/building-blocks.md`: one short paragraph that names the Demo graph source, its tools and the built-in demonstration App as development and catalog content outside the two product packages.
- `openspec/system-architecture/glossary.md`: one entry **Demo graph** that links to the owning spec. The link target exists only after integration, so the entry is part of the handoff.
- `openspec/system-architecture/architectural-decisions.md` (index): one link to ADR-suite-017 after its publication.
- No other view changes: context, runtime and deployment views do not change, because the product's runtime behaviour does not change.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| New authors who want to see a complete example; prerequisites are a checkout, Node.js, uv and a display. | No page. `user-doc/README.md` § First export describes the steps without an example. | Create `user-doc/demo.md` (tutorial) and add it to `user-doc/SUMMARY.md` after the user guide. Link it from `user-doc/README.md` § First export. |
| Authors who place an App Component. | `user-doc/app-components.md` lists only Apps of the separate catalog and says "Enable the local catalog … to use the LLM or ANN App Preset". | Update: add the built-in `lecturer-demo` with its three Component IDs as the example that works without a separate catalog. Review the whole page; keep the rows of the separate catalog, which `remove-internal-template-catalog` left in place. |
| Authors of a custom App. | `apps/lecturer-app/MODULAR_TEMPLATES.md` § Declare a native app component. | Update: point to `template-modules/apps/lecturer-demo` as a complete small example. |
| Contributors. | Root `README.md` § Development and § Documentation. | Update: name the four demo commands and link the Demo graph source. |
| Readers of `user-doc/themes.md`. | The page still describes designs of the separate catalog. | No action in this change; reported as an overlap with `remove-internal-template-catalog`. |
