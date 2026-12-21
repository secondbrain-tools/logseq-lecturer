# Impact of an illustrated user guide

## Reviewed baseline

The review covers checkout `0281fc2`, version 0.10.0, on 17 December 2026. The [book selection](../../../../book-builder.toml), [English book configuration](../../../../book.user-doc.toml), [documentation policy](../../../schemas/ddd+arc42+user-doc/templates/documentation-policy.md), [implementation map](../../../specs/suite-foundation/architecture/implementation-map.md), [glossary](../../../system-architecture/glossary.md) and [contract index](../../../../contracts/README.md) establish the scope.

### What the checkout shows

- The [opening page](../../../../user-doc/README.md) contains 7,394 whitespace-separated words. Its first two installation paragraphs concern upgrades. The first sentence of “First export” compresses the entire Logseq part of the task. The next paragraphs cover publishing, grouping, layout of output folders and history. None of the eight chapters embeds an image.
- [Themes](../../../../user-doc/themes.md) mixes the desktop theme picker, PDF layout and writing a catalog manifest. Four native test modules read its YAML examples directly. Moving the examples would affect automated tests.
- The [Demo manifest](../../../../demo/graph/assets/screenshots/manifest.json) lists 35 PNGs. All 35 files match their hashes and say 0.10.0. Visual inspection found “Publication type” in `app-publish.png`, “Publication” in `plugin-ribbon-publication.png` and schema 19 in `plugin-setup-review.png`. Compare the [current Publish controls](../../../../apps/lecturer-app/app/ui/publish_page.py) and [rename verification](../../rename-publication-to-lecture/verification.md). The Artifacts image has no selected row. The Problems image shows 34 warnings from an older tour. Neither illustrates the proposed reader action.
- The [desktop README](../../../../apps/lecturer-app/README.md#requirements) excludes 2.0.1. The [foundation requirement](../../../specs/suite-foundation/spec.md), [gateway](../../../../apps/lecturer-app/app/logseq/gateway.py) and [gateway tests](../../../../apps/lecturer-app/tests/native/test_gateway.py) admit numeric 2.x versions subject to DB and API checks. The pinned real-host example uses 2.0.2. These are separate claims.
- The guide describes both explicit inspector saves and saving text on focus loss. The [ribbon notes](../../../../apps/lecturer-plugin/docs/RIBBON.md) describe explicit saves. The [text input handler](../../../../apps/lecturer-plugin/src/ribbon-text-input.js) supports saving certain text inputs when leaving via Tab or a pointer action. Test each illustrated control and editor before wording that step. The [proposed automatic refresh order](../../refresh-auto-preview-before-pdf/tasks.md) still has open implementation tasks. Avoid promising that order.

## Owners and consumers

Paths below are relative to `openspec/specs/` unless marked as a pending change. All behavior and contract owners are reused.

| Capability paths | Reader dependency and disposition |
| --- | --- |
| `authoring-setup`, `authoring-ribbons`, `block-type-defaults`, `slide-context-formatting` | Keep Setup background guidance, local overrides, Start values, profile assignment, clear and reset, keyboard access and save warnings. Use the applied changes in `rename-publication-to-lecture`, `remove-publisher-transition`, `simplify-views-and-expand-tones` and `split-figure-captions`. |
| `suite-foundation`, `suite-distribution`, `presentation-selection`, `generation-notices`, `slide-content-fitting`, `media-sizing` | Explain connection, output selection, visibility, recovery and Preview against the checked build. Include the Title Slide fallback from `default-title-slides-to-presentation`. Verify the implemented parts of `accelerate-generation-and-preview` without timing guarantees. |
| `neutral-default-theme`, `document-heading-numbering`, `document-text-columns`, `content-typesetting`, `presentation-contents` | Retain PDF and theme examples and check them against the current catalog and the implemented changes in `refresh-suite-default-slides`, `add-inverse-slide-variant`, `place-logos-in-template-slots` and `ship-fonts-with-themes`. |
| `interactive-app-components`, pending `add-demo-graph/specs/demo-graph` and `add-short-demo-tour/specs/demo-graph` | Distinguish the static first lesson from the optional experiment. Check the current `animate-demo-dice` controls and the independent printed sample. No Demo source or manifest edits are planned. |
| `command-line-automation`, `suite-release-ci`, `suite-distribution` | Preserve command syntax, cleanup cautions, package prerequisites and maintainer authority. Keep package status subject to actual qualification. |

## Boundary assessment

Use the [existing bindings](../../../specs/suite-foundation/architecture/implementation-map.md#boundaries-and-composition) and [language assessment](domain-model-changes.md). In Authoring, the toolbar and editors enter through `apps/lecturer-plugin/src/main.js`, which binds SchemaInstaller and the save controls to the Logseq API and settings store. In Publishing, the desktop UiCalls and CLI composition use NativeGateway for authenticated graph reads. NativeProcessor binds validation, TargetPlanner, the two publication paths and their renderers. NativePreviewService serves completed output. ProblemList presents located diagnostics. The plugin producer projection and the packaged app contract remain the interchange point. These existing processes supply the evidence for the instructions. No application entry point, port, adapter, composition, source dependency or generated interface changes.

## Model, architecture and documentation effects

The [design map](design.md#page-plan) covers the entire user book and its direct consumers. No model, configuration key, API, alias, decision record, translation, catalog or glossary entry changes. No arc42 view describes a changed relationship. Reuse its glossary and implementation map. Keep active changes and archived evidence with their original owners.

## User documentation impact

First-time authors need a route that works before they understand the settings. Experienced authors need a safe update route and direct answers about missing content. Presenters need to distinguish a generated file from what Preview currently displays. People preparing reusable designs, scripts and releases need stable, precise examples. The page plan separates these needs without sending a beginner through repository setup for the optional tour.
