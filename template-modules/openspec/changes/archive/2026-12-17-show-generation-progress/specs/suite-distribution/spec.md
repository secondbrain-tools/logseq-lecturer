## ADDED Requirements

### Requirement: Show the progress of a desktop generation

While Generate, Generate and Present or the generation of a first Preview runs, the main window SHALL show a progress bar and, below it, a step line. Each export step of the chosen outputs SHALL own a share of the bar sized by the step's typical duration. The bar SHALL move to the start of a step's share when the step begins and SHALL keep moving during the step without reaching the end of its share before the next step begins. The bar SHALL never move back and SHALL be full only when the run has finished. The step line SHALL name the current step in interface words, its number, the number of steps and the time since the run started; with several Publications it SHALL also name which Publication of how many is exported. After Cancel the step line SHALL say "Cancelling after the current step…" until the run ends. The technical step messages SHALL stay in the Log.

#### Scenario: One Presentation with slides and PDF

- **GIVEN** the outputs "Slides + PDF" and one selected Presentation
- **WHEN** Generate runs and the export begins preparing the slides, four seconds after the run started
- **THEN** the bar is more than one fifth and less than one half full, the step line reads "Preparing the slides… · step 3 of 8 · 4 s", and the Log contains "Prepare presentation — started"

#### Scenario: A long step keeps moving

- **GIVEN** a run that began compiling the PDF and reports nothing for ten seconds
- **WHEN** the window updates during those ten seconds
- **THEN** the bar moves further than where the compile step began, it stays below where the compile step ends, and the step line's seconds count on

#### Scenario: Slides only

- **WHEN** Generate and Present runs for one Presentation
- **THEN** the steps are reading the publication settings, loading the exporter, preparing the slides, building the slides and writing the output files, and the step line counts "of 5"

#### Scenario: Several Publications

- **GIVEN** three selected Presentations
- **WHEN** the second Presentation's slides are being prepared
- **THEN** the step line starts with "Publication 2 of 3 ·" and the bar is more than one third and less than two thirds full

#### Scenario: A run ends

- **WHEN** the run completes, fails or is cancelled
- **THEN** the bar never showed less than at any earlier moment of the run, and it was full only after the run completed
