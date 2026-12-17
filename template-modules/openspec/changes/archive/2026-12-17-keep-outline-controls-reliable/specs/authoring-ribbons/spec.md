## ADDED Requirements

### Requirement: Keep the controls of a block available
Authoring SHALL add the Lecturer controls to a block that is opened as its own view, as to any other block, and SHALL keep the Logseq window responsive while it does so. Authoring SHALL change the classes of Logseq's own elements only when the change has an effect. When a read that builds the controls of a block does not answer within its time limit, Authoring SHALL NOT keep "no controls" as the answer for that block. It SHALL repeat the read a bounded number of times, with a growing delay. An error that is not a timeout SHALL be reported and SHALL NOT be repeated automatically.

#### Scenario: Open a Slide as its own view
- **GIVEN** a Slide whose Lecturer fields without a value are hidden, so that Logseq shows the chip "Show hidden properties" for it
- **WHEN** an author opens the Slide as its own view
- **THEN** the Slide shows its Lecturer controls, the window answers input, and no further attribute change is made to the Slide once the controls are shown.

#### Scenario: Logseq is busy loading a long page
- **GIVEN** a block of a Slide whose controls depend on a read of its parent
- **WHEN** the read of the parent does not answer within its time limit because Logseq is loading a long page, and answers again later
- **THEN** the block shows no controls at first, and shows its controls after a later repetition of the read without any change to the graph or to a setting.

#### Scenario: Logseq stays busy
- **GIVEN** a block whose reads keep running into their time limit
- **WHEN** the repetitions are used up
- **THEN** Authoring stops repeating, shows the message "Inline controls paused" with the reason once, and reads the block again, with new repetitions, at the next change of the graph or a setting.

#### Scenario: A read is refused
- **WHEN** a read that builds the controls fails with an error other than a timeout
- **THEN** Authoring reports the error once and does not repeat the read automatically.
