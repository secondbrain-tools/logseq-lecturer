# Presentation Contents Specification

## Purpose

Publishing derives orientation and slide-title lists from the target plan during Plan output. This capability starts after presentation settings and eligible authored content are known. Its planning result is complete when the ordered entries, destinations, and generated placements are fixed for rendering. Publish generation renders the result within the requested presentation.

## Requirements

### Requirement: Select presentation contents at a chapter start

Plan output SHALL accept an optional presentation-only Chapter-start slide choice of Off, Presentation roadmap, Chapter contents, or Both. Chapter overrides Publication and applicable Publication defaults using the existing settings precedence. An explicit Off SHALL suppress generated chapter-start contents while preserving authored slides and placed Contents. An inherited Off SHALL suppress generation unless a Chapter provides a local choice. If no mode resolves, Plan output SHALL generate no automatic chapter-start contents. Retired chapter overview values SHALL take no part in this selection under "Retire the chapter overview inputs". New presentation values SHALL have no effect on the document's main contents or explicit document Contents.

An opted-in automatic slide SHALL appear before the Chapter's ordinary slide content and SHALL require at least one eligible authored Slide in that Chapter.

#### Scenario: Inherit a roadmap and opt out of one chapter
- **WHEN** a Publication selects Presentation roadmap and Methods selects Off
- **THEN** eligible chapters inherit a roadmap, Methods has no automatic contents slide, and Methods' authored slides remain in place.

#### Scenario: Preserve a local exclusion during adoption
- **WHEN** a Publication selects Both and Methods still stores the retired Show contents value No with no local mode, and the author then selects Off on Methods
- **THEN** before the selection Methods receives the inherited automatic contents slide and generation reports a retired-input warning at Methods; after the selection Methods has no automatic contents slide, and the retired value remains in the graph.

#### Scenario: Open and export a publication saved before the new fields
- **WHEN** a saved Publication enables automatic contents for both outputs through the retired chapter overview fields and no Chapter-start slide mode resolves
- **THEN** no automatic chapter-start contents slide and no chapter-local list is generated in either output, authored Slides and placed Contents keep their positions, and generation reports the retired inputs.

### Requirement: Use the presentation's chapter order for orientation

A Presentation roadmap SHALL list Chapters in presentation order, once per Chapter occurrence with at least one authored Slide in that Chapter in the presentation plan. Each entry SHALL navigate to that Chapter's first eligible authored Slide. A Slide excluded from contents may still be that destination. Highlight current chapter defaults to Yes. When enabled, Publishing SHALL distinguish the Chapter at the placement as current and expose that state visually and to assistive technology. Other entries SHALL remain identifiable as earlier or later through their order. For a roadmap outside a Chapter, or with highlighting turned off, no entry SHALL be marked current. Publishing SHALL use occurrence identity for ordering, membership and destinations independently of displayed titles.

#### Scenario: Orient the audience in the middle of a deck
- **WHEN** a roadmap at the start of Methods is exported for Introduction, Methods and Results, with an additional hidden Chapter between Methods and Results
- **THEN** it shows Introduction, Methods, Results, marks only Methods current, and selecting Results opens its first eligible authored Slide.

#### Scenario: Distinguish two chapters with the same name
- **WHEN** a publication contains two Chapters titled Practice and the roadmap is placed in the second
- **THEN** both Practice entries appear in order, only the second is current, and their links open different Slides.

### Requirement: Curate chapter contents independently of deck membership

Chapter contents SHALL list the eligible authored Slides of its containing Chapter in presentation order and link to their occurrences. It SHALL honor the existing Slide Include in contents control and exclude generated slides. A Slide omitted from the list SHALL remain in the presentation when otherwise eligible. Including or excluding Slide titles SHALL have no effect on the roadmap's Chapter entries. When an explicitly selected mode has no entries for a requested list, Publish generation SHALL omit that list and its heading. If neither requested list remains, Publishing SHALL omit the automatic slide or the generated portion of an authored placement.

#### Scenario: Omit every slide title from Chapter contents
- **WHEN** all slides in Methods have Include in contents set to No and the Methods chapter-start mode is Both
- **THEN** the Methods slide contains the roadmap alone, Methods is marked current, and the omitted slide titles remain reachable as slides in the deck.

#### Scenario: Omit an empty automatic slide
- **WHEN** Methods has presentation slides but all their titles are excluded and its explicit mode is Chapter contents
- **THEN** there is no automatic contents slide or empty heading before the first Methods Slide.

### Requirement: Place and compose presentation contents

Plan output SHALL support the same presentation modes on existing explicitly placed Contents blocks. With the new mode unset, the block SHALL retain its existing scope, output and rendering behavior. A block inside a Slide SHALL render its selected lists within that Slide. A standalone block SHALL use its existing generated-slide placement. Chapter contents and Both SHALL require a containing Chapter. A legacy chapter-scoped block continues to satisfy the chapter-list portion of automatic generation. A placed block selecting a new list SHALL suppress only the corresponding automatic list for its containing Chapter in the same target. Suppression SHALL apply only to lists with entries from placed blocks that survive target filtering. Off SHALL omit only generated contents and preserve any authored children or notes.

When both lists are present, Publish generation SHALL render them in one placement. Side by side is the default layout and SHALL place the roadmap to the left of Chapter contents when the available width fits both lists. Stacked SHALL put the roadmap first and Chapter contents below. Reading and keyboard order SHALL be roadmap before Chapter contents in both layouts. When the columns cannot fit, Logseq Lecturer SHALL use the stacked order and preserve access to both lists. A placement with only one nonempty remaining list SHALL render it at the available width. An existing optional contents image SHALL accompany the remaining list composition using its configured position. A placement with no rendered list SHALL require no asset for its contents image.

#### Scenario: Show both lists within one slide
- **WHEN** a Methods Slide contains a placed Contents block selecting Both and Side by side, with entries in both lists and room for columns
- **THEN** the slide displays Presentation roadmap on the left and Methods slide titles on the right, in that keyboard order, and no duplicate automatic contents slide precedes it.

#### Scenario: Place only the roadmap while retaining automatic chapter contents
- **WHEN** Methods inherits Both and a Methods Slide contains a visible presentation-only Contents block selecting Presentation roadmap
- **THEN** the chapter starts with only Chapter contents, the authored placement shows the roadmap, and the document's generated contents is unaffected.

#### Scenario: Keep automatic lists when an authored placement is filtered out
- **WHEN** Methods inherits Both and a placed Presentation roadmap block belongs to a document-only Slide
- **THEN** the Methods chapter-start slide still shows both lists in the presentation.

#### Scenario: Show a roadmap before the first chapter
- **WHEN** a publication-level Contents block selects Presentation roadmap and is placed before Introduction
- **THEN** it lists the eligible Chapters without marking one current or suppressing later chapter-start roadmaps.

#### Scenario: Reject a chapter-dependent block without a chapter
- **WHEN** a Contents block outside every Chapter selects Both and is included in the presentation
- **THEN** export reports which placement requires a Chapter and the current committed generation is preserved.

#### Scenario: Retain authored content with the generated lists disabled
- **WHEN** a Contents block within a Slide selects Off and has an authored child paragraph and a speaker note
- **THEN** the Slide retains both authored items, shows no generated list at that block, and the Chapter's automatic settings continue to apply.

### Requirement: Set the headings of presentation contents lists

Plan output SHALL resolve a separate plain-text heading for each nonempty list in the selected presentation mode. For automatic contents, a Chapter override SHALL take precedence over the Publication and applicable DesignProfile defaults. A placed Contents block SHALL use a local override or the Publication and applicable DesignProfile defaults for the same list. When no nonblank heading resolves, Publish generation SHALL use Presentation roadmap or Chapter contents, respectively. Publish generation SHALL use the resolved text for the visible heading and the list navigation's accessible name. Headings SHALL preserve entry text, order, destinations and current Chapter marking. Legacy presentation lists and document contents SHALL retain their existing headings.

#### Scenario: Name each list independently
- **WHEN** a Publication sets Roadmap and In this chapter as its respective headings, Methods overrides the second heading with In Methods, and Results places a Contents block in Both mode with the local roadmap heading Course outline
- **THEN** Methods' automatic slide shows Roadmap and In Methods, the placed lists in Results are named Course outline and In this chapter, and each accessible navigation name matches the visible heading.

### Requirement: Apply the effective transition to generated contents slides

Publish generation SHALL use the same effective transition as a standard authored Slide without a local override at the location of a mode-selected automatic chapter-start or standalone Contents slide. The presentation renderer SHALL support that transition entering and leaving the generated slide, in forward and backward navigation. Explicit None SHALL produce an immediate switch for the generated slide. An inline Contents block SHALL participate in its enclosing Slide's transition. Legacy placements without a selected presentation mode and other generated slide types SHALL retain their existing behavior.

#### Scenario: Navigate through a generated roadmap with Slide transitions
- **WHEN** an authored Slide precedes an automatic roadmap and another follows it in a presentation using Slide transitions
- **THEN** navigating forward and backward across both boundaries animates the generated roadmap entering and leaving the stage like the surrounding Slides.

#### Scenario: Respect None and preserve the containing Slide's transition
- **WHEN** standalone Contents is generated where the effective transition is None, and a different authored Slide with an inline Contents block has a local Fade override
- **THEN** the standalone Contents slide switches immediately and the containing authored Slide fades as a whole.

### Requirement: Apply the selected Theme to generated contents slides

Publish generation SHALL expose mode-selected automatic and standalone Contents slides to the selected Theme as standard Slides. Inline Contents SHALL receive the Theme of the enclosing Slide. Legacy generated slide rendering SHALL remain compatible.

#### Scenario: An Esslingen presentation styles both placements
- **WHEN** the Esslingen presentation Theme renders an automatic chapter-start list and the same kind of list within a standard authored Slide
- **THEN** the list headings show the Esslingen heading accent and marker on both Slides.

### Requirement: Retire the chapter overview inputs

The schema update SHALL retire the chapter overview fields *Show contents* (`chapter_contents`), its *Outputs* (`chapter_contents_outputs`), *Depth* (`chapter_contents_depth`), *Highlight chapter* (`chapter_contents_highlight`), *Image* (`chapter_contents_image`) and *Position* (`chapter_contents_image_position`) on Publications, Chapters and DesignProfiles, using the existing retired-input handling. Stored values SHALL remain in the graph and SHALL NOT be converted. Plan output SHALL ignore them and SHALL report one warning for each stored value at its element. Plan output SHALL produce no automatic chapter-local contents list in the presentation or the document from these values. An automatic Chapter-start slide SHALL show no image from the retired *Image* and *Position* values. The Chapter-start slide modes, placed Contents blocks, and the document's main contents SHALL remain.

#### Scenario: Export a Publication that enabled chapter overviews
- **WHEN** a Publication stores Show contents Yes with Outputs for both outputs, no Chapter-start slide mode resolves, and the author exports both outputs
- **THEN** neither the presentation nor the document contains an automatic chapter-local contents list, generation reports one retired-input warning for each stored chapter overview value at the Publication, and the graph still stores those values.

#### Scenario: Open a Chapter-start slide with a stored overview image
- **WHEN** a Chapter resolves Presentation roadmap and still stores the retired Image `../assets/map.png` with Position Left
- **THEN** its automatic Chapter-start slide shows the roadmap without an image, generation reports two retired-input warnings at the Chapter, and both values remain in the graph.

#### Scenario: Keep a placed Contents block
- **WHEN** the same Publication contains a Chapter with an explicitly placed chapter-scoped Contents block
- **THEN** that block still renders its list in its existing outputs, and no retired-input warning is reported for it.

### Requirement: Retire the image inputs of a placed Contents block

The schema update SHALL retire the fields *Contents block image* (`contents_image`) and *Contents block image position* (`contents_image_position`) of a Contents block, using the existing retired-input handling. Stored values SHALL remain in the graph and SHALL NOT be converted. Plan output SHALL ignore them and SHALL report one warning for each stored value at the Contents block. The warning SHALL say that an image block next to the Contents block, or a Block background, takes the place of the field. A placed Contents block SHALL show no image from these values in either output. Publishing SHALL NOT read or download the file that a stored value names.

A placed Contents block SHALL take part in the layout of its Slide like any content block, so that an image block before, after, above or below it is arranged by the Slide's layout. A placed Contents block SHALL accept a Block background block as its child and SHALL show that image behind its lists.

#### Scenario: Export a Contents block with a stored image
- **WHEN** a placed Contents block stores the image `../assets/map.png` with the position Left, and the author exports the Presentation
- **THEN** the Slide shows the contents list without an image, generation reports two retired-input warnings at the Contents block that name an image block and a Block background as the replacement, and both values remain in the graph

#### Scenario: Put a picture beside the list
- **WHEN** a Slide with the layout Columns has an image block with a portrait as its first child and a Contents block as its second
- **THEN** the portrait is shown in the left column and the contents list in the right column

#### Scenario: Put a picture behind the list
- **WHEN** a Contents block has a child block of the type Block background that holds a photograph of paper, with the opacity 0.3
- **THEN** the photograph lies behind the contents list at that opacity, and the entries of the list are shown in full strength

#### Scenario: Keep a web address in a retired field
- **WHEN** a placed Contents block stores the image `https://example.org/map.png` and the computer has no network connection
- **THEN** the Presentation is generated with the retired-input warning and without an attempt to reach that address
