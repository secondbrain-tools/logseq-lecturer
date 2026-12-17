# Domain model and language changes for stable build artifacts

## Assessment

Publish generation changes in Publishing. Its completion now includes making the current build available at a stable filesystem path. Reuse Generation, Snapshot and target freshness as defined in the suite foundation and its lifecycle contract. Authoring vocabulary and native projections are unaffected.

## Changed meaning and terminology

### Current build

Proposed Publishing concept. The current build is the generated file set exposed for filesystem use for a graph/publication identity. A completed build represents the available target closures of one committed Generation. Once a readable location is assigned, it persists across rebuilds in the same output directory. The names used to allocate that location are labels. The identity remains the graph/publication pair. An old ID-based directory can remain on disk after the current build is first published to a readable path. A carried target can remain available with an older build's provenance. An empty file set can represent a publication with no available targets. A filesystem update in progress or interrupted can leave the directory pending reconciliation.

### Publish generation

Reuse the existing process name and input trigger. The delta in `specs/suite-foundation/spec.md` owns the revised completion and failure behavior. Generation identity and immutability continue to apply to the source of the current build, including historically committed Generations.

## Consequences and open questions

Use **current build** for the stable directory and its artifacts. Keep `generationId`, `directory` and `targets` in the CLI report for generation consumers. The additive `build` field exposes the file-facing representation. Keep `artifact-root` for the existing store and `output-dir` for the configured desktop destination. The design maps the new CLI output option. No native vocabulary or translation update is needed.

## Publication mapping

| Existing source / inspected basis | Proposed section or change-local draft | Maintained destination |
| --- | --- | --- |
| Suite foundation model, Publishing | Add Current build above. Describe the revised Publish generation process by reference to its merged requirement. | `openspec/specs/suite-foundation/domain-model.md`, Publishing |
| System architecture glossary, Publishing | Add Current build alphabetically, linking its published model anchor. | `openspec/system-architecture/glossary.md`, Publishing |
