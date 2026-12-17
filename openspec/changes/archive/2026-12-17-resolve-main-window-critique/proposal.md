# Proposal: resolve-main-window-critique

## Why and outcome

The change `refresh-desktop-appearance` reworked the main window of the Lecturer app. On 2026-12-10 a second Impeccable critique scored it 25/40, up from 15/40, and left 47 findings open (`evidence/impeccable-critique-2026-12-10-second.md`, findings N1 to N49; N6 and N7 were fixed in that change).

During planning on 2026-12-10 the four P1 findings were confirmed against the code. The scratch checks are recorded in `verification.md`.

- **N1, silent Auto-generate.** `AutoGenerator._run` passes a progress callback that discards every message, and it stores `last_error` and `results` without showing them. After a failed automatic generation the switch still reads "Watching for changes".
- **N2, Present without slides.** `publish_readiness.readiness` enables Present for one selected Presentation without checking that a generated Presentation exists. Clicking it then reports `PRESENTATION_UNAVAILABLE`.
- **N3, invisible list cursor.** The focused row of the Publication list is drawn only with the selection colour, which reaches 1.19:1 against the list background.
- **N5, half-typed output folder.** Each keystroke in the Output folder field writes `AppState.export_directory` and invalidates the Auto-generator. Typing `/home` produced four invalidations with the states `/`, `/h`, `/ho` and `/home`.

After this change a lecturer can rely on the main window at the two moments that matter:

- **While editing with Auto-generate on:** the window states when an automatic generation failed or reported problems.
- **Before class:** Present is available only when slides exist. The window says when the slides are recorded as out of date, and one action generates and presents in one step.

The window is fully usable from the keyboard with visible focus, explains its terms, and states the theme Logseq resolves and the state of each Publication in the list.

## Scope and acceptance

In scope, grouped as slices that the user selected on 2026-12-10:

- **A Run feedback:**
  - Automatic generations report their outcome and problems (N1).
  - Problems is reset after a failed run (N9).
  - Failure messages are plain sentences with a way to the Log (N10, N11).
  - The completion line offers a next step (N38).
  - Each Log run section records its outcome (N46).
- **B Present safety:**
  - Present requires a generated Presentation, not the Outputs choice (N2, N28).
  - Present states when the slides are out of date (N12).
  - Publish and Artifacts present through one command (N15).
  - The Artifacts Type column shows the Publication type (N16).
  - A new action **Generate and Present** generates one Presentation when its slides are missing or out of date and then presents it. Generate stays the primary action (user, 2026-12-10).
- **C Keyboard and contrast:**
  - The focused list row is visible (N3).
  - Selected segments, the scrollbar thumb and the disabled Generate label get readable contrast (N4, N31, N32).
  - Tooltips also appear on keyboard focus (N23).
  - Log details can be toggled by keyboard (N24).
  - The connection details dialog follows the window's conventions (N25).
  - Range selection works in the list (N42).
  - Shortcut gaps are closed (N43).
- **D Input safety:**
  - The Output folder takes effect on Return, focus-out or Change… (N5).
  - A double-click does not cancel Generate (N8).
  - The configuration banner is re-checked after Save, can be dismissed for the session and links each issue (N20, N49).
  - Clearing the Log can be undone (N41).
  - Reset to Logseq is disabled without overrides (N45).
  - The Output folder shows its absolute path (N33).
- **E Wording and help:**
  - The header items are named after what they show (N13, N48).
  - Preview and Present are distinguished (N14).
  - Terms are explained (N44).
  - The disconnected state explains the automatic reconnect (N21).
  - Help › Keyboard shortcuts replaces the permanent hint line (N22, N26).
  - Two text defects are corrected (N40, N47).
- **F Layout:**
  - The footer is reduced to status and actions (N27).
  - Sections share one left edge (N29).
  - The list shows whole rows (N30).
  - Table headings are aligned consistently (N34).
  - Problems has an empty state, a scrollable detail and severity marks (N35, N36, N37).
  - The Updated column fits its text (N39).
- **G Workbench information:**
  - Each Publication row shows the recorded state of its latest generation and the problems of its latest run in this session (N17).
  - Removed during Apply: naming the resolved Look (N18). See "Decisions and risks".

Acceptance examples are the scenarios in `specs/suite-distribution/spec.md` of this change.

Not in scope:
- naming the Theme or App preset that Logseq resolves in the Look boxes (N18; removed during Apply on 2026-12-10);
- a Present-first or list-centred redesign of the Publish tab;
- detecting Logseq edits made after the latest generation without generating (the row state is the recorded state of the latest generation);
- screen-reader support beyond keyboard operation;
- a user guide inside the application;
- changes to generation, Preview or the Logseq plugin.

## Owning contexts and architecture

The change adds no domain behavior. It belongs to the `suite-distribution` capability, which owns the packaged desktop application. The work stays in the Tk driving adapter of the desktop composition (`app/gui.py`, `app/ui/*`, `app/artifacts/ui.py`) and in the Auto-generator's reporting (`app/watcher/auto_generator.py`).

One existing boundary is used read-only: the Artifact store, for the recorded generation state.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suite-distribution`: desktop main-window requirements. The change modifies four requirements that `refresh-desktop-appearance` adds and adds six new ones.

## Decisions and risks

- **Sequencing.** This change builds on the unsynced deltas of `refresh-desktop-appearance`. That change must be integrated (its requirements synced) before this change's MODIFIED requirements can be merged. Its Apply also starts from the committed state of that change.
- **User decision (2026-12-10):**
  - Slices A to G are in scope.
  - The reviewer's question on Present-first design was answered with a combined Generate and Present action; Generate stays primary.
- **User decision (2026-12-10, during Apply): "Name the resolved Look" is removed.** Apply found that the resolution needs a full snapshot capture of the selected Publication for each selection (design, "Name the resolved Look"). The user removed the requirement from this change instead of allowing that capture. The Look boxes keep "From Logseq (default)"; N18 stays open.
- **Risk: layout.** Moving Outputs into the configuration area changes the minimum-width layout tests of `refresh-desktop-appearance`. Those tests are adapted, not dropped.
- **Unresolved:** none that blocks planning. ADR assessment: no ADR required (see `architectural-decisions.md`).
