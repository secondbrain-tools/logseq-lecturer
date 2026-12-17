# recycled-pages Specification

## Purpose

Defines how Authoring and Publishing exclude recycled Logseq nodes from active Publication selection and resolution.

## Requirements

### Requirement: Leave the recycle bin out of the graph's Publications

Logseq keeps a deleted page or block in its recycle bin and marks it with `:logseq.property/deleted-at`. A node is recycled when it, or one of its ancestors, carries that mark. The app SHALL NOT treat a recycled node as a Publication, Publication Group, Design profile or Source:

- The Publication list of the desktop app and of the command line, `generate --all`, `--group` and `--parent` SHALL leave out recycled Publications and Publication Groups.
- A Publication Group SHALL skip a member that is recycled and report the warning `GROUP_MEMBER_RECYCLED` for it.
- A Publication whose Design profile is recycled SHALL fail with `DESIGN_PROFILE_INVALID`, as for any reference to a node that is not a Design profile.
- A reference to a recycled Source SHALL NOT make it a Source record of the Publication.

The plugin's node picker for a Design profile SHALL NOT offer a recycled Design profile.

#### Scenario: A deleted Publication page is not listed

- **WHEN** the graph has the Publication pages "Kept" and "Deleted", and "Deleted" carries `:logseq.property/deleted-at` and has the page `Recycle` as its parent
- **THEN** `publications list` and the desktop Publication list show "Kept" only, and `generate --all` generates "Kept" only.

#### Scenario: A block Publication on a deleted page is not listed

- **WHEN** a block tagged as Publication lies on a page that carries `:logseq.property/deleted-at`, and the block itself does not
- **THEN** the block is not listed as a Publication.

#### Scenario: A Group skips a deleted member

- **WHEN** a Publication Group references "Kept" and "Deleted"
- **THEN** its members are "Kept" alone, and its diagnostics hold one `GROUP_MEMBER_RECYCLED` warning for the reference to "Deleted".

#### Scenario: A deleted Design profile is not used

- **WHEN** a Publication references a Design profile page that carries `:logseq.property/deleted-at`
- **THEN** generating the Publication fails with `DESIGN_PROFILE_INVALID`.

#### Scenario: A deleted Source is not a Source record

- **WHEN** a Publication references the Sources "Book" and "Old book", and "Old book" carries `:logseq.property/deleted-at`
- **THEN** the snapshot of the Publication holds a Source record for "Book" only.

#### Scenario: The picker does not offer a deleted Design profile

- **WHEN** the author opens the Design profile picker of a Publication, and the graph has the Design profiles "Handout" and "Old handout", and "Old handout" carries `logseq.property/deleted-at`
- **THEN** the picker offers "Handout" only.
