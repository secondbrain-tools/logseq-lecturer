# Design for command-line automation

## Approach and decisions

Build the CLI as a second driving adapter over one Tk-free Publishing application boundary that the desktop app also uses. First move the use cases out of `UiCalls` and the Tk modules into `app.application`, keeping the desktop behaviour unchanged and proven by its existing tests. Then add the commands as thin adapters. The durable contract choices (settings source, output envelope, exit codes, legacy compatibility) are recorded in [ADR-suite-014](architectural-decisions/ADR-suite-014.md).

### Command surface

```
logseq-lecturer [--config PATH] [--endpoint URL] [--token-env NAME] [--format text|json] [--quiet] <command>

  --version | version [--check] | status | paths
  publications list [--type presentation|document|all] [--search TEXT] [--by-parent]
  publications show REF
  groups list
  templates list | themes list | presets list | app-presets list   [--output presentation|document]
  catalog show ID
  templates copy SOURCE_ID NEW_ID --to DIR [--add-root]
  generate (REF... | --group NAME | --parent PATH | --all) [--type ...]
           [--outputs presentation|document|both|none]
           [--theme ID | --presentation-theme ID --document-theme ID]
           [--presentation-template ID] [--document-template ID] [--preset ID] [--app-preset ID]
           [--output-dir DIR | --into DIR] [--artifact-root DIR] [--keep-generations | --no-keep-generations]
           [--force] [--keep-going] [--report FILE]
  check (REF... | --group | --parent | --all) [selection options as generate] [--strict]
  watch (REF... | --group | --parent | --all) [selection options as generate]
  preview REF [--host H] [--port P] [--open]
  outputs list [--all] | outputs show REF
  settings show | settings get KEY | settings set KEY VALUE | settings unset KEY
  outputs collect [--keep N] [--grace-seconds S] [--dry-run]
  export | collect                    (retired: exit 2 with the replacement command)
  presentation-server | presentation-webview   (internal helpers, unchanged)
```

With no command, `logseq-lecturer` keeps starting the desktop app. Global options are accepted before the command; `--format` is also accepted after it. `--report FILE` writes the same JSON document as `--format json` to a file, replacing `export --report`.

### Retiring `export` and `collect` (D5)

`app/cli/retired.py` keeps two parser entries that accept any arguments, translate the recognised `export` options into the equivalent `generate` command line (`--graph G --publication P` → `G/P`, `--targets` → `--outputs`, `--templates` → a hint to set `templates.root-directories`, full run → `--force`) and print it to standard error with exit 2. The `export` implementation in `app/cli.py` is deleted; its report building moves into `app.application.generation` as the per-Publication build fields. `collect` becomes `app/cli/commands/outputs.py::collect` over the unchanged `ArtifactRetention`, with `--dry-run` added through a non-deleting mode of `ArtifactRetention.collect`. In-repository consumers move in the same slice: `apps/lecturer-plugin/tests/e2e/installed-export.py` calls `generate KEY --force --format json` and reads `result.publications[0]`; `apps/lecturer-app/scripts/migration/check_release_package.py` asserts `generate` and `outputs` in `--help`; `tests/native/test_cli_problems.py` asserts the same problem fields through `generate`.

### Settings resolution (D1)

`app.application.settings.load(config_path, environ)` returns a validated `YamlConfig` built with `tolerate_errors=False`. Precedence: `--config` > `LOGSEQ_LECTURER_CONFIG` > `get_user_config_dir()/config.yaml`. Run overrides are applied to a copy and never saved. The desktop output folder stored in `state.json` (`AppState.export_directory`) is **not** used by the CLI; the CLI uses `output-dir` from the settings file or `--output-dir`. Reason: `state.json` is window state, and scripts must not depend on the last folder chosen in the window. `paths` reports both so the difference is visible.

### Explicit build location (D3)

`ExplicitBuildWriter`, a subclass of `CurrentBuildWriter`, holds one Explicit build location. It skips allocation and keeps the existing owner record format, the build state and the staging area in a private `.lecturer` folder in the directory. `NativeProcessor` calls `claim(identity)` before `publisher.begin`: an empty directory or one owned by the same Publication is accepted, anything else is refused with `BUILD_DESTINATION_CONFLICT` before any write. The prepared build installs flat: the presentation closure at the root (`index.html`) and the document entrypoint beside it; `.lecturer` and the owner file are reserved names. The direct installation journal and recovery are reused unchanged; only the target path mapping differs, and the build state records the installed paths. `published.read_direct` reads the build by directory, so the report reuses it. The location registry is not touched.

### Component versions

`app.application.environment.versions(session=None)` builds the report. Local part: `importlib.metadata.version('logseq-lecturer')` (moved `_app_version`); the released plugin version equals the app version (one product version per release, ADR-suite-002) and is read from the packaged build metadata rather than assumed; Typst from the `typst` package; qualified host versions from `app/contracts/qualification.json`; the expected authoring revision from `app/contracts/manifest.json`. Connected part: `HostSession.version`, graph identity, and a schema comparison of the tags and properties that `NativeGateway.connect` already reads against the active authoring projection (`app.contracts.extensions.extend_authoring`), reusing the existing mismatch codes such as `NATIVE_PROPERTY_SCHEMA_MISMATCH` and `PUBLISHER_GRAPH_NOT_MIGRATED`. The installed plugin version is read through a read-only host call for the plugin ID `logseq-lecturer` through `NativeGateway.read`; task 2.2 verifies which call the Logseq 2.0.2 HTTP API exposes. If none is exposed, the value is `unknown` with reason `HOST_PLUGIN_INFO_UNAVAILABLE`, and no fallback writes to the graph.

### Moving logic out of Tk modules (D4)

| From | To | Desktop caller after the move |
| --- | --- | --- |
| `UiCalls.get_publish_pages`, `get_presentation_groups`, `selection_label`, `selected_keys` | `app.application.selection` (+ new `resolve_reference`, `keys_for_parent`) | `UiCalls` delegates |
| `UiCalls.get_desktop_composition_choices`, `_templates`, `get_presets` | `app.application.catalog` | `UiCalls` delegates |
| `UiCalls._generate` (loop, request building, progress, wakeups) | `app.application.generation.generate(request, processor_factory, progress, cancel)`; `GenerationRequest` replaces reading `AppState` | `UiCalls._generate` builds the request from `AppState` |
| Same-Theme and reset-look rules in `app/ui/publish_page.py:321-349` | `app.application.generation.theme_requests` | `PublishPage` calls it |
| `status_text`, `publication_type`, `updated_text`, `_truncate_display_name`, `open_with_system_default` in `app/artifacts/ui.py` | `app.application.outputs` | `ArtifactsPage` imports them |
| Settings validation/clamping and `_presentation_frontend_config` in `app/ui/config_ui.py` | `app.application.settings` (`validate`, `set_value`, `unset_value`) | `ConfigEditor.save_and_close` calls them |
| Copy template orchestration in `config_ui.py:566` | `app.application.catalog.copy_template_into` | `ConfigEditor` calls it |
| `_problem_groups`, `_app_version`, `_slides_out_of_date` in `app/gui.py` | `app.application.diagnostics`, `app.application.environment`, `app.application.preview` | `gui.py` imports them |
| `AutoGenerator` reading `ui_calls.app_state` | `AutoGenerator(request_source, generate)` with a callable that yields the current `GenerationRequest` | `AutoGenerateUI` passes a closure over `AppState` |

`YamlConfig.save_config` becomes an atomic write (temporary file in the same directory, `os.replace`), which also protects the desktop app.

## Hexagonal realization

### Query and select Publications / Publishing
- Driving adapter and entry: `app/cli/commands/publications.py`, `groups.py` → `app.application.selection.list_publications`, `list_groups`, `group_by_parent`, `resolve_reference`.
- Domain rules: `app.logseq.presentation_selection.group_presentations` (core, reused); reference matching in `app.application.selection` (pure functions over `NativeSelection` options).
- Outbound ports: `NativeRepository` module API (existing); no new port.
- Driven adapters: `NativeGateway`, `http_transport` (existing).
- Composition: `app/cli/composition.py::connect(settings, endpoint, token_env)` builds gateway, repository, `NativeSelection(include_page_ancestry=True)`.
- Dependencies: `app.cli` → `app.application` → `app.logseq.selection`/`presentation_selection`; never `app.ui`/`app.gui`/`tkinter`.
- Runtime and failure: connection errors map to exit 3; `PUBLICATION_NOT_FOUND`/`PUBLICATION_AMBIGUOUS` to exit 4.
- Verification: V1, V2, V7.

### Query the composition catalog / Publishing
- Entry: `app/cli/commands/catalog.py` → `app.application.catalog.choices(roots)`, `describe(id)`, `copy_template_into(...)`.
- Rules: `TemplateCatalog.discover_native`, `ArtifactManifest.is_app_preset`, `copy_template` (existing).
- Ports/adapters: installed resource reader and `template_copy_filesystem` (existing).
- Verification: V3.

### Generate, place and check / Publishing
- Entry: `app/cli/commands/generate.py`, `check.py` → `app.application.generation.generate`, `check_publication`.
- Rules: request building and same-Theme rule (moved); Plan output and lifecycle unchanged in `NativeProcessor`, `OutputLifecycle`.
- Ports: the existing publication adapter interface of `OutputLifecycle`; `check_publication` calls `NativeProcessor.plan` (new public method wrapping the existing capture and `validate_model` steps that `export` runs before staging) and never constructs a publisher stage.
- Driven adapters: `CurrentBuildWriter` and its `ExplicitBuildWriter` subclass (changed), `GenerationPublisher` (unchanged).
- Composition: `app/cli/composition.py::processor(settings, overrides)` mirrors `UiCalls.processor`; both call a shared `app.application.generation.processor_inputs(settings, output_dir)` so roots and directories cannot diverge.
- Runtime: per Publication capture → plan → stage → install; `--keep-going` collects per-item results; cancellation through a `threading.Event` set by the signal handler.
- Verification: V4, V5, V6.

### Follow changes and Follow preview / Publishing
- Entry: `app/cli/commands/watch.py` → `AutoGenerator` (changed constructor); `preview.py` → `app.application.preview.serve(identity, host, port)` using `NativePreviewService.start/open_publication`.
- Ports/adapters: `PageMonitor`, `TemplateMonitor`, preview server (existing).
- Runtime: blocking loop; SIGINT/SIGTERM set the cancel event, stop monitors, stop the in-process server, exit 130/143.
- Verification: V8.

### Settings, paths and outputs / Publishing composition
- Entry: `settings.py`, `paths.py`, `status.py`, `outputs.py` → `app.application.settings`, `environment`, `outputs`.
- Adapters: `YamlConfig` (atomic save), `AppState.get_state_file_path`, `ArtifactStore` (existing).
- Verification: V9.

## Delivery slices and risks

1. **Shared boundary.** Create `app.application`, move the logic listed in D4, make `UiCalls`, `ConfigEditor`, `PublishPage`, `ArtifactsPage`, `gui.py` and `AutoGenerator` delegate. Extend the architecture rule. Desktop tests stay green unchanged except imports.
2. **CLI skeleton.** Turn `app/cli.py` into the package `app/cli/` (`__init__.main` stays the entry point `app.cli:main`), add the retired `export`/`collect` hints, add global options, settings loading, output envelope, exit codes, `--version`, `status`, `paths`.
3. **Queries.** `publications`, `groups`, catalog listings, `catalog show`, `outputs`.
4. **Generate, check and retirement.** `generate` (references, groups, parents, overrides, `--outputs none`, `--artifact-root`, `--force`, `--keep-going`), `check`, `outputs collect`; then delete the old `export` code and move its in-repository consumers.
5. **Explicit build location.** `ExplicitBuildWriter` beside `CurrentBuildWriter`, `generate --into`.
6. **Long-running commands.** `watch`, `preview`.
7. **Settings and templates.** `settings`, `templates copy`.
8. **Documentation.** User guide page, README, arc42 views.

Risks: slice 1 touches files with uncommitted work of `resolve-main-window-critique`; start Apply only after that change is committed. Slices 2–8 are independent of the desktop UI. Rollback is per slice. Slice 4 removes the old `export` code only after `generate` passes V4 and V10, and moves the in-repository consumers in the same slice, so no commit leaves a consumer calling a removed command.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| Hexagonal realization above | Add *Command-line automation* bindings and amend *Capture snapshot*, *Current-build publication*, *Select presentations binding*, *Enforced dependencies* | `openspec/specs/suite-foundation/architecture/implementation-map.md` | Symbols exist; architecture negative control V7 |
| D3, D5 and suite-foundation delta | Add clause `currentBuild.explicitPlacement`; restate `currentBuild.cliReport`, `publicationMode.cliReport` and `currentBuild.incompletePublication` for `generate` inside the `cli-v1` envelope (per-Publication result, exit code 1) instead of `export` | `apps/lecturer-app/contracts/drafts/artifact-lifecycle-contract.json` | `npm run contracts:check`; V6 |
| Model assessment | See [domain-model-changes.md](domain-model-changes.md) | domain model and glossary | Anchors and ordering |
| ADR assessment | See [architectural-decisions.md](architectural-decisions.md) | ADR record and handbook index | Links after publication |
| `building-blocks.md` | Add the CLI as second driving adapter over `app.application` | `openspec/system-architecture/building-blocks.md` | Book build, link check |
| `runtime.md` | Add *Generate from the command line* scenario | `openspec/system-architecture/runtime.md` | Book build, link check |
| Settings keys read but undocumented | Document `artifact-root`, `job-timeout-seconds`, `timezone` | `apps/lecturer-app/docs/native-config.example.yaml` | V9 loads the example |

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| V1 Reference resolution | Unit tests `tests/native/test_cli_references.py` over synthetic `NativeSelection` options: key, UUID, title, whitespace/case, qualified path, ambiguous, not found, foreign graph, no prefix match | Pure; no Logseq |
| V2 Listings equal desktop sets | `tests/native/test_cli_queries.py`: the same fake repository feeds `UiCalls` and the CLI; compare publication, group, parent-tree sets and JSON shape | Fake repository |
| V3 Catalog listings and copy | `test_cli_catalog.py` against the real built-in catalog plus a temp root; compare with `UiCalls.get_desktop_composition_choices`; `templates copy --add-root` then `templates list` | Real filesystem |
| V4 Generate parity | `test_cli_generate.py`: fixture graph through the production `NativeProcessor`; desktop `UiCalls.generate` and CLI `generate` with the same choices produce the same build bytes and revision; group with `--keep-going`; `--force` vs incremental; incompatible Theme | Host transport fixture, real renderers and Typst |
| V5 Check writes nothing | `test_cli_check.py`: snapshot the output tree before/after; error and `--strict` exit codes; problem text equals desktop `describe` | Fixture graph |
| V6 Explicit build location | `test_current_build.py` additions: empty, owned, foreign, unowned non-empty, unrelated file kept, Typst failure keeps bytes, interrupted install recovers, rejected with history | Real filesystem adapter |
| V7 Dependency rule | `scripts/tests/test_architecture.py`: production graph scan includes `app.cli.*` and `app.application.*`; negative controls inject `import tkinter`, `from app.ui import ui_calls` and a re-export via `app.application` and must fail | Static graph |
| V8 Long-running commands | `test_cli_watch.py` with fake monitors: one regeneration per change, survives a failure, SIGINT exits 130; `test_cli_preview.py`: server starts on a free port, URL served, stops on SIGTERM | Subprocess with signals on Linux |
| V9 Settings | `test_cli_settings.py`: precedence (`--config`, env, default), invalid value exit 2 with unchanged bytes, `set`/`unset` preserves other keys, token masked, atomic write; desktop `ConfigEditor` uses the same validators | Real files |
| V10 Replacement of `export` and `collect` | `test_cli_generate.py`: the per-Publication build fields equal those the former `export` produced for the same fixture (field names and meaning per the lifecycle contract), `--outputs none`, `--artifact-root`, `BUILD_UPDATE_INCOMPLETE`; `test_cli_problems.py` ported to `generate`; `test_cli_collect.py` over a real store (keep, grace, leases, busy, held, `--dry-run`, Current build untouched); `test_cli_retired.py`: exit 2, no stdout, no connection, suggested command; the Logseq end-to-end specs using `installed-export.py` pass with the installed wheel | Installed-wheel leg only where `LECTURER_CONTEXT_INSTALLED` is set |
| V11 Envelope and exit codes | `test_cli_contract.py`: every command's `--format json` parses with `schema`; exit codes 0–4 by scenario; secrets absent from all outputs | All commands |
| V13 Component versions | `test_cli_version.py`: offline report from packaged metadata; schema states `complete`, `outdated` (fixture without the Media sizing fields), `not-installed`, `publisher-not-migrated`; `--check` exit codes; plugin version `unknown` path. Isolated Logseq 2.0.2 harness: verify the plugin-information call with the installed plugin ZIP | Host call verified only on the qualified host |
| V12 Installed composition | Installed-wheel smoke in `scripts/release.py`: `logseq-lecturer --version`, `version`, `paths`, `themes list`, and `generate` against the isolated Logseq harness | Release qualification only |

Commands: `npm run check`, `npm test` (includes Python suites and architecture), `npx --no-install openspec validate --all --strict`, `./scripts/book.sh build`, docs-check.

## arc42 views

Use the mapping above: `building-blocks.md` and `runtime.md` are descriptive pages delivered in Apply; the ADR index link waits for publication.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Operators: install, connect with the desktop settings or a token, find Publications, generate, use an explicit folder, check, watch, preview, settings, JSON and exit codes | `user-doc/README.md` § First export, `apps/lecturer-app/README.md` § Install and run, implemented `--help` texts | Create `user-doc/command-line.md`; add to `user-doc/SUMMARY.md` after *Themes*; replace the `--help` sentence in `user-doc/README.md` with a link | Every example run against the fixture graph in V4/V5 or marked inspected; docs-check source and rendered links |
| Developers and operators with old scripts | `apps/lecturer-app/README.md` export and collect sections | Replace with `generate` and `outputs collect` examples, add a short migration table from `export`/`collect` options, link the new page | Examples match V10 |
| Theme users | `user-doc/themes.md` `--theme` sentence | Show `generate Intro --theme campus` | Example consistent with V4 |
