## ADDED Requirements

### Requirement: Offer structural tags during Edit lecture

Authoring SHALL offer Set page as Lecture for an ordinary current page without a Lecturer type when the installed Lecture tag is available. With inline controls enabled it SHALL offer one action on a block without a Lecturer type directly under a Lecture, Chapter for Chapters and slides or Slide for Flat slides. In Chapters and slides, direct children of that Chapter SHALL offer Slide. No deeper blocks, reference surfaces or unresolved contexts SHALL receive the action. The action SHALL show a tag symbol and type name in secondary theme text on row hover or focus, use the theme accent on interaction and have no persistent border or fill. Keyboard focus SHALL remain visible. A new Lecture MAY show the first suggestion before hover.

Explicit activation SHALL recheck graph, target, structural context and installed identity, add the native tag, verify it and use existing Start values and editor behavior. Discovery and changing Structure SHALL NOT assign tags or rearrange content. Manual tagging remains available.

An inline action SHALL immediately replace its tag symbol with a waiting indicator and prevent another activation for the same block in the same graph across row replacements. After 30 seconds the indicator SHALL become static if the assignment is still pending. Verification SHALL remove the offer. A failed attempt SHALL allow another activation if the block remains eligible.

#### Scenario: Wait for Logseq to tag a Slide

- **WHEN** an author activates Slide on Predictions and Logseq replaces the row while the request is queued
- **THEN** the replacement shows the pending Slide without accepting a second request. After 30 seconds it shows an ellipsis. The author can still activate Slide on Results. Once Logseq confirms the tag on Predictions, its action disappears.

#### Scenario: Clear an initialized Slide type

- **WHEN** the first Slide receives the Title Start value through the inline action and the author clears it before the DB notification is processed
- **THEN** processing the notification leaves Slide type empty and does not repeat the search for the first Slide.

#### Scenario: Organize a page into Chapters

- **WHEN** an author sets Two dice as a Lecture with Chapters and slides and marks Predictions as Chapter
- **THEN** the direct child Which sum is most likely? offers Slide and the question below that child has no structural action. Activating Slide stores the installed Slide identity on the title and leaves the question unchanged.

#### Scenario: Use a flat outline

- **WHEN** an author selects Flat slides before tagging Predictions
- **THEN** Predictions offers Slide, the nested question has no action and no Chapter is created.

#### Scenario: Move a block before activation

- **WHEN** a block that offered Chapter is moved under a Slide before the action runs
- **THEN** no Chapter tag is written and refreshing removes the stale action.
