# Impact of command-line automation

## Reviewed baseline

- Specs: `openspec/specs/suite-foundation/spec.md` (*Allocate readable output locations*, *Publish direct output*, *Publish generation*, *Report actionable diagnostics*), `openspec/specs/presentation-selection/spec.md`, `openspec/specs/neutral-default-theme/spec.md` (*Select Theme and App Preset independently in Logseq Lecturer*, *Copy a bundled template*), `openspec/specs/suite-distribution/spec.md` (*Compose built-in and custom template catalogs explicitly*).
- Model: `openspec/specs/suite-foundation/domain-model.md` (Current build, Diagnostic, Source location, Copy template).
- Implementation map: `openspec/specs/suite-foundation/architecture/implementation-map.md` (Capture snapshot, Current-build publication, Select presentations binding, Select a Theme during Plan output, Copy template, Enforced dependencies).
- Decisions: ADR-suite-004, ADR-suite-009, ADR-suite-010 (published); active changes hold ADR-suite-006, -008, -012 and -013, so the next free number is ADR-suite-014.
- Companion contract: `apps/lecturer-app/contracts/drafts/artifact-lifecycle-contract.json` (`currentBuild.cliReport`, `publicationMode.cliReport`, `currentBuild.incompletePublication`).
- Code at commit `64e0158` plus the uncommitted work of the active `resolve-main-window-critique` change, inspected read-only: `app/cli.py`, `app/ui/ui_calls.py`, `app/gui.py`, `app/ui/config_ui.py`, `app/ui/publish_page.py`, `app/artifacts/ui.py`, `app/artifacts/models.py`, `app/state.py`, `app/config.py`, `app/logseq/selection.py`, `app/logseq/presentation_selection.py`, `app/watcher/auto_generator.py`, `app/presentation/native_preview.py`, `app/presentation/opening.py`, `app/template_architecture/copy_template.py`.
- Evidence gap: no test exercises the installed console script beyond `export`; `tests/native/test_cli_problems.py` covers the failure report only.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `command-line-automation` | New owner | Contract delta (new capability) | Owns commands, settings resolution for the CLI, Publication references, output formats, JSON envelope, exit codes, Check publication. |
| `suite-foundation` | Owner of placement and direct output | Contract delta (ADDED requirement *Place a Current build in an Explicit build location*) | Adds an operator-chosen flat placement in direct mode. Existing allocation and installation requirements are unchanged and referenced. |
| `presentation-selection` | Owner of Select presentations | Contract delta (MODIFIED *Select presentations by parent page*) | The process starts from the desktop picker or from the command-line listing; grouping rules stay in one place. |
| `neutral-default-theme` | Consumer (Theme, App Preset, Copy template rules) | Unchanged | The CLI passes the same per-output Theme, App Preset and Template selections and calls the same Copy template function; the rules already apply to every request. |
| `suite-distribution` | Consumer (catalog composition) | Unchanged | All commands resolve template roots through `resolve_template_roots`, which already implements the requirement. `export`, which ignored YAML template roots, is retired. |
| `suite-foundation` *Report actionable diagnostics* | Consumer | Unchanged | The CLI reuses `describe`/`view_data`; the requirement already covers CLI problem output. |
| `suite-foundation` *Publish generation* | Consumer | Unchanged | `generate` honours `export.keep-generations` exactly like the desktop app. The Explicit build location is direct-only. |
| `authoring-*`, `slide-*`, `media-sizing`, `presentation-contents`, `document-heading-numbering`, `interactive-app-components` | Not consumers | Unchanged | Rendering and authoring meaning is untouched. |
| `suite-distribution` *Qualify the exact component pair*, ADR-suite-002 | Consumer (one product version) | Unchanged | `version` reports the released pair; it does not change qualification. |
| `suite-release-ci` | Qualification consumer | Implementation only | The installed-wheel check gains a CLI smoke run; no obligation changes. |
| Artifact lifecycle companion (`artifact-lifecycle-contract.json`) | Companion contract | Companion delta | Adds the Explicit build location ownership/placement clause and moves the CLI report clauses from `export` to `generate` inside the `cli-v1` envelope with unchanged field meanings. |

## Boundary assessment

| Use case | Driving entry | Application boundary | Ports and adapters | Disposition |
| --- | --- | --- | --- | --- |
| Show status, paths and component versions | `logseq-lecturer status`, `paths`, `--version`, `version` | New `app.application.environment` | `NativeGateway` (reuse), `YamlConfig` (reuse), `AppState` path (reuse) | Create boundary; reuse adapters |
| Query Publications, Groups, hierarchy (Select presentations) | `publications list/show`, `groups list` | New `app.application.selection` wrapping `NativeSelection` and `group_presentations` | `NativeRepository` (reuse) | Create; `UiCalls.get_publish_pages`, `get_presentation_groups`, `selection_label` delegate |
| Resolve a Publication reference | all commands taking `REF` | `app.application.selection.resolve` | none beyond selection | Create |
| Query composition catalog | `templates/themes/presets/app-presets list`, `catalog show` | New `app.application.catalog` (moves `get_desktop_composition_choices`) | `TemplateCatalog.discover_native` (reuse) | Create; `UiCalls` delegates |
| Generate (Publish direct output / Publish generation) | `generate` | New `app.application.generation.generate` (moves `UiCalls._generate`) | `NativeProcessor` (composition, reuse), `CurrentBuildWriter` (change for explicit placement) | Change |
| Place in an Explicit build location | `generate --into` | `NativeProcessor(explicit_directory=...)` binding an `ExplicitBuildWriter` | New writer in `app.artifacts.current_build` reusing ownership metadata and journal | Create adapter behaviour |
| Check publication | `check` | New `app.application.generation.check` → Capture snapshot and Plan output only | `NativeProcessor` planning path (reuse) | Create |
| List Current builds | `outputs list/show` | New `app.application.outputs` (moves pure helpers from `app/artifacts/ui.py`) | `ArtifactStore` (reuse) | Create |
| Follow changes (Auto-generate) | `watch` | `AutoGenerator` decoupled from `UiCalls`/`AppState` through a request callback | `PageMonitor`, `TemplateMonitor` (reuse) | Change |
| Follow preview | `preview` | `NativePreviewService` (reuse) via `app.application.preview` | Preview server (reuse) | Create thin boundary |
| Copy template | `templates copy` | `copy_template` (reuse) plus occupied-ID and root orchestration moved from `config_ui.py` | `template_copy_filesystem` (reuse) | Change (move orchestration) |
| Change settings | `settings show/get/set/unset` | New `app.application.settings` (validation and clamping moved from `config_ui.py`) | `YamlConfig.save_config` (change to atomic replace) | Create; `ConfigEditor` delegates |
| Collect unreferenced artifacts | `outputs collect` | `ArtifactRetention` (add non-deleting mode for `--dry-run`) | `GenerationPublisher` (reuse) | Change entry point |
| Retire `export` and `collect` | `export`, `collect` | none (hint only) | none | Remove behaviour |

No new outbound port to Logseq is needed: every query uses the existing native repository reads. The only cross-context relationship is unchanged (Publishing consumes Authoring projections).

## Model, architecture, and documentation effects

- Model: Publication reference, Explicit build location and Check publication are proposed additions (see [domain-model-changes.md](domain-model-changes.md)); *Current build* gains a sentence about the explicit placement; glossary entries follow at integration.
- Implementation map: rows for the new application boundary, the CLI bindings, the dependency rule and its negative control.
- Code consumers of moved logic: `app/gui.py`, `app/ui/ui_calls.py`, `app/ui/config_ui.py`, `app/ui/publish_page.py`, `app/artifacts/ui.py`, `app/watcher/auto_generator.py` and their tests in `tests/native/`.
- Architecture check: `scripts/architecture.py` classification (add `app.application.*` as application; reject `tkinter`, `app.ui`, `app.gui` from `app.cli` and `app.application`) and `scripts/tests/test_architecture.py` negative controls.
- Configuration reference: `apps/lecturer-app/docs/native-config.example.yaml` documents `artifact-root`, `job-timeout-seconds`, `timezone`, which are read but undocumented; `settings` exposes them.
- In-repository consumers of `export`/`collect`: `apps/lecturer-plugin/tests/e2e/installed-export.py` (used by `ribbon-profile.spec.mjs`, `slide-context-formatting.spec.mjs`, `presentation-contents.spec.mjs`), `apps/lecturer-app/tests/native/test_cli_problems.py`, `apps/lecturer-app/scripts/migration/check_release_package.py`, `apps/lecturer-app/README.md`, `user-doc/README.md`, `user-doc/themes.md`, `apps/lecturer-plugin/tests/e2e/README.md`. All move in this change. Frozen evidence under `apps/lecturer-app/docs/migration/evidence/` and archived changes keep their historical wording.
- Dead code found and not touched: `app/presentation/remote_upload.run_tool`, `app/ui/tool_console.ToolConsole`.

## arc42 impact

- `openspec/system-architecture/building-blocks.md`: add the CLI as a second driving adapter beside the desktop app over the shared application boundary.
- `openspec/system-architecture/runtime.md`: one runtime scenario, *Generate from the command line*.
- `openspec/system-architecture/architectural-decisions.md` and `SUMMARY.md`: link ADR-suite-014 after publication.
- `openspec/system-architecture/deployment.md`: reuse; the console script is already shipped.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Operators automating exports (scripts, CI): install, connect, list, generate, check | `apps/lecturer-app/README.md` § Install and run (`export` only); `user-doc/README.md` one sentence pointing to `--help` | Create `user-doc/command-line.md` as one coherent unit (setup, finding Publications, generating, explicit folders, checking, watching, preview, settings, JSON and exit codes); add it to `user-doc/SUMMARY.md`; replace the one sentence in `user-doc/README.md` with a link. |
| Developers reading the app README | `apps/lecturer-app/README.md` export section | Update: replace `export`/`collect` with `generate`/`outputs collect`, add a migration table, link the new page. |
| Theme users | `user-doc/themes.md` line on `--theme` | Update the example to `generate --theme`. |

## Slide reference impact

- `apps/lecturer-app/app/native_processor.py` no-impact — The change adds the Explicit build location writer binding and the read-only `plan` used by Check publication; capture, presentation eligibility and the Slide reference sequence come from the unchanged snapshot, adapter and planner, so every Slide reference is computed as before.
- `openspec/specs/suite-foundation/spec.md` no-impact — The merged requirement *Place a Current build in an Explicit build location* concerns where a completed build is installed; presentation eligibility and the Slide reference sequence are unchanged.
- `openspec/specs/suite-foundation/domain-model.md` no-impact — The published entries Explicit build location, Publication reference and Check publication add no presentation eligibility rule and do not change Slide reference numbering.
- `openspec/changes/archive/2026-12-12-add-command-line-automation/specs/suite-foundation/spec.md` no-impact — The archived delta adds the Explicit build location placement; presentation eligibility and the Slide reference sequence are unchanged.
