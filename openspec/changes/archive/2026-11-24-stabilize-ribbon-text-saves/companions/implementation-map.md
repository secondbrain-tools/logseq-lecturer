# Implementation map

## Boundaries and composition

| Process | Owning boundary | Binding |
| --- | --- | --- |
| Install schema / Edit publication | Authoring | src/main.js composes SchemaInstaller, model, SDK API and settings store; outline/inspector use ribbonModel/ribbonPlacement metadata with shared ribbon groups/details, and shared RibbonSaves → saveOutlineField with injected formatting-context ancestry reads |
| Capture snapshot | Publishing acquisition | app.logseq.gateway → repository → snapshot; authenticated HTTP adapter |
| Plan output | Publishing planning | app.authoring.boundary.validate_model → NativeAdapter → TargetPlanner |
| Publish generation | Publishing application/composition | app.native_processor.NativeProcessor binds renderers, compiler, media and OutputLifecycle |
| Commit generation | Publishing filesystem adapter | GenerationPublisher stages files and atomically replaces current.json |
| Follow preview | Publishing delivery adapter | NativePreviewService and server_registry own private detached sessions |

The Tk GUI and CLI drive the same export pipeline. NativeProcessor remains the explicit existing composition boundary; no service locator or empty wrappers are introduced. app.authoring is consumer normalization within Publishing, not the Authoring deployment context.

## Contextual Edit publication binding

`apps/logseq-plugin/src/formatting-context.js` resolves Slide containment through injected parent reads and selects an own-content field subset without native tag mutation. Ordinary text has no new surface; generic Block fields stay in tagged editing. Display, search, presets, summaries and application saves consume the same subset. Explicit Publisher types keep one existing editor, including Table captions. `outline-fields.js` composes this with typed parsing, graph/session checks, optimistic field checks and read-back. `outline-controls.js` and `main.js` drive the shared save boundary; `formatting-presentation.js` selects view labels/details. `content-context.js` recognizes both fenced text and native Logseq code display metadata. Display reads share `outlineReadSnapshot`; mutation validation uses fresh gateway reads. Native controls remain available on contextual nodes.

Regression coverage includes formatting-context, outline-fields, outline-performance and the compiled slide-context UI smoke. The isolated official Logseq harness exercises native writes and reparenting. Publishing regression `test_slide_context_formatting.py` uses declared synthetic subtree variants through NativeAdapter, full SettingsResolver, TargetPlanner, existing Figure registration, HTML rendering and compiled PDF rendering for native/Markdown table captions and references. No plugin source is imported by Publishing.

## Task-oriented Edit publication binding

`apps/logseq-plugin/config/ribbon.js` and `src/ribbon-model.js` describe task/header/detail placement from supplied schema and model values, without host I/O. `src/ribbon-view.js` renders shared navigation, groups and accessible detail state. `src/outline-controls.js` and the inspector in `src/main.js` compose those descriptors with authoring commit triggers. The same RibbonSaves instance orders both surfaces in main.js. The DOM adapter ribbon-text-input.js submits eligible edited text; the application coordinator passes draft revisions to the injected guarded save and acknowledges verified results. SchemaInstaller and LogseqGateway still provide the graph session and native I/O. Header type selectors retain actual-tag authority. Visibility labels translate existing native enum values without changing packaged defaults or subtree exclusion; Publication restrictions remain inspectable through native recovery. Search, group state and both views share one primary placement. The same pure presentation model supplies default-state captions and equivalent Inherit menu consolidation, preserving stored identities and avoiding a second export resolver. Shared property-help rendering derives numeric ranges and format guidance from existing constraints.

`tests/ribbon-saves.test.js` checks ordering, duplicate requests, revision acknowledgment and failure handling. `tests/ribbon-organization.test.js` checks exhaustive type/field ownership and contextual exclusions. The compiled `scripts/ribbon-smoke.mjs` gate exercises layout, visibility/type/reset, details, drafts, help, faults, performance and contextual formatting; CI and the release build invoke it after building and provisioning Chromium. `tests/e2e/specs/ribbon.spec.mjs` exercises actual typed writes/read-back in isolated Logseq. `tests/e2e/specs/ribbon-profile.spec.mjs` exercises native profile configuration, inspector reference assignment and local override/reset; an explicitly configured installed-wheel leg verifies committed HTML/PDF exports and records when it is not run. Packaged resolver/planner tests retain visibility fallback, template-default, ancestor and Publication behavior, and prove missing/Inherit equivalence for the five consolidated fields.

### Template composition and neutral design

Publishing `NativeProcessor.composition_resolver` binds `TemplateCompositionResolver` with the configured fallback. Fresh defaults in config.py, TemplateDefaults and NativeProcessor select `suite-default`. Explicit request/publication/profile/preset/configuration selections retain existing precedence. `template-modules/templates/suite-default` supplies declared HTML/Typst entrypoints and appearance resources; vendor_artifacts.py produces installed builtin copies. The materializer captures the closure before renderers consume it. Shared palette defaults live in manifest authoring-defaults; profile theme values are translated by SettingsResolver/theme_values. theme.css and theme.typ hold target-local marker/decoration settings.

The existing CapabilityChecker consumes additive suite-default receipts from app.qualifications.load_qualifications. The existing proof_templates.py tool can select the new exact template for real renderer/compiler qualification; normal NativeProcessor export and optional strict hash checks verify receipt consumption.

Native neutral-theme tests, real generated-browser checks and isolated installed-wheel rendering exercise these bindings. Existing architecture graph and negative controls remain required.


## Enforced dependencies

scripts/architecture.py resolves absolute/relative Python imports, aliases, re-exports and literal importlib/__import__ calls against the real app module graph. Core includes canonical planning modules and native identity values. Application includes model boundary, lifecycle and watcher. Composition includes CLI, GUI, UI wiring and NativeProcessor. Other I/O/resource modules are adapters. Core→outward and application→concrete dependencies are rejected unless their exact source/target/rule is in architecture-exceptions.json. Removing an exception's edge requires removing its stale allowance; new edges are not admitted automatically.

The 31 inherited edges document current coupling, owner and removal trigger. In particular contract resource loading and native decoding remain concrete dependencies in portions of planning. This foundation makes those debts visible; it does not claim full hexagonal conformance.

JavaScript uses TypeScript's resolver for production src/config imports, re-exports, require and literal dynamic imports. Pure model/identity/contract modules cannot import host adapters. The pure ribbon presentation subset also rejects imports into views/composition/host adapters; its allowed helpers remain inward and the actual production graph is scanned with direct, re-export and dynamic-import negative controls. Source imports must remain inside the plugin deployment. style-engine and installer are mixed application modules, not falsely classified as pure core.

Negative/valid controls run under npm run test:architecture and npm test. Nonliteral runtime imports, host-injected SDK globals and computed filesystem paths cannot be proven by static resolution; review those when changing affected boundaries. The module graph is a source-dependency check, not an I/O sandbox.

## Contract and qualification ownership

Authoring owns plugin schema and native producer projections. Publishing owns output/lifecycle contracts and packaged runtime projections. Frozen historical contracts and archive fingerprints remain unchanged. candidate.json binds the current plugin build to the new product version; native qualification validates those exact bytes without rewriting historical freezes.

## Required checks

npm run check, npm run migration:check, npm test, strict OpenSpec validation and both book renders are local/CI checks. Release qualification adds installed wheel/AppDir GUI/compiler checks on Ubuntu 22.04/24.04 and the real isolated Logseq 2.0.2 pipeline. GitHub publication stays with the maintainer.
