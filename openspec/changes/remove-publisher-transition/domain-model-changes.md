# Domain model and language changes: Remove the Publisher transition features

## Assessment

| Scope | Disposition | Basis |
| --- | --- | --- |
| Authoring, process Migrate from Publisher | Change required: remove | `openspec/specs/suite-foundation/domain-model.md`, section "Migrate from Publisher", defines the process and states that this change removes it. |
| Authoring, Install schema and native identity | Reuse existing | The plugin namespace `logseq-lecturer` and the native identity derivation are unchanged. The Publisher identity instance was a transition value, not a model concept. |
| Publishing, Capture snapshot, output locations, runtime | Reuse existing | No model section defines the diagnostic, the settings adoption, the owner-file fallback or the aliases; their behavior lived in the removed requirements. |

## Changed meaning and terminology

- **Migrate from Publisher** (process, Authoring): before, the established process that transfers Publisher tags and values to the Lecturer definitions, with the outcomes Completed, Stopped and Blocked. After this change the term is retired from the current language. It keeps its meaning in historical records, including the archived change `rename-to-logseq-lecturer` and its user confirmation.
- **Publisher** as the earlier product name leaves the current language. The kept domain term "publisher" for the build publisher of Publishing is unaffected.

## Consequences and open questions

The removed requirements in `authoring-setup` owned the process behavior; the domain model section and the glossary row are its only definition and index entries. Code and test symbols of the process (`PublisherMigrationView`, `PUBLISHER_IDENTITY`, `publisher-migration*`) are deleted with it. No translation, alias or configuration key keeps the term. No public API or stored configuration of the current product uses it; the plugin-local checkpoint has no migration entry. No questions are open.

## Publication mapping

| Existing source / inspected basis | Proposed section or change-local draft | Maintained destination |
| --- | --- | --- |
| `openspec/specs/suite-foundation/domain-model.md`, section "Migrate from Publisher" (heading and four paragraphs) | Remove the section; no replacement text | Same file, during integration |
| `openspec/system-architecture/glossary.md`, row "Migrate from Publisher" | Remove the row; the remaining rows stay sorted | Same file, during integration, after the model section is removed |
