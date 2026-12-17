# Domain model and language changes: report-only-real-generation-problems

## Assessment

Not affected.

- **Diagnostic.** The model already defines the three severities: an error prevents the output, a warning means the output was produced with a fallback, info is informative only (`openspec/specs/suite-foundation/domain-model.md`, "Diagnostic"). This change applies that meaning to notices that were reported with the wrong severity; the meaning does not change.
- **Composition.** Which artifacts a composition selects and that an artifact declares its outputs are unchanged. Only the notice about leaving an artifact out changes.

## Language

- **No glossary entry is added or changed.**
- **Terms.** The spec says "adaptation" for a notice that the PDF shows a Presentation feature in another form, as a word of the requirement text, not as a new model term. It names the selection levels as the resolver's provenance does: built-in defaults, Template, Preset, Design profile, the Publication's shared selection and the selection for one output.
