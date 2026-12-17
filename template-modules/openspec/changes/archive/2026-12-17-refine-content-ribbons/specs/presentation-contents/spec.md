# Delta: presentation-contents

## ADDED Requirements

### Requirement: Retire the chapter overview inputs

The schema update SHALL retire the chapter overview fields *Show contents* (`chapter_contents`), its *Outputs* (`chapter_contents_outputs`), *Depth* (`chapter_contents_depth`), *Highlight chapter* (`chapter_contents_highlight`), *Image* (`chapter_contents_image`) and *Position* (`chapter_contents_image_position`) on Publications, Chapters and DesignProfiles, using the existing retired-input handling. Stored values SHALL remain in the graph and SHALL NOT be converted. Plan output SHALL ignore them and SHALL report one warning for each stored value at its element. Plan output SHALL produce no automatic chapter-local contents list in the presentation or the document from these values. An automatic Chapter-start slide SHALL show no image from the retired *Image* and *Position* values. The Chapter-start slide modes, placed Contents blocks with their own image, and the document's main contents SHALL remain.

#### Scenario: Export a Publication that enabled chapter overviews
- **WHEN** a Publication stores Show contents Yes with Outputs for both outputs, no Chapter-start slide mode resolves, and the author exports both outputs
- **THEN** neither the presentation nor the document contains an automatic chapter-local contents list, generation reports one retired-input warning for each stored chapter overview value at the Publication, and the graph still stores those values.

#### Scenario: Open a Chapter-start slide with a stored overview image
- **WHEN** a Chapter resolves Presentation roadmap and still stores the retired Image `../assets/map.png` with Position Left
- **THEN** its automatic Chapter-start slide shows the roadmap without an image, generation reports two retired-input warnings at the Chapter, and both values remain in the graph.

#### Scenario: Keep a placed Contents block
- **WHEN** the same Publication contains a Chapter with an explicitly placed chapter-scoped Contents block
- **THEN** that block still renders its list in its existing outputs, and no retired-input warning is reported for it.

## MODIFIED Requirements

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
