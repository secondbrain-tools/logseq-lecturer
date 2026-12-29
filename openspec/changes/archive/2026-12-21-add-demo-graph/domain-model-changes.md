# Domain model and language changes for adding a Demo graph

## Assessment

| Scope | Disposition | Sources and reasons |
| --- | --- | --- |
| Suite foundation: Demo graph | Change required (addition) | No maintained definition exists. The term names a new suite deliverable with its own obligations in the `demo-graph` capability. |
| Authoring: Publication, App Component, Design profile, Install schema, Edit publication | Reuse existing | The Demo graph is an ordinary graph that uses these concepts as defined in `openspec/specs/suite-foundation/domain-model.md`. No field, type or process changes. |
| Publishing: App Preset, Component declaration, Diagnostic, Plan output, Publish generation, Current build | Reuse existing | `lecturer-demo` is an App with a Component declaration under the existing meaning. It is selected by the Publication's Apps list, not by an App Preset; that selection path exists (`composition.apps`). |
| Publishing: shared deck state of an App | Reuse existing | *Mount independent component occurrences in the native Reveal deck* already permits app-owned shared deck state and separate local UI state per occurrence. The App applies both; it defines no new concept. |

## Changed meaning and terminology

**Demo graph** (proposed, addition; before: not established). The Demo graph is the Logseq DB graph named *Lecturer Demo* that the repository's build command authors from the Demo graph source. It contains the demonstration Publications, their Design profile, Sources and assets. Its identity is its source in the repository at one revision; a built graph is a reproducible product of that source and is never edited by hand as the authoritative copy. The term covers the built graph. The files in the repository are the **Demo graph source**.

The definition is owned by the Purpose and the first requirement of the [demo-graph delta](specs/demo-graph/spec.md). The process name **Build the Demo graph** (proposed) is defined there as well: it starts when a maintainer runs the build command and is complete when the read-back of the built graph matches the source.

The names "Logseq Lecturer tour", "Cheat sheet" and "Sampling experiment" are titles of demo content, not domain terms. They need no glossary entry.

## Consequences and open questions

- The change is an addition; no existing requirement, symbol, key or translation changes meaning. No compatibility question arises.
- The new term appears in the new spec, the design, the tools' command names (`demo:graph`), the user-guide page and one glossary entry.
- Open: whether the user accepts the term "Demo graph" and the process name "Build the Demo graph". Both are proposals of this plan. A different name changes the spec title, the commands and the page title, and nothing else.

## Publication mapping

| Existing source / inspected basis | Proposed section or change-local draft | Maintained destination |
| --- | --- | --- |
| `openspec/system-architecture/glossary.md` at `e59e825`: sections Authoring, Publishing and Shared, each sorted alphabetically; Shared holds one entry, Slide reference | One row `Demo graph` of kind Deliverable in the section Shared, before `Slide reference`. Its definition link points to the Purpose of the `demo-graph` spec. The link form that the rendered handbook can resolve is chosen and checked at integration, because the existing entries link only to pages inside the handbook. | `openspec/system-architecture/glossary.md`, published at integration, after `openspec/specs/demo-graph/spec.md` exists |
| No model entry | None. The definition stays in the spec; the domain model gains no entity, because the Demo graph has no domain behaviour. | None |
