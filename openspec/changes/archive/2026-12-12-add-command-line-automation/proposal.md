# Proposal for command-line automation

## Why and outcome

Operators who script Logseq Lecturer, for example in a course build, a scheduled job or a CI pipeline, can today only run two commands: `export` for one Publication identified by graph and Publication UUID, and `collect` for retention. Everything an operator does to find out *what* to export, *with which appearance* and *where the result lands* still requires the desktop app. The desktop app reads its own settings file, while `export` ignores it unless `--config` names a file. The operator therefore copies UUIDs from the desktop app and repeats settings on the command line.

The outcome is a non-interactive command line interface that covers the operator use cases of the desktop app through the same Publishing application boundary:

- **Query** the connection and graph, Publications (Presentations and Documents), curated Publication Groups and the parent-page hierarchy, the composition catalog (Templates, Themes, Presets and App Presets per output), settings, the Current builds in an output directory and every path the app uses.
- **Generate** one or more Publications, a Publication Group or a parent-page branch with the same request overrides as the desktop app (outputs, Theme per output, Template per output, Preset, App Preset), incremental or forced, into the configured output directory, another output directory, or an operator-chosen directory in which the Presentation's `index.html` sits at the top level.
- **Check** a Publication through Capture snapshot and Plan output without writing output, reporting the same readable problems as the desktop Problems list.
- **Operate** the remaining desktop tasks that make sense without a window: follow changes and regenerate (Auto-generate), serve a live Preview, copy a bundled Template, read and change settings, and collect unreferenced artifacts (`outputs collect`).
- **Replace** the two existing commands: `generate` supersedes `export`, and `outputs collect` replaces `collect`, so every command follows the same settings, output and exit code rules.

Every command gives a readable text result for people and a versioned JSON result for programs, with documented exit codes. The beneficiaries are operators and integrators; authors keep using the Logseq plugin and the desktop app.

Established terms used here are defined at their owners: Publication, Capture snapshot, Plan output, Publish direct output, Publish generation, Current build, Generation, Template, Theme, App Preset, Diagnostic, Source location, Select presentations and Copy template (see the [glossary](../../system-architecture/glossary.md)). This change proposes three additions, assessed in [domain-model-changes.md](domain-model-changes.md): the *Publication reference*, the *Explicit build location* and the process *Check publication*. The command vocabulary is technical, not domain language.

## Scope and acceptance

Acceptance examples (exact syntax is fixed in the [spec delta](specs/command-line-automation/spec.md) and [design](design.md)):

1. `logseq-lecturer publications list --type presentation --format json` lists every eligible Presentation of the open graph with its key, title, outputs and parent-page path, using the token and URL from the desktop settings file without further options.
2. `logseq-lecturer publications list --by-parent` prints the same tree the desktop **Group by parent page** view shows, including **Ungrouped** and unresolved-ancestry markers.
3. `logseq-lecturer groups list` lists the curated Publication Groups and their member Publications in native order.
4. `logseq-lecturer themes list --output document` lists exactly the Theme IDs the desktop document Theme menu offers for the same template roots.
5. `logseq-lecturer generate "Intro to Graphs" --theme campus --outputs presentation` resolves the title to one Publication, exports it incrementally with the Theme `campus` and reports the Current build paths; the build is identical to a desktop Generate with the same choices. `--force` performs a full run, which the desktop app does not offer.
6. `logseq-lecturer generate --group "Software Design" --output-dir /srv/courses` exports each member into the allocated readable locations under `/srv/courses/builds/`.
7. `logseq-lecturer generate "Intro to Graphs" --into ./site --outputs presentation` installs the Presentation so that `./site/index.html` opens the deck; a second run updates the same directory incrementally; a run into a non-empty directory owned by nothing or by another Publication fails without changing it.
8. `logseq-lecturer check "Intro to Graphs"` exits with the problem exit code and prints the same summaries and Source locations as the desktop Problems list, and writes no output.
9. `logseq-lecturer version` reports the app, the plugin version released with it, Typst, the Logseq host and graph, the installed plugin version when Logseq reports it, and whether the graph's Lecturer schema matches what this app expects; `version --check` fails a CI job when it does not.
10. `logseq-lecturer outputs list --format json` reports the same Current builds, names, status and entrypoints as the desktop Artifacts tab, including entries hidden with **Remove from list** when `--all` is given.
11. `logseq-lecturer paths` reports the settings file, desktop state file, output directory, `builds/` and `artifacts/` roots, template roots, built-in catalog and session storage directory.
12. An ambiguous title reports every matching Publication key and exits with the reference exit code.
13. `logseq-lecturer export …` and `logseq-lecturer collect …` exit with code 2 and name the replacement command (`generate --format json`, `outputs collect`). `generate --format json` reports the same build fields as the former `export` report (`outputMode`, `generationId`, `revision`, `build.directory`, `build.entrypoints`, `targets`), and `outputs collect` performs the same retention as the former `collect`.

Non-goals:

- Opening the presentation window (**Present**) and interactive App Preset runtimes. They need a desktop session; the CLI reports the paths and a Preview URL instead.
- Authoring: installing the Logseq schema or editing Publication properties remains with the plugin.
- Reload schema: each CLI run opens a new session and reads the current schema.
- Creating or editing Templates other than Copy template; managing desktop window state; deployment or upload to web servers.
- Changing the allocation rules, the direct installation guarantees or the Generation lifecycle. The Explicit build location reuses them.

Compatibility and failure limits: commands never prompt; a missing token, an unreachable host, an incompatible host or a file graph fail with the existing connection codes. Writing commands (`generate`, `settings set`, `templates copy`, `outputs collect`) hold the same locks as the desktop app, so a concurrent desktop export cannot corrupt a build. `settings set` refuses values that the desktop Settings dialog would refuse.

## Owning contexts and architecture

Publishing owns every process in scope. Authoring is unaffected. The CLI is a driving adapter in the Publishing composition, as `app.cli.main` already is according to the [implementation map](../../specs/suite-foundation/architecture/implementation-map.md). Use cases that today exist only as methods of the desktop composition (`app.ui.ui_calls.UiCalls`) or in Tk modules move into a Tk-free Publishing application boundary that both the desktop adapter and the CLI call. The CLI must not import Tk, `app.gui` or `app.ui`. The existing Python architecture check and its negative controls are extended to enforce this. `NativeProcessor` stays the composition boundary for export.

## Capabilities

### New Capabilities

- `command-line-automation`: the operator-facing command contract: global options and settings resolution, Publication references, the query, generate, check, watch, preview, settings, template copy and outputs collect commands, output formats, the versioned JSON envelope, exit codes, and the retirement of `export` and `collect`.

### Modified Capabilities

- `suite-foundation`: *Allocate readable output locations* and *Publish direct output* gain the Explicit build location as an alternative placement in direct mode. Allocation, ownership, incremental installation and recovery rules are otherwise unchanged.
- `presentation-selection`: *Select presentations by parent page* is today scoped to the desktop picker. It gains a command-line entry that lists the same grouping, so the grouping rule has one home and two driving adapters.

Unchanged with reasons are listed in [impact.md](impact.md).

## Decisions and risks

Recommended decisions, to be confirmed before Apply (they are recorded in [architectural-decisions.md](architectural-decisions.md) and [design.md](design.md)):

- **D1 Settings source.** All commands read the same settings file as the desktop app by default; `--config` and `LOGSEQ_LECTURER_CONFIG` select another file. Every value resolves option → environment variable → settings file → built-in default, so an omitted `--output-dir` uses the settings' `output-dir`. This applies to every command, because `export` and `collect` are retired (D5).
- **D2 Output contract.** Text output by default; `--format json` emits one JSON document with `schema: "logseq-lecturer/cli-v1"`. Stable exit codes: 0 success, 1 operation failed or problems found, 2 usage error, 3 Logseq unavailable, 4 reference not found or ambiguous. New ADR-suite-014 (proposed).
- **D3 Explicit build location.** A flat layout: Presentation closure with `index.html` at the top, PDF named from the Publication title beside it. Ownership metadata and the direct installation journal live in the directory as for allocated builds. Direct mode only, one Publication per run. It is not registered in the output directory, so the desktop Artifacts tab and live Preview do not follow it.
- **D5 Retire `export` and `collect`.** Product version 0.10.0 has no known external scripts; the only consumers are in this repository (the Logseq end-to-end helper `apps/lecturer-plugin/tests/e2e/installed-export.py`, `tests/native/test_cli_problems.py`, the release package check and the README). They move to `generate --format json` and `outputs collect`. The old command names remain recognized only to print the replacement and exit 2, for one release; removing that hint is a later clean-up. `generate` gains `--artifact-root` and `--outputs none` so that every `export` request has an equivalent.
- **D4 Shared application boundary.** Move Tk-free use cases out of `UiCalls` into `app.application`; `UiCalls` delegates.

The inventory also found rules the CLI needs inside Tk modules: settings validation and clamping in `app/ui/config_ui.py`, Copy template orchestration, the same-Theme rule in `app/ui/publish_page.py`, the Artifacts display helpers in `app/artifacts/ui.py`, problem grouping, version lookup and the Preview staleness check in `app/gui.py`. Slice 1 moves them before any command depends on them.

Risks: the desktop app and the CLI may run concurrently against one settings file and one output directory (mitigated by existing locks and an atomic settings write); title references are ambiguous by nature (mitigated by exact matching and the reference exit code); `watch` and `preview` are long-running and must stop cleanly on SIGINT/SIGTERM; moving logic out of `UiCalls` touches code that the active `resolve-main-window-critique` change is editing, so Apply must start after that change is committed or rebase on it.

Open questions (each blocks the named slice only):

- Q1 Should `--into` also accept both outputs with the PDF beside `index.html` (recommended), or require one output per directory? Blocks slice 5.
- Q2 Should a CLI-generated build be visible in the desktop Artifacts tab when it is generated into the desktop output directory? It already is, because the CLI uses the same allocated locations; confirm no extra registration is wanted. Blocks nothing.
- Q4 The app cannot read the installed plugin version today: the plugin keeps its version and installed schema fingerprint in plugin-local storage, not in the graph. The plan reads it best-effort through the host's plugin information (to be verified against Logseq 2.0.2 in task 2.2) and otherwise reports `unknown`. The reliable signal is the graph schema state, derived from the native definitions the app already reads at connection. Writing the plugin version into the graph would be an Authoring change and is not planned. Blocks nothing.
- Q3 Is `present` (opening the presentation window from the CLI) wanted despite needing a desktop session? Currently a non-goal.
