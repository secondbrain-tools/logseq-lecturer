# Implementation map

## Boundaries and composition

| Process | Owning boundary | Binding |
| --- | --- | --- |
| Install schema / Edit lecture | Authoring | `src/main.js` routes native changes through `refreshScope` to the outline, styles and authoring controller. It composes SchemaInstaller, model, SDK API and settings store; outline/inspector use ribbonModel/ribbonPlacement metadata with shared ribbon groups/details, and outlineModel and shared RibbonSaves → saveOutlineField with injected formatting-context ancestry reads; src/setup-status.js derives Setup status, schema fingerprint and plan summaries without host I/O, and main.js composes it with the settings store and injects the fingerprint into SchemaInstaller |
| Capture snapshot | Publishing acquisition | Desktop `app.ui.ui_calls.UiCalls` and the command line (`app.cli.composition.connect`) compose `app.logseq.gateway.NativeGateway` with an authenticated `Endpoint` and `http_transport`. `NativeGateway.connect` checks the reported host version, DB capability, graph identity and required native reads before establishing the session used by the repository and snapshot acquisition. |
| Plan output | Publishing planning | app.authoring.boundary.validate_model → NativeAdapter → TargetPlanner |
| Publish direct output / Publish generation | Publishing application and composition | `app.native_processor.NativeProcessor` selects `DirectPublisher` or the existing `GenerationPublisher` staging path for `OutputLifecycle` and binds shared renderers and compiler. |
| Commit generation | Publishing filesystem adapter | GenerationPublisher stages files and atomically replaces current.json |
| Follow preview | Publishing delivery adapter | `NativePreviewService` and the detached server read completed direct builds through `GenerationPublisher.published` and immutable pins through Generation lookup. `RuntimeSessionService` binds sessions to the selected Presentation. |
| Report problems | Publishing delivery adapters | `app.authoring.boundary.locate_all` (composing `app.authoring.source_location.SourceLocator` with `NativeAdapter.kind`) and `NativeProcessor._located` attach Source locations. `app.authoring.diagnostic_text.describe` renders English text. `app.ui.problem_list.ProblemList`, composed in `app.gui` with `webbrowser.open`, the Tk clipboard and `UiCalls.logseq_graph_name`, presents the text, and `app.cli.commands.generate` adds `problems` to the `cli-v1` result of `generate` and `check`. |
| Migrate from Publisher | Authoring (temporary transition) | `src/transition/publisher-migration-view.js`, composed in `src/main.js`, drives `src/transition/publisher-migration.js` (detection, review, migrate, verify, removal) over the transition block of `src/api.js`; `src/transition/publisher-migration-plan.js` plans without host I/O, and `src/transition/publisher-identity.js` supplies the Publisher identity. `scripts/architecture-js.mjs` allows only these importers. |
| Capture snapshot (native identity) | Publishing acquisition | `app.logseq.native_identity` (core) derives every plugin property and class ident; a literal-ident rule in `scripts/architecture.py` rejects idents elsewhere. `app.logseq.snapshot` raises `PUBLISHER_GRAPH_NOT_MIGRATED` through `app.transition.publisher_graph`. |
| Publishing transition | Publishing composition (temporary transition) | `app.transition.publisher_settings` (called by `app.gui` and `app.cli`), `app.transition.publisher_output` (`app.artifacts.locations`, `app.artifacts.retention`), `app.transition.publisher_templates` (`app.renderer.template_shell`) and `runtime/publisher-aliases.js` (staged by `app.renderer.runtime`). `scripts/architecture.py` names the only allowed importers. |

The Tk GUI and CLI drive the same export pipeline. NativeProcessor remains the explicit existing composition boundary; no service locator or empty wrappers are introduced. app.authoring is consumer normalization within Publishing, not the Authoring deployment context.

### Current-build publication

Desktop `app.ui.ui_calls.UiCalls` resolves the selected Output Directory. The command line resolves `--output-dir`, then the settings (`app.application.settings.Settings.effective`). Both build the request with `app.application.generation` and call `NativeProcessor.export`. Watch-triggered exports from the desktop and from `logseq-lecturer watch` use the same path. `NativeProcessor` composes `OutputLifecycle`, `GenerationPublisher`, `CurrentBuildWriter` and the selected direct staging adapter. With an Explicit build location it binds `app.artifacts.current_build.ExplicitBuildWriter`, which claims the destination before `publisher.begin`, installs a flat layout and keeps its state under `.lecturer`. It passes native ancestry to the layout allocators. `ArtifactLocations` maps Generation identities to validated readable and legacy locations. `CurrentBuildWriter` assigns the stable build path and maps the public PDF name from the Lecture title.

`GenerationStage.commit` validates the immutable closure and publishes its pointer. `GenerationPublisher.reconcile_build` repairs missing stable files from that closure. `DirectStage.commit` validates requested output and installs it through the writer's recovery journal. `published.read_direct` interprets the completed build state. Desktop opening, detached startup, Artifact actions and Preview consume the mode-aware reader. The executable dependency graph rejects concrete writer, location and direct publisher imports from the application lifecycle. Filesystem, resource delivery, installed CLI and desktop checks exercise the bound adapters.

### Automatic capture and publication

`app.gui` supplies `app.logseq.change_notice.listen` to `AutoGenerator`. Its `PageMonitor` accepts eligible paired observations from the plugin for the selected graph and Lecture. A delivery gap requires reconciliation. Independent polling still checks membership and dependencies. `TemplateMonitor` tracks design resources separately so an outline edit can reuse unchanged templates while `TargetSnapshotBuilder` resolves the current Slide sequence.

`UiCalls.automatic_session` claims the selected Lectures at the artifact root and supplies `UiCalls.generate_automatic` to the worker. The desktop reads the watcher intervals through `app.application.settings`. `NativeProcessor.export` pins a local session with `NativeGateway.export_reads`. Manual Generate checks the live graph before accepting each Lecture's output. Auto Generate relies on the monitors for host identity and keeps local session, cancellation and job checks in the worker.

`PageMonitor._notice` combines pending observations within a session. `_wait_for_poll` retains the independent poll and `_accept` checks the observed selection before applying results. `DependencyProbe.capture_rows` supplies the current native evidence. `AutoGenerator` uses `_EditBurst.superseded` to space attempts after repeated interruptions before fresh slides become available. The deadline runs from the preceding start. A later debounce deadline still applies.

In `app/gui.py`, `PresentationApp._start_export_worker` provides the Generate and Preview workers with a per-run queue for progress and completion. Tk drains it in order. Even a reused build can call the final graph check under the publication lock. Reporting that step leaves the worker free to release the lock while the desktop checks available actions.

### Ordered automatic publication

The desktop worker in `AutoGenerator._run` uses the session described above. `UiCalls.generate_automatic` passes a completion callback through `app.application.generation.generate` to `NativeProcessor.export`. Only a request for both enabled targets with that callback takes the ordered path. Manual Generate and CLI export omit the callback.

`NativeProcessor._export` resolves the Presentation first. `_publish_prepared` calls `OutputLifecycle.publish` with the selected publication adapter. If the Document is already fresh, the run ends. Otherwise the callback records the Presentation result and `UiCalls._refresh_outputs` wakes Preview before refreshing the artifact entry. The worker can defer Document preparation and reuse verified inputs. If the previous Document cannot be retained, the processor retries both targets together under the same job checks.

`GenerationPublisher._begin_locked` checks the first job against the current control record, the host session and cancellation before reserving the Document job. This also applies when the first job reused a Presentation whose manifest identifies an older job. Each publication checks its own authority at commit. A failed Document compilation leaves the first result available.

`test_ui_pipeline.py` checks notification order and verification scope. `test_automatic_publication.py` and `test_generation_publisher.py` cover no-op results, failure, repair and supersession. The browser cases in `preview-status.spec.mjs` use `tests/e2e/auto_preview.py` to pause compilation, check the visible slide and previous PDF, then release Typst and verify that the PDF changes without another frame navigation.

### Preview delivery

The desktop can request a Presentation through `UiCalls.generate_for_preview`. The desktop and detached launch paths use `app.presentation.opening` and `NativePreviewService`. `UiCalls._refresh_outputs` wakes the in-process service through `notify_commit` after a successful result. Each listener resolves the completed output again. Periodic checks also cover detached delivery and missed notifications. The application lifecycle has no dependency on the HTTP service.

`NativePreviewService.open_publication` verifies the selected HTML entrypoint. The service binds the client to declared files and computes `_resource_set_digest` without the entrypoint. `_open_resource` and `_verify_resource` check the authorized file. Direct Output checks the Current build under the Lecture lock. Generation History resolves immutable files and renews view leases for live and pinned views. ADR-suite-008 explains the addressing decision.

The live shell in `app.presentation.native_preview.SHELL` captures the source before Reveal modifies it. `patchText` checks the delivery path and Lecture identity. `textChanges` compares the previous and incoming documents and checks the affected block bodies against the live deck. On a match, `LecturerSession.rebind` selects the new delivery before the shell applies text edits and requests layout. `showFrame` falls back to navigation when these checks fail. Pinned views skip this update path.

The native tests in `test_watcher.py`, `test_gateway.py`, `test_generation_notices.py`, `test_generation_publisher.py`, `test_current_build.py` and `test_preview.py` exercise these adapters. The production browser tests in `preview-status.spec.mjs` exercise delivery and navigation. The architecture checks below cover dependency direction and negative controls.

### Verified file reuse

During Publish direct output and Publish generation, `UiCalls.processor` binds shared bounded `VerifiedFiles` evidence to fresh `NativeProcessor` instances. `GenerationPublisher.validate_target` and `CurrentBuildWriter` compare opened file versions before reusing prior digest checks. The processor supplies `GenerationPublisher.verify_cache_object` to `TemplateMaterializer` to reuse evidence for immutable cache objects. Installed regular files have independent backing. `OutputLifecycle` still calls the publication adapter and owns the target and job decisions. Strict verification uses the digest path.

### Rendering and design inputs

`PresentationRenderer.render` bundles supported captured table styles in order while leaving the source resources available. The [App Component placement and mounting binding](#app-component-placement-and-mounting) describes the generated Reveal runtime’s startup and lifecycle.

During Capture snapshot, `SnapshotAcquirer` reads Logo blocks directly under the selected Design profile and records their rows, assets and dependencies.

## Refresh during Edit lecture

In `apps/lecturer-plugin/src/main.js` the SDK change handler forwards the optional change notice independently of the local refresh decision. `refreshScope` in `src/refresh-scope.js` classifies the transaction using native data and known definitions. Unknown shapes trigger rediscovery. `OutlineControls.dataChanged` invalidates affected models and dependent views. `src/outline-snapshot.js` shares covered reads while the graph and dependencies remain current. A move with a tagged parent still requires confirmation. `StyleController.dataChanged` skips unrelated work and checks the style projection when needed. A graph change resets the controllers and the change feed.

`OutlineControls.scheduleDOM` handles changes to visible hosts separately. Scrolling can defer discovery for ordinary windows. Active controls and pending edits keep their refresh path. Passive refresh leaves native focus, input and indentation to Logseq. Explicit edits still use the guarded save path below.

## Contextual Edit lecture binding

`apps/lecturer-plugin/src/formatting-context.js` resolves Slide containment through injected parent reads and selects an own-content field subset without native tag mutation. Ordinary text has no new surface; generic Block fields stay in tagged editing. Display, search, presets, summaries and application saves consume the same subset. Explicit Lecturer types keep one existing editor, including Table captions. `outline-fields.js` composes this with typed parsing, graph/session checks, optimistic field checks and read-back. `outline-controls.js` and `main.js` drive the shared save boundary; `formatting-presentation.js` selects view labels/details. `content-context.js` recognizes both fenced text and native Logseq code display metadata. Display reads share `outlineReadSnapshot`; mutation validation uses fresh gateway reads. Native controls remain available on contextual nodes.

Regression coverage includes formatting-context, outline-fields, outline-performance and the compiled slide-context UI smoke. The isolated official Logseq harness exercises native writes and reparenting. Publishing regression `test_slide_context_formatting.py` uses declared synthetic subtree variants through NativeAdapter, full SettingsResolver, TargetPlanner, existing Figure registration, HTML rendering and compiled PDF rendering for native/Markdown table captions and references. No plugin source is imported by Publishing.

## Task-oriented Edit lecture binding

`apps/lecturer-plugin/config/ribbon.js` and `src/ribbon-model.js` describe task/header/detail placement, group order, the row and column arrangement of each tab (`RIBBON_ROWS`, `ribbonArrangement`), output targets, input width classes (`ribbonFieldSize`) and the control form of each choice (`ribbonControl`, `ribbonOutputsControl`, `ribbonFallback`) from supplied schema and model values, without host I/O. Retired fields get no placement; `ribbonRetiredValues` lists the retired values that an element still stores. `src/ribbon-linking.js` derives the linked or split state of Layout, View, Tone and Bullets from stored values and returns linked edits, Linear in document and Join as ordered write lists of existing fields; it performs no writes itself. A presentation-only layout (`PRESENTATION_ONLY_LAYOUTS`) without a shared value is reported as the linked value (`presentationOnly`), and `linearControl` renders Linear in document fixed on for it. `src/ribbon-view.js` renders shared navigation with the More tabs overflow, rows of groups with inline titles and a column, accessible detail state, the toggle with its state mark, segmented control, gallery, swatch row, alignment grid, Outputs toggles, output marks, link tools and the read-only retired-value notice (`retiredValuesNotice`), and commits only through a callback that its caller supplies. The notice offers no action. `src/outline-controls.js` and the inspector in `src/main.js` compose those descriptors with authoring commit triggers; the outline shows a referenced Design profile by its title and opens the inspector's reference editing through `openInspector`: the outline submits an activation, or a write list in order, through its guarded save; the inspector keeps a hidden canonical select per choice, stages the activation as a draft and commits it with Save, and submits Join as sequential guarded saves through the shared RibbonSaves instance. `completeLength` in `src/authoring-contract.js` completes a plain-number length to `em` in both commit paths before validation. The same RibbonSaves instance orders both surfaces in main.js. The DOM adapter ribbon-text-input.js submits eligible edited text; the application coordinator passes draft revisions to the injected guarded save and acknowledges verified results. SchemaInstaller and LogseqGateway still provide the graph session and native I/O. Header type selectors retain actual-tag authority. Visibility labels translate existing native enum values without changing packaged defaults or subtree exclusion; Lecture restrictions remain inspectable through native recovery. Search, group state and both views share one primary placement. The same pure presentation model supplies default-state captions and equivalent Inherit menu consolidation, preserving stored identities and avoiding a second export resolver. Shared property-help rendering derives numeric ranges and format guidance from existing constraints; its document-level manager anchors help on labels, on symbol controls and their options (name stage after half a second only for controls without visible text, full help after two seconds), on group titles and on touch long presses, without graph access. `placePropertyHelp` prefers the space below and keeps the popover clear of the control, its field label, its group title and the tab bar. `coalesce()` in `src/report.js` throttles operation-report rendering during schema operations.

`tests/ribbon-saves.test.js` checks ordering, duplicate requests, revision acknowledgment and failure handling. `tests/ribbon-organization.test.js` checks exhaustive type/field ownership and contextual exclusions. `tests/ribbon-linking.test.js` checks link states, linked edits, Join plans and the presentation-only layouts; `tests/ribbon-controls.test.js` checks control forms, fallbacks and length completion. The compiled `scripts/ribbon-smoke.mjs` gate exercises layout (rows, the Align column and its reflow, the separation rule, sizes, the tab overflow, focus modality, help placement, the retired-value notice and the Lecture controls in `tests/ribbon-layout-ui-smoke.mjs`), visibility/type/reset, details, drafts, help stages, faults, control forms and linked settings (`tests/ribbon-controls-ui-smoke.mjs`), performance and contextual formatting including media size rows and caption placement, and the Setup flow in `tests/setup-ui-smoke.mjs`; CI and the release build invoke it after building and provisioning Chromium. `tests/e2e/specs/ribbon.spec.mjs` exercises actual typed writes/read-back in isolated Logseq through the visible control forms (helper `tests/e2e/ribbon-ui.mjs`, which reaches tabs in the More tabs menu through `openTab`). `tests/e2e/specs/ribbon-publication.spec.mjs` writes and reads back Outputs, Date, Structure and Columns, and checks that a stored No outputs and a stored retired value are disclosed without a write. `tests/e2e/specs/readme-procedures.spec.mjs` follows the user guide procedures for Lecture settings and media sizes in its own profile and reads every result back from the native DB. `tests/e2e/specs/ribbon-profile.spec.mjs` exercises native profile configuration, inspector reference assignment and local override/reset; an explicitly configured installed-wheel leg verifies committed HTML/PDF exports and records when it is not run. Packaged resolver/planner tests retain visibility fallback, template-default, ancestor and Lecture behavior, and prove missing/Inherit equivalence for the five consolidated fields.

### Presentation roadmap and Chapter contents bindings

During Edit lecture, the outline and inspector share the Contents ribbon model and guarded native writes. `config/editor-schema.js` declares the ten optional fields and `config/authoring-semantics.js` defines their target, activation and default scopes. The two groups use the shared single-line editor to save and reset headings. The Schema Installer uses existing native property and choice identity and read-back. The generated producer projections and packaged additive revision are the data boundary.

During Plan output, `NativeProcessor` binds `TargetSnapshotBuilder` to the native repository and asset reader. NativeAdapter reads the active versioned fields. SettingsResolver no longer reads the retired Chapter overview values, so Chapter-start presence follows the Chapter-start mode only. It resolves the effective Slide transition for new standalone and automatic contents. The TargetPlanner filters by output and routes notes before `plan_contents` derives both lists from visible occurrence anchors, resolves headings and suppression, and plans placed Contents blocks; an automatic Chapter-start slide takes no image and no automatic chapter-local list is generated. The target snapshot uses that result for required asset discovery and repeats the generated-content planning after capture.

During export, `NativeProcessor` supplies the captured native/template resources and the completed plan to `PresentationRenderer`. `GeneratedContent` renders the ordered list sections, using the planned heading for the visible text and navigation name. PresentationRenderer applies the planned transition and the standard Slide Theme classification to mode-selected generated sections. The packaged native CSS arranges the lists within the available content width. The Reveal runtime uses the planned occurrence anchor for navigation and preserves browser history for contents jumps. DocumentRenderer continues on the legacy document record shape. The selected publication adapter owns completion.

The verification paths are the compiled ribbon layout smoke, the isolated Logseq presentation-contents procedure with the installed Logseq Lecturer, the native presentation-contents, retired-input and target snapshot tests, and the Lecturer presentation-templates browser suite. The Python and JavaScript production dependency scans and their negative controls cover these bindings. There is no new source dependency between applications, host port, rendering-to-catalog dependency or architecture exception.

### Template composition and neutral design

Publishing `NativeProcessor.composition_resolver` binds `TemplateCompositionResolver` with the configured fallback. Fresh defaults in config.py, TemplateDefaults and NativeProcessor select `suite-default`. Explicit request/Lecture/profile/preset/configuration selections retain existing precedence. `template-modules/templates/suite-default` supplies declared HTML/Typst entrypoints and appearance resources; vendor_artifacts.py produces installed builtin copies. The materializer captures the closure before renderers consume it. Shared palette defaults live in manifest authoring-defaults; profile theme values are translated by SettingsResolver/theme_values. theme.css and theme.typ hold target-local marker/decoration settings.

Native neutral-theme tests, real generated-browser checks and isolated installed-wheel rendering exercise these bindings. Existing architecture graph and negative controls remain required.

A Template declares Theme tokens in its manifest. `TemplateCompositionResolver` resolves them along the Theme chain, and `SettingsResolver.theme` applies the Design profile’s Theme extensions.

`app.authoring.dates` formats a generated or fixed date in the resolved Date format. A Template receives the formatted text in `metadata.date` and the ISO form in `metadata.dateIso`.

A Template lists its Slide variants in `slide-variants`. `PresentationRenderer` writes each Slide’s variant and the light or dark scheme determined by `app.authoring.styling.is_dark`.

`app.authoring.footer` resolves placeholders in Lecture footer fields, and `PresentationRenderer` passes the three resolved texts to the Template.

Templates and Themes declare font families in their manifests. `NativeProcessor` reads the files through the compiler boundary and passes the available families to both renderers and the compiler.

`DocumentRenderer` uses the body font, text size and page margin declared in the Template’s Document tokens.

`app.authoring.logos` selects each slot’s logo from the Design profile’s Logo blocks, image tokens and the Theme logo resource.

### Document heading numbering

Edit lecture uses the existing schema installer and guarded ribbon saves for the
optional Lecture and Design profile field. The Document tab places the field in
Headings. Publishing reads the additive packaged authoring projection through
NativeRepository and NativeDecoder. SettingsResolver applies the field only to the
document target. TargetSnapshotBuilder uses TargetPlanner and plan_contents to
attach labels to visible occurrence anchors. NativeProcessor binds the Typst
renderer and compiler. DocumentRenderer and GeneratedContent reuse the plan labels
for headings and contents entries while retaining their existing reference targets.

The compiled ribbon layout smoke exercises native SDK fixture save and read-back
and checks narrow outline and inspector fit. The document renderer tests cover
real PDF compilation and native graph acquisition through the production export
entry point with a host transport fixture.

## Select presentations binding

Publishing's desktop picker drives `NativeSelection.refresh(include_page_ancestry=True)` through `PresentationApp._load_selection` and the session-aware `BackgroundLoader`. `NativeRepository.discover` batches parent and containing-page references through `NativeGateway.query`. It normalizes the page path to UUID/title pairs and recognizes the qualified host's built-in Library root by UUID.

`group_presentations` builds the searchable branches from eligible Lecture keys and their resolved paths. `CheckList` renders collapsible branches and emits leaf keys. `PresentationApp` records them in AppState, and `UiCalls.selected_keys` hands them to existing generation and watcher paths.

The command line refreshes the same `NativeSelection` and calls `app.application.selection`: `list_publications`, `group_by_parent` (via `group_presentations`), `list_groups`, `resolve_reference`, `keys_for_parent` and `group_keys`. The resolved keys enter the same generation path as `UiCalls.selected_keys`.

The Python architecture checker classifies `app.logseq.presentation_selection` as application logic. The production graph negative control injects a repository import and checks that the dependency is rejected. The repository suite checks batching, invalid ancestry and moves. The Tk suite checks the selection handoff, refresh and stale-session handling. The native release wrapper includes the real Logseq HTTP test for page- and block-based Lectures.

## Select a Theme during Plan output

`logseq-lecturer generate` maps `--theme`, `--presentation-theme` and `--document-theme` to the requested output selections through `app.application.generation.GenerationRequest.requests`; the desktop builds the same request with `request_from_state`. The native Authoring boundary exposes the optional Publishing Theme reference through the active additive authoring extension. `app.template_architecture.resolver.TemplateCompositionResolver` checks exact IDs, matches the Template appearance interface and resolves the single-parent chain. `app.template_architecture.materializer.TemplateMaterializer` captures the resolved Theme and its artifact-scoped assets. `app.native_processor.NativeProcessor._payload` binds the applicable resource roles to the concrete Reveal and Typst renderers. The renderers receive captured resources without reading the catalog.

## Copy template

`ConfigEditor.copy_builtin_template` and `logseq-lecturer templates copy` call `app.application.catalog.copy_template_into`, which binds the Publishing application function `copy_template` to the installed resource reader and a publishing adapter. Both concrete adapters live in `template_copy_filesystem.py`. The adapter stages and validates resources before reserving the destination, and publishes the manifest last. The Python architecture classifier marks Copy template as an application boundary. The copy operation and the subsequent settings Save are separate actions.

## Command-line automation

| Process | Owning boundary | Binding |
| --- | --- | --- |
| Select presentations, query the catalog, read settings and outputs | Publishing application `app.application` | `selection`, `catalog`, `settings`, `outputs`, `environment`, `diagnostics`. Tk-free; called by `app.ui`/`app.gui` and `app.cli`. |
| Generate | Publishing composition `app.cli.commands.generate` | `generation.generate(..., record_failures=True)` over `NativeProcessor.export`; per-Lecture results in the `logseq-lecturer/cli-v1` envelope (`app.cli.output`). |
| Check lecture | Publishing composition `app.cli.commands.generate.check` | `generation.check_publication` → `NativeProcessor.plan`: capture and target preparation without a job, staging or writer. |
| Follow changes, Follow preview | Publishing composition `app.cli.commands.follow` | `AutoGenerator` over a duck-typed `Session`; `NativePreviewService`. SIGINT/SIGTERM end with 130/143. |
| Outputs collect | Publishing composition `app.cli.commands.outputs.collect` | `ArtifactRetention(..., dry_run=...)`. |
| Settings | Publishing application `app.application.settings` | Validates candidates with `YamlConfig` and writes with `app.config.write_text_atomic`; the desktop `ConfigEditor` uses `layout_error` and `clamp_watcher`. |

ADR-suite-014 records the command contract.

## Local design and desktop composition

The built-in catalog supplies Suite Default and the public Themes, App Presets,
apps, plugins and runtimes. Catalog composition also reads configured user roots.
The resolver applies the configured Template fallback when a Preset supplies no
Template. Obsolete development Template IDs follow the usual unknown-artifact
path.

The Tk adapter in `app/gui.py` manages target-specific Theme and independent
App Preset overrides in `AppState`. `UiCalls.get_desktop_composition_choices`
separates Theme and Template IDs by declared output and lists Presets eligible
through `ArtifactManifest.is_app_preset`. `UiCalls._generate` binds the Theme
for each target and the App Preset to its existing `PageHeaderSelection`. The watcher
copies the current desktop state and calls the same export path.
`NativeProcessor` binds Plan output to `TemplateCompositionResolver` for
native fallback and compatibility. No Authoring schema field changes.

`TemplateMaterializer` captures a Theme's document page module.
`NativeProcessor._payload` binds it to `DocumentRenderer`. The shared Typst
Template and renderer own the title and body columns. The local page module can
supply running headers, margins and the dotted notes area. Local resources stay
outside the public package inventory.

The same capture and binding path supplies an optional document heading module.
`DocumentRenderer` applies the module's Typst show rules to outlined chapter
and section headings. The local Legacy Typst Headings Theme supplies both rules.

`PublishPage`, `app.ui.theme` and `app.ui.fonts` compose the Tk layout, palettes and font roles.

The desktop windows use the light or dark palette in `app.ui.theme`, chosen in Settings or read by `app.ui.system_appearance`.

`app.ui.tray_state` selects the tray symbol and tooltip. `app.ui.tray_icon` presents them through the StatusNotifierItem adapter in `app.ui.status_notifier`, with `tk systray` as fallback.

`app.ui.run_progress` turns export step messages into the main window’s progress bar and step line.

## Presentation appearance

Authoring uses `config/design-schema.js` and `config/authoring-semantics.js` for the optional native Title Slide style. `src/ribbon-model.js` limits the scope to typed Title Slides and Design profiles and reuses the native guarded save boundary. Publishing decodes the active additive projection and resolves the effective value through `SettingsResolver`. The Theme composition boundary admits the supported field and resolves template capabilities. The publication application binds declared, captured stylesheets in `NativeProcessor._payload`. `PresentationRenderer` applies the effective style and signals the optional edge region to the shared shell. The existing Reveal lifecycle events update the region from the active slide's visibility data. `TemplateMaterializer` resolves the Template and Theme resource paths. Neither the renderer nor the Logseq extension queries the installed catalog during rendering or editing.

The current table and layout semantics remain owned by their existing rules. Theme styles use `data-layout` and `data-view` on the existing rendered structures. The local Esslingen demonstration's image and CSS stay outside the public inventory.

## App Component placement and mounting

The built-in `lecturer-demo` App in `template-modules/apps/lecturer-demo/app` shares a deck’s experiment through `include.js`. Each histogram owns its replay position and display options. The App ships with the catalog and a Lecture selects it explicitly.

| Process | Owning boundary | Binding |
| --- | --- | --- |
| Install schema and Edit lecture | Authoring | `config/schema.js` supplies the type and two string fields to the existing Setup installer and typed outline editor. The matching additive runtime revision is `apps/lecturer-app/app/contracts/app-component-authoring-extension.json`. |
| Plan output | Publishing planning | `app.authoring.planner.TargetPlanner.plan` carries exact local IDs on visible Presentation nodes and carries authored child content into Document planning. `build_publication` enforces Slide context. |
| Publish generation | Publishing composition | `NativeProcessor` resolves the existing target composition and captures it. `staged_composition` binds planned placements to captured app-owned modules before rendering. `BlockRenderer` emits the host and fallback using the planned occurrence. Existing output lifecycle owns commit. |
| Start an app and mount its occurrences | Reveal browser runtime | `native-runtime.js` starts apps for visible placements first, then starts the remaining apps after an initial paint opportunity in a visible document. Each app starts once per deck and completes its optional initialization before mounting its first visible host. The runtime updates placements from the deck's Slide and fragment state. The LLM adapter creates shared deck state during app initialization. The LLM and ANN adapters consume individual hosts through `mountComponent`. |

The authoring and planning modules consume serialized data. Publication
composition binds adapters. The runtime calls app modules in the browser.
There are no imports from Authoring to the Lecturer app Python package, from
the Publishing planning core to renderer or catalog adapters, or from
the Lecturer app to Lecturer plugin source. The existing Python and JavaScript
dependency graphs and their negative controls cover these bindings.

The fixture export tests exercise acquisition, composition, asset ownership,
atomic output and fallback. The Chromium production test serves the committed
closure and uses the actual components. The pinned native Logseq harness
exercises Setup and real editing independently of that captured-row fixture.

During Edit lecture, the two Logseq editor adapters share
`artifactListControl` and submit its ordered data through `saveOutlineField`.
The pure `artifact-list.js` reader reuses the Authoring validator. App ID
suggestions use `appIdSuggestions` with injected native graph reads. The
compiled editor fixture exercises retention, inheritance, guarded writes and
the readable App Component name. Publishing uses the existing stored values.

The two editors share `documentFallbackHint`. The outline attaches the cue
next to the owned native child area and removes it with the editor. The
inspector places it with the selected App Component's controls. Publishing
continues to use the existing child Visibility values during Plan output.

The two editors also share `appComponentTitle`. It derives the primary
title from the exact Component ID and uses the existing plug glyph and
secondary App Component label. The exact ID field uses its existing editor.

For Capture snapshot, `NativeProcessor` acquires the generation job lease
and binds `TargetSnapshotBuilder` to `TemplateMaterializer` and its configured
`ImmutableResourceCache`. Native renderers request only the captured inputs
they interpret. `GenerationPublisher` validates committed resource bytes and
resolves paths for `NativePreviewService`. `TemplateMonitor` reuses file-version
checks to avoid rehashing large inputs on every poll. The native App Component
export, materialization, Preview, and watcher tests exercise these bindings.

`TemplateCatalog._load_manifest` validates the optional Component keyboard declarations. `staged_composition` binds enabled Component IDs to the generated deck, and `native-runtime.js` dispatches reserved keys and returns focus to the deck on Escape.

## Fit slide content and Media size

| Process | Owning boundary | Binding |
| --- | --- | --- |
| Edit lecture | Authoring | `config/design-schema.js` defines `presentation_media_size` (`media.size`), `presentation_media_preferred_height`, `presentation_media_min_height`, `document_media_size` (`media.size`), `document_media_max_height` and the Fixed size dimensions `{presentation,document}_media_{width,height}`, and relabels `media_fit` as *Cropping*. `config/authoring-semantics.js` (schema version 18) gives the defaults `fit` and `text` and the activations, including the per-output complete Fixed size frame for cropping. `config/authoring-scope.js` retires `media_width`, `media_height` and `presentation_media_autoscale`; the `natural` choice is legacy. `src/ribbon-model.js::ribbonPlacement` puts media fields into Presentation, Shared and Document columns. The packaged extension `apps/lecturer-app/app/contracts/media-sizing-authoring-extension.json` adds the new fields and revises the changed ones. |
| Contract revision | Authoring → Publishing | `app.contracts.extensions.extend_authoring` applies `reviseFields` after additions (ADR-suite-011); `scripts/contracts-check.mjs` compares the final field state with the producer projection. |
| Publish generation | Publishing HTML adapter | `app.renderer.block_renderer.BlockRenderer.media_size` validates the Presentation values (`MEDIA_SIZE_INVALID`, `MEDIA_PREFERRED_HEIGHT_INVALID`, `MEDIA_MIN_HEIGHT_INVALID`, `MEDIA_WIDTH_INVALID`, `MEDIA_HEIGHT_INVALID`, `MEDIA_FIT_INVALID`) and emits the frame style and `data-pub-media-size` / `data-pub-min-height`. `resources/native.css` declares `--pub-media-preferred-height`. `app.media.diagrams.animated_svg` fills its wrapper. |
| Publish generation | Publishing Typst adapter | `app.renderer.typst_renderer.DocumentRenderer.media_size` measures the picture in Typst (`layout`, `measure`) for Text width and Original size, applies the maximum height (default 50 % of the body height, `MEDIA_MAX_HEIGHT_INVALID`) and the Fixed size dimensions and cropping. |
| Fit slide content | Reveal browser runtime | `content-fit.js::autoscaleMedia` handles `[data-pub-media-size]`: the start height is limited by the column width at the picture's ratio (`maximumHeight`), and `distribute` shares free height among Fill free space media up to those maxima. `native-runtime.js::fitContent` runs on Slide change, resize, media `load` and `loadedmetadata`, font readiness and content mutation. It calls `content-fit.js::fitSlide`, which applies `autoscaleMedia` per bounded box and then `uniformScale`, measuring `needed` heights of `boundedBoxes`. It records `section.pub-slide[data-pub-content-scale]` and dispatches `lecturer-content-fit`. `app.renderer.runtime` injects `content-fit.js` before `native-runtime.js`. |
| Follow preview (status) | Publishing Preview shell | `app.presentation.native_preview.SHELL::updateFitNotice` reads the current Slide's `data-pub-content-scale` through same-origin `LecturerDeck` access and shows *Slide content reduced to N %* below 0.95, after problem messages. |
| Plan output | Publishing planning | Retired inputs are reported by `app.authoring.native_adapter` (`RETIRED_INPUT`, `RETIRED_CHOICE`) and skipped by the resolver and planner. |

Checks: `apps/lecturer-app/tests/native/test_media_sizing.py` (including compiled Typst frames), `test_contract_revisions.py`, `test_native_adapter.py`, `content_fit.test.cjs`, `tests/e2e/production-specs/content-fit.spec.mjs` (listed in `scripts/release.py::native`), `preview-status.spec.mjs`, and the plugin tests `design-authoring.test.js`, `ribbon-organization.test.js` and `slide-context-ui-smoke.mjs`.

## Diagnostics and Slide references

**Publishing**

- Capture snapshot reads the complete native outline before target filtering. `SnapshotAcquirer._slide_references` projects graph-owned eligibility through the native decoder and passes it to `publication_references` and `chapter_start_positions`. `NativeSnapshot.slide_references` supplies the authored Slide map to `SourceLocator`. The reference fingerprint participates in Snapshot consistency. `TargetPlanner`, `plan_contents` and the renderer own the exported deck and its footer.
- `TargetPlanner.plan` collects node-level `NativeDataError`s outside `FATAL_PLAN_CODES` at each child boundary, omits the failing branch, caps the count at `PLAN_ERROR_LIMIT` per target, and raises `PlanErrors` after the outline build. `validate_model` unpacks these errors and adds `DIAGNOSTICS_TRUNCATED`.
- `boundary.native_diagnostic` translates normalization notices and names the unknown or retired field they concern.
- `diagnostic_text`, `source_location` and `slide_reference` are core: the Python architecture tests reject tkinter, gateway and UI imports into them.

**Authoring**

- `OutlineControls.readSnapshot` supplies revision-scoped reads and native inventory to `createFirstSlideResolver` in `structure-context.js`. The resolver projects eligible Chapter positions through `chapterStartPositions` and assigns references through `publicationReferences`. `initializeDefaults` uses the independently tracked first authored Slide.
- `outlineModel` supplies authored and Chapter references to `slideReferenceBadge`. The plugin-local `showSlideReferences` setting controls both annotations.
- The JS architecture scan includes direct, re-export and dynamic-import negative controls for `slide-reference.js`.

**Shared**

- Both test suites execute `contracts/slide-reference-vectors.json`. The pure Chapter eligibility modules are covered by the architecture scans. The pull-request impact check uses `scripts/slide-reference-impact-paths.json` to locate changes that require an assessment.

## Enforced dependencies

scripts/architecture.py resolves absolute/relative Python imports, aliases, re-exports and literal importlib/__import__ calls against the real app module graph. Core includes canonical planning modules and native identity values. Application includes model boundary, lifecycle, watcher and `app.application`. Composition includes CLI (`app.cli` and `app.cli.*`), GUI, UI wiring and NativeProcessor. `app.application` and `app.cli` must not import `tkinter`, `app.gui` or `app.ui` (rule `toolkit-in-cli`); the only allowed edge is the lazy desktop start `app.cli` → `app.gui`. Other I/O/resource modules are adapters. Core→outward and application→concrete dependencies are rejected unless their exact source/target/rule is in scripts/architecture-exceptions.json. Removing an exception's edge requires removing its stale allowance; new edges are not admitted automatically.

The reviewed edges in that file document current coupling, owner and removal trigger. In particular contract resource loading and native decoding remain concrete dependencies in portions of planning. This foundation makes those debts visible; it does not claim full hexagonal conformance.

JavaScript uses TypeScript's resolver for production src/config imports, re-exports, require and literal dynamic imports. Pure model/identity/contract modules cannot import host adapters. The pure ribbon presentation subset, including `src/ribbon-linking.js`, also rejects imports into views/composition/host adapters; its allowed helpers remain inward and the actual production graph is scanned with direct, re-export and dynamic-import negative controls, including a dedicated set for the linking module. The Setup status module `src/setup-status.js` belongs to the same pure presentation set, with direct, re-export, dynamic-import and store-import negative controls. The RibbonSaves application module is checked for inward dependencies, with direct, re-export and dynamic-import negative controls. Source imports must remain inside the plugin deployment. style-engine and installer are mixed application modules, not falsely classified as pure core.

`scripts/architecture-js.mjs` checks `refresh-scope.js` against the production module graph and rejects a gateway re-export, dynamic composition import and outline adapter import. `scripts/tests/test_architecture.py` checks the watcher boundary with forbidden UI and toolkit imports.

Negative/valid controls run under npm run test:architecture and npm test. Nonliteral runtime imports, host-injected SDK globals and computed filesystem paths cannot be proven by static resolution; review those when changing affected boundaries. The module graph is a source-dependency check, not an I/O sandbox.

## Contract and qualification ownership

Authoring owns plugin schema and native producer projections. Publishing owns output/lifecycle contracts and packaged runtime projections. Frozen historical contracts and archive fingerprints remain unchanged. candidate.json binds the current plugin build to the new product version; native qualification validates those exact bytes without rewriting historical freezes.

The packaged compatibility-retirement authoring extension uses `reviseFields` (ADR-suite-011). Publishing reports stored retired values and ignores them during resolution.

The authoring boundary reports retired stored inputs, choices and value forms as `RETIRED_INPUT`, `RETIRED_CHOICE` or `RETIRED_VALUE` before settings resolution.

Proof logs are development output (ADR-suite-012). Proof, qualification and live-test tools write them below `output/proof-logs/`, and the repository does not track them. The verification tools in `apps/lecturer-app/scripts/verification` use the pinned inputs and readers listed in `apps/lecturer-app/tests/verification-inputs/README.md`. Under ADR-suite-022, `scripts/contracts-check.mjs` verifies the approved producer files and checks packaged projections independently of the original import.

The suite owns dependency review. `scripts/suite.py:main` and the pull request
workflow call `scripts/license_inputs.py:records`. The adapter reads the review,
base revision and current fingerprints from `collect_inputs`. It passes values
to `scripts/license_review.py:review_dependencies`. The pure comparison returns
diagnostics and has no access to Git, files, product code or the network.
`license_inputs.require_review` passes the approval record and inventory
digest to `license_review.approval_problems`. That pure check requires
explicit approval, a matching digest, a native evidence reference and
an empty pending list. No maintainer identity is required.

Release CI owns version preparation. The root npm scripts call Changesets
for fragments and status. `scripts/prepare_release.py` binds Git, Changesets,
the plugin build and the inventory checks to `scripts/release_policy.py`.
Its pure functions `planned_version` and `release_notes` validate the plan
and select the matching changelog section. `scripts/suite.py:version`
synchronizes the shared version and both lockfiles. The release command
pushes main and its single version tag atomically.

`scripts/suite.py:build` calls `prepare` before Python packaging and uses
`plugin_license` for the ZIP. `scripts/appimage.py` adds the embedded runtime's
notice data. It removes the optional MarkupSafe accelerator and the Berkeley
DB extension, then checks Jinja autoescaping and the SQLite database backend
in the embedded interpreter. In desktop composition, `app.gui.PresentationApp.create_menu`
binds `show_licenses` to `app.ui.licenses.show_licenses`. The latter calls
`load_notices` and opens `LicenseWindow`. Filtering and selection are local.
Only `open_project` invokes the browser. Packaged resources form the boundary
between build tools and desktop code.

`scripts/release.py:capture` composes `distribution` with
`scripts/license_materials.py:materials`. It uses
`license_inputs.inspect_products`, `write_sbom`, `render_notices` and
`license_sources.build_sources` before recording the candidate. The single
corresponding source archive includes the launcher inputs under `appimage-runtime/`.
`verified_candidate` repeats inspection without a fetcher. The installed and
native jobs bind receipts to the candidate digest. `qualify` runs the
replacement launcher on mounted runners. `check` uses `check_receipts`
for assembly and read-only verification. Publication remains manual.

## Required checks

npm run check, npm test, strict OpenSpec validation and both book renders are local/CI checks. Release qualification adds installed wheel/AppDir GUI/compiler checks on Ubuntu 22.04/24.04 and the real isolated Logseq 2.0.2 pipeline. GitHub publication stays with the maintainer.

For Edit lecture, the plugin tests cover scoped refresh, shared reads, native changes and style stability. The isolated `apps/lecturer-plugin/tests/e2e/editor/run.sh` comparison includes an independent HTTP client in `remote-schema.mjs`. The app tests in `tests/native/test_editor_observation.py` exercise blocked scans and retry spacing. `test_publish_page.py` checks Tk delivery while the main thread is waiting for output.

`npm run check` runs input checks and the source graphs. The Python graph
includes the pure comparison and desktop composition. See
`scripts/tests/test_architecture.py` for forbidden edges and
`scripts/tests/test_license_review.py` for changed inputs.
`.github/workflows/ci.yml` compares the pull request base and inspects
the four built packages with `scripts/license_inputs.py --products`.
`scripts/tests/test_license_materials.py` checks notices, sources and graph
consistency. `scripts/tests/test_release.py` checks receipt and assembly
failures. Desktop tests in `apps/lecturer-app/tests/native/test_licenses.py`
and `scripts/installed_smoke.py` cover recipient access.
`.github/workflows/release.yml` transfers the candidate to both Ubuntu jobs,
native qualification and final bundle verification. On a matching tag push,
only the subsequent draft job has repository write access. It checks the
downloaded bundle and passes the files and release notes to the GitHub CLI.
Manual runs stop at the verified bundle. `scripts/tests/test_release_preparation.py`
exercises the Changesets CLI, the plugin build, the draft command and
the release policy dependency boundary. Mounted launcher replacement and
native Logseq qualification require the production jobs.

## Demo graph

Suite foundation keeps the reviewed outlines and assets in `demo/graph` and the development tools in `demo/tools` outside the two product packages.

| Operation | Entry point and binding |
| --- | --- |
| Build the Demo graph | `npm run demo:graph` uses `build-graph.mjs` and `host.mjs` for isolated Setup, authoring and read-back. `source.mjs` checks the exported authoring contract. |
| Generate the demonstration Lectures | `npm run demo:generate` uses `generate.mjs` to call the Publishing CLI with strict checks and an isolated output directory. |
| Mount the experiment | The browser mounts the selected App through its Component declarations. Each occurrence reports visibility to the shared experiment. |
| Distribute the App | The built-in catalog packages the reviewed App files. The browser uses only the captured resources. |
| Capture screenshots | `npm run demo:screenshots` drives `capture.mjs` and the plugin, app and browser adapters. `manifest.mjs` checks the captured inventory. |

`npm test` checks sources, coverage and the screenshot manifest. `npm run demo:check` exercises the isolated build, generated decks and browser interactions.

## Managed Lecture names

Install schema uses `SchemaInstaller.plan` to match reserved tag identities and the configured prefix. `LogseqGateway.renameTag` changes the name after review. Read-back precedes the checkpoint. Schema revision 28 keeps the stored identities and the CLI namespace.

## Title Slide Visibility bindings

### Plan output

In Publishing, `app.logseq.target_snapshot.TargetSnapshotBuilder.prepare` binds the selected composition's defaults to `app.authoring.resolver.SettingsResolver` and passes it to `app.authoring.boundary.validate_model`. Both this resolver and `app.authoring.planner.BasicSettings` use `app.authoring.visibility.title_slide_fallback` for the native Slide Type. `TargetPlanner.plan` checks the resulting policy before visiting children. Its `external_visible` check decodes Visibility and Slide Type on external Slide ancestors and consults the same policy. The resulting plan drives `required_assets` before capture. `NativeProcessor.export` uses that preparation for each requested output.

`apps/lecturer-app/tests/native/test_title_visibility.py` exercises the native fixture through preparation and combined export, including compiled PDF text, branch assets and external references. The resolver and planner tests cover precedence and references inside the Lecture.

### Title Slide controls during Edit lecture

In Authoring, `apps/lecturer-plugin/src/ribbon-model.js` supplies `ribbonFallback` to the menu, help and segmented controls. `outline-controls.js` uses the typed display values. In `main.js` the inspector keeps an unset header choice empty in the draft and lets `ribbonChoiceControl` in `ribbon-view.js` display the fallback separately. Save and Reset use the existing guarded writes and native read-back. The compiled `tests/ribbon-ui-smoke.mjs` exercises inspector drafts and reset. The isolated `tests/e2e/specs/ribbon.spec.mjs` checks outline changes against the Logseq database.

## Figure captions per output

During Edit lecture the outline and inspector use src/ribbon-linking.js and src/ribbon-model.js for Caption. In apps/lecturer-plugin/src/outline-fields.js, saveRibbonText sequences guarded saveOutlineField calls through the current Logseq gateway. The two native properties presentation_figure_caption and document_figure_caption share figure.caption with figure_caption. The producer definitions live in config/design-schema.js.

During Publish generation, apps/lecturer-app/app/contracts/figure-captions-authoring-extension.json extends the packaged projection. logseq/assets.py captures caption dependencies. authoring/content.py distinguishes links to captioned native assets from media. SettingsResolver resolves the target before TargetPlanner parses the caption and register_figures binds its number and references. The HTML and Typst adapters use the resulting plan. The native slide-context-formatting.spec.mjs installed export and test_slide_context_formatting.py cover these bindings.

## Product website tooling

Suite foundation owns the static website and its example. Publishing supplies the Generate report through the CLI v1 contract. Authoring remains responsible for Setup in Logseq.

| Entry point | Application and outbound functions | Bindings |
| --- | --- | --- |
| npm run website:update-demo | website/src/example.mjs refreshExample selects a committed Lecture from result.publications, checks the two targets and prepares the browser copy. | website/update-demo.mjs injects website/src/files.mjs exampleFiles with readReport, readVerifiedFile and replaceExample. It binds website/browser-files.json and output/demo/report.json from the local demo generation procedure. |
| npm run website:build | website/src/site.mjs buildWebsite verifies the stored example and assembles the routes. | The root script builds user-doc via scripts/book.sh. With --with-guide, website/build.mjs loads the rendered book using readGuide for /docs/. It wires readInside, digest and replaceTree from website/src/files.mjs and renderPage from website/src/render.mjs. Only the renderer imports markdown-it. |

The browser copy omits the desktop Preview session and its polling script. The website consumes the example as data. The product and graph toolchain are absent from the Pages build. The independent package produces website/dist/ and the maintainer procedure lives in website/README.md. The root npm run website:check exercises the real bindings, HTTP delivery and Chromium through website/tests/ and runs scripts/architecture-js.mjs with positive and negative controls. Suite CI runs this after installing the separate lockfile and Chromium.

For /examples/dice/, buildWebsite serves website/templates/dice.html alongside the verified pair. This browser example binds its view selector to the captured lecturer-demo entry’s initializeApp and mountComponent. The site browser test checks this binding without Reveal and separately exercises the generated deck.
