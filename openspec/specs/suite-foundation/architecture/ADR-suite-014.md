# ADR-suite-014: Drive Publishing from a versioned command-line contract over the shared application boundary

Status: Accepted  
Date: 2026-12-12  
Scope: Publishing

## Context

Logseq Lecturer has two driving adapters: the Tk desktop app and a minimal CLI (`export`, `collect`). The desktop use cases live partly in `UiCalls` and in Tk modules, and the CLI resolves settings differently (no default settings file, no YAML template roots, mandatory `--artifact-root`, full run by default). Operators want to automate close to all desktop use cases. Scripts depend on stable output and exit codes; the existing `export` JSON report is already described by the artifact lifecycle companion contract.

## Decision

1. Both driving adapters call one Tk-free Publishing application boundary (`app.application`). The CLI must not depend on `tkinter`, `app.gui` or `app.ui`; the Python architecture check enforces this with negative controls.
2. All commands read the desktop settings file by default, overridable by `--config` or `LOGSEQ_LECTURER_CONFIG`; run options never persist. The desktop window state (`state.json`) is not a CLI input.
3. All commands print text by default and, with `--format json`, one JSON document with `schema: "logseq-lecturer/cli-v1"`. Members may be added within v1; renames, removals or meaning changes require `cli-v2`.
4. Exit codes 0 success, 1 failed/problems, 2 usage or settings, 3 Logseq unavailable, 4 reference not found/ambiguous, 130/143 on signals.
5. `export` and `collect` are retired in favour of `generate` and `outputs collect`. For one release the old names only print the replacement command and exit 2. The CLI report fields that the artifact lifecycle contract defines keep their names and meaning inside the per-Publication `generate` result.

## Alternatives considered

- *Keep `export` and `collect` unchanged as legacy commands*: no migration, but two commands with different defaults (full vs. incremental run, required `--artifact-root`, settings ignored) and a second report contract. Rejected; the only known consumers are in this repository.
- *Change `export` in place to the new behaviour*: keeps the name but silently redirects existing scripts' output once a desktop settings file exists. Rejected in favour of an explicit failure with a replacement hint.
- *JSON by default*: matches `export`, but makes interactive queries hard to read. Rejected in favour of an explicit `--format json`.
- *CLI calls `UiCalls` directly*: least code, but ties the CLI to desktop window state and a composition module in `app.ui`. Rejected.
- *Separate executable*: duplicates packaging and qualification. Rejected; the console script already exists.

## Consequences

- One contract to keep compatible (`cli-v1`) instead of two; the command-line contract tests (`tests/native/test_cli_contract.py`, `test_cli_retired.py`) guard it.
- Scripts outside the repository that call `export` or `collect` fail with exit 2 and must be migrated; the hint gives the replacement.
- Desktop code becomes thinner; logic moved out of Tk modules gains unit tests.
- Two writers (desktop and CLI) can now act on one settings file; settings writes become atomic.

## References

Requirements: `openspec/specs/command-line-automation/spec.md`. Bindings: `openspec/specs/suite-foundation/architecture/implementation-map.md`. Change: `add-command-line-automation` (archived). Related: ADR-suite-009 (identity-based locations), ADR-suite-010 (direct exports).
