# Delta for suite-foundation

## MODIFIED Requirements

### Requirement: Number Slides by outline position

The suite SHALL assign Slide references as consecutive 1-based positions within a Publication in depth-first native outline order, displayed as `S<number>`. The sequence SHALL include all authored Slides regardless of their Visibility, target eligibility, Slide type or presence in generated lists. It SHALL also include one position immediately before the descendants of each Chapter for which a mode-selected automatic Chapter-start slide is established. The Chapter UUID SHALL identify that position. Numbering SHALL continue across Chapters. Standalone Contents, legacy automatic overviews, Bibliography, and other generated or expanded deck steps SHALL consume no reference positions.

Authoring and Publishing SHALL derive identical results from the same complete graph outline and graph-owned settings, using the shipped defaults of the selected authoring contract when applicable. Publishing SHALL compute references before target filtering. References SHALL be computed for the same presentation eligibility projection regardless of the diagnostic's export target. Publisher-only external overrides SHALL remain outside this reference calculation.

For each Chapter, the calculation SHALL establish presence from the effective Chapter-start mode, Publication presentation output, Chapter and ancestor Visibility, and eligible authored Slides. It SHALL apply the mode, saved local legacy exclusion, empty-list and per-list placed Contents suppression rules of Presentation contents. A Chapter-start slide SHALL consume one position when at least one requested list is established to remain. A confirmed exclusion or absence SHALL consume none. When a relevant unreadable or unresolved input can change the outcome, the Chapter SHALL remain unnumbered and consume no position. A missing, conflicting or ambiguous native order SHALL produce no guessed sequence for the affected Publication. Reference calculation and display SHALL make no graph writes and SHALL require no prior export or Publisher feedback channel.

#### Scenario: Number Slides across Chapters with a hidden Slide

- **WHEN** a Publication contains Chapter 1 with Slides Intro and Goals, then Chapter 2 with Slides Components (Visibility Document only) and Interfaces, and a Contents block before Chapter 1, with no automatic Chapter-start mode enabled
- **THEN** Intro, Goals, Components and Interfaces have the Slide references S1, S2, S3 and S4, and the Contents block has none

#### Scenario: Insert a Slide

- **WHEN** an author inserts a new Slide Scope between Intro and Goals in that Publication
- **THEN** Scope is S2, Goals becomes S3, and Components and Interfaces become S4 and S5, without any graph write caused by numbering

#### Scenario: Number an automatic opening ahead of its Chapter's authored Slides

- **WHEN** Methods follows S5, resolves Presentation roadmap and has an eligible authored Slide
- **THEN** Methods' automatic position is S6 and its first authored Slide is S7 in the outline and in Publisher's diagnostic reference data for the same graph revision

#### Scenario: Keep authored references when an ancestor excludes a Chapter

- **WHEN** Methods follows S5, requests a roadmap, and is inside a Document only branch
- **THEN** Methods consumes no automatic position, its first authored Slide is S6, and the next authored Slide continues from that number

#### Scenario: Reserve one position for the remaining list

- **WHEN** Methods selects Both, a presentation-visible inline Roadmap supplies that list, and a visible Slide is included in Chapter contents
- **THEN** Methods consumes one automatic position for the remaining Chapter contents list. A second eligible placed list supplying Chapter contents removes that position.

#### Scenario: Defer a number for an unresolved inherited mode

- **WHEN** Methods can inherit its opening only from an unreadable graph profile and either a roadmap or Off remains possible
- **THEN** Methods is unresolved and consumes no position. The following authored Slide uses the next reference based on established positions in both deployments.

## ADDED Requirements

### Requirement: Review Slide references when presentation visibility changes

A change affecting Publication outputs, Visibility or its precedence, ancestor eligibility, Slide type fallbacks, placement eligibility, Chapter-start mode, list membership or automatic suppression SHALL assess its impact on Chapter-start reference positions. Its OpenSpec impact artifact SHALL identify the affected rule and either link the updated shared vectors, implementation and user guidance as applicable, or give a reasoned determination that reference results are unaffected. The suite's pull-request verification SHALL enforce a recorded assessment for changes to the owned rules and reviewed implementation surfaces. It SHALL execute the shared reference vectors against both deployments. The gate SHALL also cover changes to the impact registry itself.

#### Scenario: Reject an unreviewed Visibility fallback change

- **WHEN** a proposed change alters the Title Slide Visibility fallback at an owned rule or implementation path and supplies no Slide reference impact assessment
- **THEN** pull-request verification fails and names the affected source and missing assessment

#### Scenario: Verify a change that changes reference positions

- **WHEN** a change to ancestor Visibility can newly exclude a Chapter-start slide, declares that impact and adds a vector with the expected new reference sequence
- **THEN** verification runs the vector in both deployments and fails if either still assigns a position to the excluded Chapter

#### Scenario: Accept an assessed change outside the presentation projection

- **WHEN** a Visibility change affects only document rendering and records why the presentation eligibility and reference sequence stay the same
- **THEN** the impact check accepts that disposition and the shared reference test run remains required
