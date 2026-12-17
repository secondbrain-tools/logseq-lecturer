## ADDED Requirements

### Requirement: Start automatic updates only for relevant changes

When Auto Generate is turned on, Publishing SHALL run one generation for the selected Publications. After that it SHALL start an automatic generation only when a selected Publication, a row it depends on, an asset it uses or a template changes, or when the selection changes. Publishing SHALL compare the content of the rows a Publication depends on, without the times at which Logseq recorded that a row was created or updated; a change of those times alone SHALL NOT start a generation. Each automatic generation SHALL report why it started: that Auto Generate was turned on, the number of changed blocks per changed Publication and whether its files changed, that templates changed, or that the selection changed. The desktop application SHALL show that reason in the run's Log section.

#### Scenario: Turn on Auto Generate without edits

- **GIVEN** a selected Presentation that is not edited
- **WHEN** the operator turns on Auto Generate and waits five seconds
- **THEN** exactly one generation runs, it is not cancelled, and its Log section says "Auto-generate was turned on"

#### Scenario: Only a timestamp changes

- **GIVEN** Auto Generate is on for a Presentation and its first generation has finished
- **WHEN** Logseq records a new update time on the page that contains the Presentation, without changing any other field
- **THEN** no generation starts

#### Scenario: Edit one block

- **GIVEN** Auto Generate is on for the Presentation "Intro" and its first generation has finished
- **WHEN** the operator changes the text of one block of "Intro"
- **THEN** one generation runs and its Log section says "1 block changed in “Intro”"
