# Architectural decisions for command-line automation

## Assessment

| Choice / existing ADR | Disposition | Reason / actual status |
| --- | --- | --- |
| CLI contract, settings source, retirement of `export`/`collect` and shared application boundary | New ADR | Durable, consequential choices for every script and both adapters. [ADR-suite-014](architectural-decisions/ADR-suite-014.md) is Proposed. |
| ADR-suite-009 Resolve readable artifact locations by identity metadata | Reuse existing | The Explicit build location uses the same ownership metadata; it adds no lookup through the registry, so the lookup decision is unaffected. |
| ADR-suite-010 Stage and install direct exports with optional Generation history | Reuse existing | Explicit placement is direct-only and reuses staging and the installation journal. |
| ADR-suite-004 Update the stable filesystem build incrementally | Reuse existing | Incremental installation applies unchanged to the explicit directory. |
| Moving Tk-free rules into `app.application` | No ADR required | Applies the adopted architecture policy (inward dependencies, composition at the edge). |
| Command names and option spelling | No ADR required | Reversible details owned by the spec delta. |

## Records and publication mapping

| Existing record / inspected basis | Change-local record | Maintained target / supersession |
| --- | --- | --- |
| Implementation map § Capture snapshot, Current-build publication; `app/cli.py` | [ADR-suite-014](architectural-decisions/ADR-suite-014.md) | `openspec/specs/suite-foundation/architecture/ADR-suite-014.md`; handbook `openspec/system-architecture/adr-suite-014.md`, `architectural-decisions.md`, `SUMMARY.md`. Supersedes nothing. |

## Consistency and unresolved decisions

The ADR, the spec delta's output and exit code requirement and design D1–D4 state the same choices. Check the number ADR-suite-014 against active changes again at integration (006, 008, 012 and 013 are taken by active changes; `refresh-auto-preview-before-pdf` reuses 011 and must be resolved by its own change). Acceptance of the ADR by the maintainer is required before slice 2.
