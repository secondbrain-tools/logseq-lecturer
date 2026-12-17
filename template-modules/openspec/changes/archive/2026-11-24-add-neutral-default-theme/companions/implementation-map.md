# Implementation map

## Boundaries and composition

| Process | Owning boundary | Binding |
| --- | --- | --- |
| Install schema / Edit publication | Authoring | src/main.js composes SchemaInstaller, model, SDK API and settings store |
| Capture snapshot | Publishing acquisition | app.logseq.gateway → repository → snapshot; authenticated HTTP adapter |
| Plan output | Publishing planning | app.authoring.boundary.validate_model → NativeAdapter → TargetPlanner |
| Publish generation | Publishing application/composition | app.native_processor.NativeProcessor binds renderers, compiler, media and OutputLifecycle |
| Commit generation | Publishing filesystem adapter | GenerationPublisher stages files and atomically replaces current.json |
| Follow preview | Publishing delivery adapter | NativePreviewService and server_registry own private detached sessions |

The Tk GUI and CLI drive the same export pipeline. NativeProcessor remains the explicit existing composition boundary; no service locator or empty wrappers are introduced. app.authoring is consumer normalization within Publishing, not the Authoring deployment context.

### Template composition and neutral design

Publishing `NativeProcessor.composition_resolver` binds `TemplateCompositionResolver` with the configured fallback. Fresh defaults in config.py, TemplateDefaults and NativeProcessor select `suite-default`. Explicit request/publication/profile/preset/configuration selections retain existing precedence. `template-modules/templates/suite-default` supplies declared HTML/Typst entrypoints and appearance resources; vendor_artifacts.py produces installed builtin copies. The materializer captures the closure before renderers consume it. Shared palette defaults live in manifest authoring-defaults; profile theme values are translated by SettingsResolver/theme_values. theme.css and theme.typ hold target-local marker/decoration settings.

The existing CapabilityChecker consumes additive suite-default receipts from app.qualifications.load_qualifications. The existing proof_templates.py tool can select the new exact template for real renderer/compiler qualification; normal NativeProcessor export and optional strict hash checks verify receipt consumption.

Native neutral-theme tests, real generated-browser checks and isolated installed-wheel rendering exercise these bindings. Existing architecture graph and negative controls remain required.

## Enforced dependencies

scripts/architecture.py resolves absolute/relative Python imports, aliases, re-exports and literal importlib/__import__ calls against the real app module graph. Core includes canonical planning modules and native identity values. Application includes model boundary, lifecycle and watcher. Composition includes CLI, GUI, UI wiring and NativeProcessor. Other I/O/resource modules are adapters. Core→outward and application→concrete dependencies are rejected unless their exact source/target/rule is in architecture-exceptions.json. Removing an exception's edge requires removing its stale allowance; new edges are not admitted automatically.

The 31 inherited edges document current coupling, owner and removal trigger. In particular contract resource loading and native decoding remain concrete dependencies in portions of planning. This foundation makes those debts visible; it does not claim full hexagonal conformance.

JavaScript uses TypeScript's resolver for production src/config imports, re-exports, require and literal dynamic imports. Pure model/identity/contract modules cannot import host adapters. Source imports must remain inside the plugin deployment. style-engine and installer are mixed application modules, not falsely classified as pure core.

Negative/valid controls run under npm run test:architecture and npm test. Nonliteral runtime imports, host-injected SDK globals and computed filesystem paths cannot be proven by static resolution; review those when changing affected boundaries. The module graph is a source-dependency check, not an I/O sandbox.

## Contract and qualification ownership

Authoring owns plugin schema and native producer projections. Publishing owns output/lifecycle contracts and packaged runtime projections. Frozen historical contracts and archive fingerprints remain unchanged. candidate.json binds the current plugin build to the new product version; native qualification validates those exact bytes without rewriting historical freezes.

## Required checks

npm run check, npm run migration:check, npm test, strict OpenSpec validation and both book renders are local/CI checks. Release qualification adds installed wheel/AppDir GUI/compiler checks on Ubuntu 22.04/24.04 and the real isolated Logseq 2.0.2 pipeline. GitHub publication stays with the maintainer.
