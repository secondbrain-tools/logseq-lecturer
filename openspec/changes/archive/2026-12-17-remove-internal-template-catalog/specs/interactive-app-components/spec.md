# Delta for interactive-app-components

## REMOVED Requirements

### Requirement: Supply native components for the local LLM and ANN App Presets

**Reason**: The HS Esslingen LLM and Standard ANN App Presets, their Apps `llm-explainer` and `ann-demonstrator`, and the `slot-mounter` plugin left the repository with the app-internal catalog on 2026-12-11. They are maintained in a separate catalog. Logseq Lecturer neither ships nor builds them, so the repository cannot own their component declarations or their model-dependent behavior.

**Migration**: Users who select these Presets add the separate catalog through **Settings** (`templates.root-directories`). Under ADR-suite-003 the artifacts keep their IDs, so saved selections such as `hs-esslingen-llm` and placements such as `llm-explainer / slide-architecture` resolve unchanged. The maintainer of that catalog owns their component declarations and behavior. The generic App Component requirements of this capability continue to apply to them and are tested with the stand-in Apps in `apps/lecturer-app/tests/fixtures/catalog/`.
