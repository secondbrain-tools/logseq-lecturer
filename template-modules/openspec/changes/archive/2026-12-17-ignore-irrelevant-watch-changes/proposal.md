# Proposal: ignore-irrelevant-watch-changes

## Why and outcome

With "Auto-generate on change" on, the Lecturer app generates more often than the lecturer's edits explain. Two causes are established or likely:
- **Start:** turning Auto Generate on, which also happens at every start since the switch is remembered, runs one generation, and the first dependency check then counts as a change. The first run is cancelled and a second one starts, although nothing changed (`verification.md`, planning evidence).
- **Timestamps:** the dependency check hashes whole Logseq rows, including `updated-at` and `created-at`, for the Publication's blocks and for context rows such as the containing page and referenced pages. The export reads neither field. Logseq very likely updates a page's `updated-at` when any block on it is edited, so edits outside the Publication can start a generation. This has not been observed on a real graph yet.

Outcome: one generation when Auto Generate is turned on, then generations only for changes that can affect the output. Each automatic run says in the Log why it started, so a remaining unexpected trigger can be traced.

## Scope and acceptance

In scope:
- the first dependency check sets the comparison value and starts nothing;
- timestamp fields are left out of the dependency check;
- each automatic run reports its reason: Auto Generate turned on, the number of changed blocks per Publication, changed files, changed templates, or a changed selection.

Acceptance examples are the scenarios in `specs/suite-foundation/spec.md` of this change.

Not in scope:
- the quiet time before a run: by the lecturer's decision of 2026-12-11 it stays 100 ms, as "Schedule automatic updates promptly" (change `accelerate-generation-and-preview`) requires;
- skipping the run at start when nothing changed since the last session (a stored comparison value), which the lecturer did not choose;
- narrowing context rows to the fields the export reads: leaving out the timestamps keeps every content change and is the safer first step.

## Owning contexts and architecture

The change belongs to `suite-foundation`, whose Publishing owns automatic updates. The work stays in the watcher adapters `app/watcher/page_monitor.py` and `app/watcher/auto_generator.py`, and in `app/ui/auto_generate_ui.py`, which writes the reason into the Log.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suite-foundation`: one added requirement, "Start automatic updates only for relevant changes".

## Decisions and risks

- **Leave out timestamps, keep everything else.** No app code reads `updated-at` or `created-at`; every other field of every row still counts.
- **A short blind spot at start.** An edit made between the start's generation reading Logseq and the first dependency check (a fraction of a second) is not seen until the next edit. The previous double run covered it by accident.
- **Sequencing.** Apply starts from commit `6d2fa8e`. `accelerate-generation-and-preview` and `refresh-auto-preview-before-pdf` add other requirements about Auto Generate; this change does not modify them.
- **Unresolved:** none. ADR assessment: no ADR required (see `architectural-decisions.md`).
