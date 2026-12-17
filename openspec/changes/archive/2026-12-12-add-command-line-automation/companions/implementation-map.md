# Implementation map companion

Draft for `openspec/specs/suite-foundation/architecture/implementation-map.md`. It is published only by separately authorized integration. Symbols are the implemented ones on branch `add-command-line-automation`.

## Amend § Boundaries and composition, row *Capture snapshot*

> Desktop `app.ui.ui_calls.UiCalls` and the command line (`app.cli.composition.connect`) compose `app.logseq.gateway.NativeGateway` with an authenticated `Endpoint` and `http_transport`. `NativeGateway.connect` checks the reported host version, DB capability, graph identity and required native reads before establishing the session used by the repository and snapshot acquisition.

## Replace the first paragraph of § Current-build publication

> Desktop `app.ui.ui_calls.UiCalls` resolves the selected Output Directory. The command line resolves `--output-dir`, then the settings (`app.application.settings.Settings.effective`). Both build the request with `app.application.generation` and call `NativeProcessor.export`. Watch-triggered exports from the desktop and from `logseq-lecturer watch` use the same path. `NativeProcessor` composes `OutputLifecycle`, `GenerationPublisher`, `CurrentBuildWriter` and the selected direct staging adapter. With an Explicit build location it binds `app.artifacts.current_build.ExplicitBuildWriter`, which claims the destination before `publisher.begin`, installs a flat layout and keeps its state under `.lecturer`. It passes native ancestry to the layout allocators. `ArtifactLocations` maps Generation identities to validated readable and legacy locations. `CurrentBuildWriter` assigns the stable build path and maps the public PDF name from the Publication title.

## Amend § Select presentations binding, add after the second paragraph

> The command line refreshes the same `NativeSelection` and calls `app.application.selection`: `list_publications`, `group_by_parent` (via `group_presentations`), `list_groups`, `resolve_reference`, `keys_for_parent` and `group_keys`. The resolved keys enter the same generation path as `UiCalls.selected_keys`.

## Amend § Select a Theme during Plan output, first sentence

> `logseq-lecturer generate` maps `--theme`, `--presentation-theme` and `--document-theme` to the requested output selections through `app.application.generation.GenerationRequest.requests`; the desktop builds the same request with `request_from_state`.

## Amend § Copy template, first sentence

> `ConfigEditor.copy_builtin_template` and `logseq-lecturer templates copy` call `app.application.catalog.copy_template_into`, which binds the Publishing application function `copy_template` to the installed resource reader and a publishing adapter.

## New section after § Copy template: Command-line automation

> | Process | Owning boundary | Binding |
> | --- | --- | --- |
> | Select presentations, query the catalog, read settings and outputs | Publishing application `app.application` | `selection`, `catalog`, `settings`, `outputs`, `environment`, `diagnostics`. Tk-free; called by `app.ui`/`app.gui` and `app.cli`. |
> | Generate | Publishing composition `app.cli.commands.generate` | `generation.generate(..., record_failures=True)` over `NativeProcessor.export`; per-Publication results in the `logseq-lecturer/cli-v1` envelope (`app.cli.output`). |
> | Check publication | Publishing composition `app.cli.commands.generate.check` | `generation.check_publication` → `NativeProcessor.plan`: capture and target preparation without a job, staging or writer. |
> | Follow changes, Follow preview | Publishing composition `app.cli.commands.follow` | `AutoGenerator` over a duck-typed `Session`; `NativePreviewService`. SIGINT/SIGTERM end with 130/143. |
> | Outputs collect | Publishing composition `app.cli.commands.outputs.collect` | `ArtifactRetention(..., dry_run=...)`. |
> | Settings | Publishing application `app.application.settings` | Validates candidates with `YamlConfig` and writes with `app.config.write_text_atomic`; the desktop `ConfigEditor` uses `layout_error` and `clamp_watcher`. |

## Amend § Enforced dependencies, second sentence

> Core includes canonical planning modules and native identity values. Application includes model boundary, lifecycle, watcher and `app.application`. Composition includes CLI (`app.cli` and `app.cli.*`), GUI, UI wiring and NativeProcessor. `app.application` and `app.cli` must not import `tkinter`, `app.gui` or `app.ui` (rule `toolkit-in-cli`); the only allowed edge is the lazy desktop start `app.cli` → `app.gui`.

Replace "The 31 inherited edges" by "The 31 inherited edges and the eight reviewed `app.application` edges of add-command-line-automation".
