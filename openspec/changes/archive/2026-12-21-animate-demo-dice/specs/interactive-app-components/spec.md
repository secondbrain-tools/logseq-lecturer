# Animated sampling

## ADDED Requirements

### Requirement: Show the rolls that form the demonstration distribution
The built-in experiment SHALL record at most 300 rolls per run and stop automatic sampling at that limit. The controls SHALL show the recorded rolls stacked by sum, scaling them to fit while keeping sum labels fixed. Visible additions SHALL fall into place unless reduced motion is requested. Reset or a dice change SHALL clear the display with the sample. Navigation SHALL preserve all recorded rolls independently of animation progress.

#### Scenario: Watch two equal sums
- **WHEN** two rolls show three plus four and five plus two
- **THEN** two rows occupy the column marked seven and the histogram counts two sevens

#### Scenario: End a run during a batch
- **GIVEN** the experiment has 275 samples
- **WHEN** the viewer requests the next batch
- **THEN** the experiment records 25 more rolls, shows 300 samples and accepts no more rolls until reset or a dice change

#### Scenario: Skip the motion
- **WHEN** a viewer with reduced motion requests 100 rolls
- **THEN** the controls show the completed distribution immediately and the summary reports 100 rolls

### Requirement: Inspect shared rolls in generated Presentations
The built-in controls SHALL show the dice count graphically and land the tray on the last recorded faces, including for a batch. Each histogram SHALL initially hide the expected curve and the per-sum 95% prediction range. It SHALL allow independent selection of a sum, units, overlays and replay position. Replay SHALL show prefixes of the recorded sequence without modifying the experiment. Hidden or disposed occurrences SHALL stop replay.

#### Scenario: Compare two portions of one run
- **GIVEN** a viewer has rolled 100 times and two histograms show that experiment
- **WHEN** the viewer selects Expected on the left and moves its slider to the tenth roll
- **THEN** the left chart compares the first ten observations with the model, the right shows all 100 observations without the model and the summary still reports 100

#### Scenario: Reveal a range for one sum
- **WHEN** a viewer selects seven and the 95% range after 100 two-dice rolls
- **THEN** the interval for that count is 10 to 24 and the expected curve remains off until selected
