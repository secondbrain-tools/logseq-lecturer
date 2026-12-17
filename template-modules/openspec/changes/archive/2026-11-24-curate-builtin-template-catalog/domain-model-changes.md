# Domain model and language changes: curate-builtin-template-catalog

## Assessment

- **Change required for Publishing language.** Add Copy template to the process vocabulary. The current theme guide defines a manual copy procedure. The neutral-default-theme delta owns the behavior of the proposed desktop operation.
- **Reuse existing Publishing meanings.** An artifact is still selected by its exact type and ID. Catalog composition remains part of Plan output and generation capture remains part of Publish generation. The owned implementation map and existing resolver/capture contracts remain the basis.
- **Change required for Theme composition.** Publishing already resolves theme values. A Theme becomes a separately identified artifact with inherited values and resources. Authoring gains an optional selection reference under its existing Edit publication process.
- **Not affected.** Publication, Snapshot, and Generation retain their meanings. Public release inventory and configuration keys are technical contracts.

## Changed meaning and terminology

**Copy template** is the Publishing process that creates a maintainer-owned template artifact from a bundled template. It starts when the maintainer confirms a source, destination catalog and new template ID. It ends when the new artifact is complete and available to configure. Its ID identifies a separate artifact. It can continue to reference shared plugins and runtimes. The operation and failure semantics are owned by the [neutral-default-theme delta](specs/neutral-default-theme/spec.md).

**Template** is the artifact that owns the output structure and the supported Theme integration points. A **Theme** is a separately identified artifact that supplies presentation or document appearance for a compatible Template. A **Base theme** is a Theme with no parent. A derived Theme references one parent by exact Theme ID. An existing Design profile still expresses publication-specific choices, including individual theme values, and can also select a Theme. The [neutral-default-theme delta](specs/neutral-default-theme/spec.md) owns resolution and failure behavior.

A built-in artifact is supplied by the installed Publisher. A custom copy has a user-managed location and lifecycle. These are provenance descriptions of existing artifacts. Existing IDs remain valid when the corresponding artifacts are available. A historical packaged artifact can become local-only in a new release without changing the historical selection or reinterpreting its ID.

## Consequences and open questions

Use Copy template in the Publishing boundary, application documentation and process index. The desktop control label is specified by the design. Existing term and graph field translations need no migration. Exact public membership is a maintainer release decision and blocks qualification of the curated candidate. Absence from the public inventory alone does not establish that a source is private.

## Publication mapping

| Existing source / inspected basis | Proposed section or change-local draft | Maintained destination |
| --- | --- | --- |
| `openspec/specs/suite-foundation/domain-model.md`, Publishing processes | Copy template definition above and reference to the integrated neutral-default-theme requirement | `openspec/specs/suite-foundation/domain-model.md`, Publishing |
| `openspec/specs/suite-foundation/domain-model.md`, Publishing concepts | Template, Theme and Base theme definitions above and links to the owning requirements | `openspec/specs/suite-foundation/domain-model.md`, Publishing |
| `openspec/system-architecture/glossary.md`, Publishing | Alphabetical Base theme, Copy template, Template and Theme links to the published definitions | `openspec/system-architecture/glossary.md`, Publishing |
