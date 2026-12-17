# Integration of Block Tones

During authorised integration, merge the View and Tone entries from the changed meaning section of domain-model-changes.md into the Authoring section of openspec/specs/suite-foundation/domain-model.md. Insert the following links after Setup status in openspec/system-architecture/glossary.md and verify the included headings in both books where referenced.

| Canonical term | Kind | Definition |
| --- | --- | --- |
| Tone | Value | [Authoring model](domain-model.md#tone) |
| View | Value | [Authoring model](domain-model.md#view) |

Merge companions/implementation-map.md into openspec/specs/suite-foundation/architecture/implementation-map.md. Retain the current context owners in building-blocks.md.

Add the Block Tones extension after Layout names in contracts/README.md. The runtime manifest applies block-tones-authoring-extension.json as schema version 27. It adds seven Design profile colours and revises the shared, output-specific and default Tone fields. Legacy identities remain readable under ADR-suite-011. Review references to the generated producer files, the default Theme and the demo coverage alongside the active changes named in impact.md. No record status changes are proposed.
