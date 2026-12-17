# Proposal: show-generation-progress

## Why and outcome

A generation of one Publication takes about ten seconds or more: reading the Publication from Logseq, loading the exporter, preparing and building the slides and the document, writing the files and compiling the PDF. During that time the main window's progress bar stays empty, because it counts only finished Publications, and the line below it shows raw log messages such as "presentation: capture template resources — started". The lecturer cannot tell whether the run moves or hangs.

Outcome: the progress bar advances with each step of the export and keeps moving slowly during a long step, without claiming more than has been done. The line below it names the step in interface words, how many steps there are and how long the run has taken. The raw messages stay in the Log.

## Scope and acceptance

In scope:
- **Steps:** the steps of one Publication's export, which `app/native_processor.py` already reports: reading the publication settings, loading the exporter, preparing the slides and the document, building them, writing the output files and compiling the PDF. Only the steps of the chosen outputs count: "Slides only" has five steps, "Slides + PDF" eight.
- **Bar:** each step owns a share of the Publication's part of the bar, sized by its typical duration. The bar moves to the start of a step when the step begins, and moves on during the step towards, but never to, the step's end. It never moves back and is full only when the run has finished.
- **Step line:** for example "Preparing the slides… · step 3 of 8 · 4 s"; with several Publications it starts with "Publication 2 of 3 ·". "Cancelling after the current step…" stays until the run ends.
- **Runs:** Generate, Generate and Present, and the generation of a first Preview, which share the main window's progress bar.

Acceptance examples are the scenarios in `specs/suite-distribution/spec.md` of this change.

Not in scope:
- the duration of the export itself;
- a progress bar for automatic generations, which run without one; their steps stay in the Log;
- a remaining-time estimate: step durations vary too much between Publications for an honest one.

## Owning contexts and architecture

The change belongs to the `suite-distribution` capability, which owns the packaged desktop application. It adds no domain behaviour and does not change the export or its messages. The work stays in the desktop composition:
- a pure step model, `app/ui/run_progress.py`, without `tkinter`;
- `app/ui/ui_calls.py`, which knows the Publications and outputs of a run and reports steps to an optional observer;
- `app/gui.py`, which shows the bar and the step line.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suite-distribution`: one added requirement, "Show the progress of a desktop generation".

## Decisions and risks

- **Steps from existing messages.** The model recognises the steps by the labels of `timed_step` in `app/native_processor.py`. A test runs a real export and checks that every step is recognised in order, so a renamed step fails a test instead of freezing the bar.
- **Moving within a step.** The bar approaches the step's end on an exponential curve and stops at nine tenths of the step's share. A step that takes much longer than usual therefore slows down visibly but never fills the bar.
- **Sequencing.** The change builds on the unsynced deltas of `refresh-desktop-appearance`, `resolve-main-window-critique`, `add-dark-colour-scheme` and `add-tray-icon`. Its Apply starts from commit `a972c97` with the test-isolation fix of `add-tray-icon` in the working tree.
- **Unresolved:** none. ADR assessment: no ADR required (see `architectural-decisions.md`).
