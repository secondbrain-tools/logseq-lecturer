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

#### Scenario: Compare a prediction with the sample
- **WHEN** a viewer predicts seven on Slide 3, rolls two dice and advances to Slide 4
- **THEN** the viewer can compare the tallest bar with seven, and the histogram keeps the sample from Slide 3

#### Scenario: Try speaker view
- **WHEN** the presenter presses S on Slide 15 with pop-ups allowed
- **THEN** a separate window shows Slide 15, the next Slide, a timer and a prompt to ask what the audience can see
- **AND** the audience view and printed handout omit that prompt
- **WHEN** the presenter advances in the speaker window
- **THEN** the audience sees Slide 16

#### Scenario: Compare screenshots and open the chart deliberately
- **WHEN** a viewer advances twice on Slide 8
- **THEN** the captions below the three images read “Figure 1: Plain Logseq”, “Figure 2: Compact controls” and “Figure 3: Slide ribbon” in sequence
- **WHEN** the viewer clicks just left of the chart on Slide 9
- **THEN** no enlarged image opens
- **WHEN** the viewer reveals the layout controls
- **THEN** the chart stays in place above the controls and both images occupy at least four fifths of the left column

#### Scenario: Mark a detail on the enlarged grid
- **WHEN** a presenter clicks the square grid on Slide 11 in a 1280 by 720 browser window
- **THEN** the grid measures 720 by 720 pixels on a dark backdrop without a close button
- **WHEN** the presenter presses R, drags over the grid and presses C
- **THEN** the rectangle appears and clears while the image stays open
- **WHEN** the presenter clicks the image or backdrop or presses Escape
- **THEN** Slide 11 returns with its previous step and no image annotations
