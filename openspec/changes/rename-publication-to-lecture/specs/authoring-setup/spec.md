## ADDED Requirements

### Requirement: Rename managed Lecture tags in place

Install schema SHALL use Lecture and LectureGroup with the configured prefix and existing tag identities. Setup SHALL preview the rename of the corresponding shipped Publication and PublicationGroup names even without a checkpoint, preserve custom names by default and block conflicting tag titles.

#### Scenario: An existing graph has no local checkpoint

- **WHEN** an author reviews and applies changes with prefix ll. on a page tagged ll.Publication and a group tagged ll.PublicationGroup
- **THEN** the same tag entities read ll.Lecture and ll.LectureGroup, the page keeps its title and tag reference, and the next preview proposes no rename

#### Scenario: The target name is taken

- **WHEN** another tag already has the name ll.Lecture
- **THEN** Setup reports a conflict before writing to the graph
