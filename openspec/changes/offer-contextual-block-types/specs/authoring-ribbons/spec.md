## MODIFIED Requirements

### Requirement: Offer structural tags during Edit lecture

Authoring SHALL offer Set page as Lecture for an ordinary current page without a Lecturer type when the installed Lecture tag is available. With inline controls enabled it SHALL offer one action on a block without a Lecturer type directly under a Lecture, Chapter for Chapters and slides or Slide for Flat slides. In Chapters and slides, direct children of that Chapter SHALL offer Slide. Chapter and Slide SHALL remain single actions. Deeper rows SHALL receive only the Block choices allowed by the containment requirement below. Reference surfaces and unresolved contexts SHALL receive no action. The action SHALL show a tag symbol and type name in secondary theme text on row hover or focus, use the theme accent on interaction and have no persistent border or fill. Keyboard focus SHALL remain visible. A new Lecture MAY show the first suggestion before hover.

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
- **THEN** the direct child Which sum is most likely? offers Slide and the question below that child has no structural action. Activating Slide stores the installed Slide identity on the title and leaves the question unchanged. The question then offers Block.

#### Scenario: Use a flat outline

- **WHEN** an author selects Flat slides before tagging Predictions
- **THEN** Predictions offers Slide, the nested question has no action and no Chapter is created.

#### Scenario: Move a block before activation

- **WHEN** a block that offered Chapter is moved under a Slide before the action runs
- **THEN** no Chapter tag is written and refreshing replaces the stale action with Block if the Slide is eligible.

## ADDED Requirements

### Requirement: Offer Block types by native containment during Edit lecture

With inline controls enabled, Authoring SHALL offer Block types only on ordinary rows without a direct or inherited Lecturer type. It SHALL verify a Slide under its Lecture for Flat slides or under a Chapter of its Lecture for Chapters and slides. From that Slide to the row's parent, only a chain of Groups with at most one Browser MAY intervene. Missing, ambiguous, cyclic or conflicting ancestry SHALL yield no offer.

| Parent in that path | Primary action | Available types |
| --- | --- | --- |
| Slide or Group outside a Browser | Block | The general menu defined below applies. |
| Browser or Group within a Browser | Browser Pane | Only Browser Pane and Group are eligible. |

The primary action SHALL require its installed tag. Authoring SHALL filter choices to installed, active, concrete types allowed in the current scope. It SHALL omit the disclosure when there are no alternatives. If the primary is unavailable but eligible alternatives exist, it SHALL offer only a menu trigger labelled Choose type. With no choices it SHALL show nothing. Row content SHALL NOT change the default or ranking.

#### Scenario: Write first and decide later

- **WHEN** an author enters a URL, a quote and a paragraph as siblings directly under a Slide in a chaptered Lecture
- **THEN** each eligible row offers Block on hover or focus and none receives a tag from typing. A child of the plain paragraph has no offer.

#### Scenario: Separate a single page from a set of tabs

- **WHEN** an author chooses Browser Pane for Sampling directly under a flat Slide and Browser for Live coding beside it
- **THEN** Sampling has its own pane without an inserted parent. Its explanatory child has no offer. A new row under Live coding offers Browser Pane with Group as its only alternative.

#### Scenario: Distinguish two Groups by their ancestors

- **WHEN** Demo is a Group under a Browser and Examples is a Group directly under the same Slide
- **THEN** a child of Demo offers Browser Pane or Group, including through another Group. A child of Examples offers Block and the general menu. Neither Group changes type.

#### Scenario: Work with a partial installation

- **WHEN** Browser Pane is missing and Group is installed for a child of a Browser
- **THEN** Choose type lists Group alone. After Browser Pane is restored and Group is unavailable, the row shows Browser Pane without a disclosure.

### Requirement: Keep the Block type menu compact and optional

Authoring SHALL reveal a borderless, theme-aware split action on row hover or focus without opening a menu or moving text. The main target SHALL assign the primary type directly. The adjacent disclosure SHALL open one anchored menu on explicit activation only. Opening, navigating and dismissing it SHALL leave graph data, native drafts and existing content formatting intact.

The general menu SHALL present Text, Group, Quote and Table followed by Browser, Browser Pane and App Component in that order after filtering. Text SHALL select the same generic type as Block. Browser SHALL display “Multiple pages, tabs and splits” and Browser Pane “A single web page”. More types… SHALL expose the remaining eligible types only when any remain. Each type SHALL appear once per menu and be identifiable by text alongside its symbol.

Both targets SHALL be separately keyboard reachable with visible focus and meaningful accessible names. Enter or Space SHALL activate the focused target. Arrow keys SHALL navigate the open menu. Escape SHALL return from the secondary list or close the first list and return focus to the trigger. Outside activation SHALL dismiss without redirecting that activation. Only one menu SHALL be open.

#### Scenario: Use a secondary type without cluttering the first list

- **WHEN** an author opens the general menu with the current full Slide schema and navigates to More types…
- **THEN** Bibliography is available in the secondary list only. Logo and the retired Question type appear in neither list. Escape twice restores focus to the disclosure without adding a tag.

#### Scenario: Retain contextual editing

- **WHEN** an author focuses a supported untagged code row directly under a Slide and dismisses its type menu
- **THEN** Code formatting is still available and the code, current formatting values and tags are unchanged.

### Requirement: Verify the chosen Block type before completing assignment

Explicit selection SHALL recheck the graph, row, current tags, ancestor path, Structure and installed choice inside the guarded save. A changed context SHALL reject the stale offer and refresh it. The action SHALL add only the selected native tag, preserve unrelated tags, text and children, verify the result and reuse existing Start values, native type synchronization and editor behavior. Selecting a type SHALL NOT open a destination, start a service or create children.

The pending behavior of structural tag assignment SHALL cover both targets and all mounted copies of the row. The visible status SHALL name the selected type. A failed verification SHALL report the uncertainty and refresh from native state before offering a retry. A detached target or graph switch SHALL close the menu and invalidate its selection.

#### Scenario: A parent moves while a menu is open

- **WHEN** an author opens the general menu under Examples and Examples moves into a Browser before a Quote request executes
- **THEN** the stale request adds no tag. The refreshed row offers Browser Pane and Group.

#### Scenario: Slow assignment across a replacement row

- **WHEN** the author chooses Browser for Live coding and Logseq replaces the row during the write
- **THEN** the replacement shows the pending Browser, both targets reject a second activation and the indicator becomes static after 30 seconds. On verification the row has the Browser tag without an extra generic Block tag and the Browser editor is available.

#### Scenario: Choose the default in one step

- **WHEN** the author activates Block on an answer with an unrelated tag and a nested explanation
- **THEN** the type menu stays closed. The answer gains the generic Block tag, its selector shows Text and the unrelated tag and explanation remain in place.
