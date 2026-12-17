# Domain model and language changes: add-slide-context-formatting

## Assessment

Reuse existing Authoring Publication, Slide/Block roles and Edit publication, and Publishing Snapshot, Plan output and native Figure metadata. Sources are the foundation model, producer authoring projection and Publishing figure/table rendering. This revision changes the contextual editing surface, not those concepts' identities, relationships or stored meanings.

## Changed meaning and terminology

Content-specific options describe operations offered for locally recognized content; general Block settings describe the existing explicit tagged editor's broader controls. These are application/UI classifications governed by `specs/slide-context-formatting/spec.md`, not new persistent domain types or tag hierarchies. Native property membership in a Block schema can still include content-specific fields.

Code highlight steps and diagram layer/viewport steps retain their existing field meanings; they do not redefine whole-block reveal order or child sequences. A caption continues to belong to the whole Logseq node and uses general Figure numbering/references, including on a table. No Table-specific numbering model, Listing concept/type/counter or per-asset caption identity is introduced. Listings are future work at the user's request, not an unfinished deliverable of this change.

## Consequences and open questions

Old generic properties on untagged nodes remain valid stored inputs and are not deleted or reinterpreted when removed from the new menu. Existing explicit tagged editing and native-property recovery remain available. Existing captions on code retain their historical behavior without creating a new Listing feature. No compatibility aliases, wire schemas or glossary definitions need to change.

The process specialization and observable outcomes live in the capability delta; the implementation mapping and test basis live in design.md. The revised code uses the content-derived policy; verification.md distinguishes its current evidence from the earlier broad implementation. Actual caption output on native/Markdown tables must be checked against existing renderers rather than assumed from schema presence.

## Publication mapping

Reuse `openspec/specs/suite-foundation/domain-model.md` and `openspec/system-architecture/glossary.md` unchanged. No model/glossary companion is justified. Separately authorized integration publishes the capability specialization and the implementation-map companion mapped in design.md; it does not create Listing records or change existing Figure definitions.
