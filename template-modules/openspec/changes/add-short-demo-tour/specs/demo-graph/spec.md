# Demo graph

## ADDED Requirements

### Requirement: Offer a separate introductory dice lesson

The Demo graph SHALL keep its existing Publications and add “Logseq Lecturer in 18 slides” to the Lecturer demo Publication Group. Its Presentation SHALL contain 18 Slides at full scale, introduce the two-dice experiment by Slide three and show how the lesson is authored and published. Its PDF SHALL contain a worked, explicitly identified example independent of the live rolls.

#### Scenario: Try the short tour
- **WHEN** a viewer opens the short Presentation and presses Roll 100 once on Slide three
- **THEN** the next Slide shows a histogram of 100 samples and Slide six reports 100 samples with an expected mean of 7 for two dice

#### Scenario: Read the lesson offline
- **WHEN** a reader opens the short PDF without starting a Presentation
- **THEN** the reader can compare a prepared sample with the six ordered pairs that total seven and find instructions for generating both outputs

#### Scenario: Keep the reference material
- **WHEN** a maintainer builds the graph and generates the group members
- **THEN** the short Presentation and PDF have their own output directory alongside Logseq Lecturer tour, Cheat sheet and Lightning talk

#### Scenario: Follow the Python example
- **WHEN** a viewer advances the Python example from the roll function to the sample and then goes back
- **THEN** a single listing stays in place and the highlighted lines change from 3–4 to 6–7 and back to 3–4
