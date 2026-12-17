## ADDED Requirements

### Requirement: Install the schema with few reads and writes
Install / update SHALL read the graph in batches where it checks many entities of one kind, SHALL NOT read an entity again when nothing was written to it since its last read, and SHALL ask Logseq for the current graph again only when it has called Logseq since the last answer. It SHALL link the missing fields of a Tag with one write of the Tag's field relation that keeps the fields already linked; every other write SHALL stay as before. It SHALL keep the check of the current graph before and after each write and the read-back of each written entity.

#### Scenario: Install into an empty graph
- **GIVEN** an empty DB graph and the complete schema (24 tags, 240 fields, 435 choices)
- **WHEN** the author confirms Install / update
- **THEN** the stored schema passes its verification, Setup creates every tag, field and choice once, it writes the fields of each Tag in one write, it makes at most 2.5 reads per write, and it asks for the current graph at most once per write, where before it made 12,704 reads for 2,127 writes, 6,305 of them for the current graph, and one write per field link.

#### Scenario: Link the fields of a Tag in one write
- **GIVEN** a Tag made by Setup and the 109 fields of a Slide in Logseq 2.0.2
- **WHEN** the fields are linked with one write of the Tag's field relation, and to a second Tag with one write per field
- **THEN** both Tags store the same fields and the same other attributes, no field definition changes, and the one write takes less time than the writes per field.

#### Scenario: The host loses a field link
- **GIVEN** a Tag with one linked field
- **WHEN** Setup links two more fields and the host stores only one of them, or loses the field that was linked before
- **THEN** Setup stops with an error that names the Tag and the missing field, or reports that unrelated links changed, and does not record the schema as installed.

#### Scenario: Install again without changes
- **GIVEN** a graph in which the same schema is installed
- **WHEN** the author confirms Install / update again
- **THEN** Setup writes nothing and the stored schema passes its verification.
