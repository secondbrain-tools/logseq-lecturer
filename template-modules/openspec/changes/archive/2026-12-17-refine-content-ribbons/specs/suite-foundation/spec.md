# Delta: suite-foundation

## ADDED Requirements

### Requirement: Retire the presentation compatibility inputs

The schema update SHALL retire the presentation fields *Custom block position* (`position`), *Floating position* (`float_position`), *Additional table classes* (`table_custom_classes`) and *Background size* (`background_size`), using the existing retired-input handling and a contract revision under ADR-suite-011. Stored values SHALL remain in the graph and SHALL NOT be converted. Publish generation SHALL ignore them with one warning at their element. The output SHALL equal the output of the same element without those values. The fields that were already retired keep their status.

#### Scenario: Export a block with a floating position
- **WHEN** a Block stores Floating position Top right and Custom block position `left: 2em`, and the author exports the presentation
- **THEN** the Block renders at its ordinary place in the layout, generation reports two retired-input warnings at that Block, and the graph still stores both values.

#### Scenario: Export a table with additional classes
- **WHEN** a Table stores Additional table classes `striped compact` and the author exports both outputs
- **THEN** the table carries none of those classes, generation reports one retired-input warning at the Table, and the table is otherwise rendered as before.

## MODIFIED Requirements

### Requirement: Number Slides by outline position

The suite SHALL assign Slide references as consecutive 1-based positions within a Publication in depth-first native outline order, displayed as `S<number>`. The sequence SHALL include all authored Slides regardless of their Visibility, target eligibility, Slide type or presence in generated lists. It SHALL also include one position immediately before the descendants of each Chapter for which a mode-selected automatic Chapter-start slide is established. The Chapter UUID SHALL identify that position. Numbering SHALL continue across Chapters. Standalone Contents, Bibliography, and other generated or expanded deck steps SHALL consume no reference positions.

Authoring and Publishing SHALL derive identical results from the same complete graph outline and graph-owned settings, using the shipped defaults of the selected authoring contract when applicable. Publishing SHALL compute references before target filtering. References SHALL be computed for the same presentation eligibility projection regardless of the diagnostic's export target. External overrides that exist only in Logseq Lecturer SHALL remain outside this reference calculation.

For each Chapter, the calculation SHALL establish presence from the effective Chapter-start mode, Publication presentation output, Chapter and ancestor Visibility, and eligible authored Slides. It SHALL apply the mode, empty-list and per-list placed Contents suppression rules of Presentation contents. Retired chapter overview values SHALL NOT affect presence. A Chapter-start slide SHALL consume one position when at least one requested list is established to remain. A confirmed exclusion or absence SHALL consume none. When a relevant unreadable or unresolved input can change the outcome, the Chapter SHALL remain unnumbered and consume no position. A missing, conflicting or ambiguous native order SHALL produce no guessed sequence for the affected Publication. Reference calculation and display SHALL make no graph writes and SHALL require no prior export or Logseq Lecturer feedback channel.

#### Scenario: Number Slides across Chapters with a hidden Slide

- **WHEN** a Publication contains Chapter 1 with Slides Intro and Goals, then Chapter 2 with Slides Components (Visibility Document only) and Interfaces, and a Contents block before Chapter 1, with no automatic Chapter-start mode enabled
- **THEN** Intro, Goals, Components and Interfaces have the Slide references S1, S2, S3 and S4, and the Contents block has none

#### Scenario: Insert a Slide

- **WHEN** an author inserts a new Slide Scope between Intro and Goals in that Publication
- **THEN** Scope is S2, Goals becomes S3, and Components and Interfaces become S4 and S5, without any graph write caused by numbering

#### Scenario: Number an automatic opening ahead of its Chapter's authored Slides

- **WHEN** Methods follows S5, resolves Presentation roadmap and has an eligible authored Slide
- **THEN** Methods' automatic position is S6 and its first authored Slide is S7 in the outline and in Logseq Lecturer's diagnostic reference data for the same graph revision

#### Scenario: Keep authored references when an ancestor excludes a Chapter

- **WHEN** Methods follows S5, requests a roadmap, and is inside a Document only branch
- **THEN** Methods consumes no automatic position, its first authored Slide is S6, and the next authored Slide continues from that number

#### Scenario: Reserve one position for the remaining list

- **WHEN** Methods selects Both, a presentation-visible inline Roadmap supplies that list, and a visible Slide is included in Chapter contents
- **THEN** Methods consumes one automatic position for the remaining Chapter contents list. A second eligible placed list supplying Chapter contents removes that position.

#### Scenario: Defer a number for an unresolved inherited mode

- **WHEN** Methods can inherit its opening only from an unreadable graph profile and either a roadmap or Off remains possible
- **THEN** Methods is unresolved and consumes no position. The following authored Slide uses the next reference based on established positions in both deployments.

#### Scenario: Number a Chapter whose retired overview value excluded it

- **WHEN** Methods follows S5, inherits Presentation roadmap, has an eligible authored Slide and still stores the retired Show contents value No
- **THEN** Methods' automatic position is S6 and its first authored Slide is S7, in the outline and in Logseq Lecturer's diagnostic reference data.
