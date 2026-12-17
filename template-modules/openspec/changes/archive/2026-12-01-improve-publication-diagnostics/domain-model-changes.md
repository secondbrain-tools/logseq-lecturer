# Domain model and language changes: Actionable publication diagnostics

## Assessment

| Scope | Disposition | Basis |
| --- | --- | --- |
| Publishing, Plan output and Publish generation | Change required | The code has a `Diagnostic` type, but the model does not define it. Diagnostics now carry a Source location that authors rely on, so the meaning must be shared. |
| Shared foundation | Change required | Slide reference is used by Authoring (outline display) and Publishing (diagnostics). Both must mean the same number. |
| Authoring, Edit publication | Reuse existing | The outline display reads existing Publication, Chapter and Slide structure. No new Authoring entity is introduced. |
| Capture snapshot | Reuse existing | The Snapshot already contains ordered children, native types and property titles needed for locations. |
| Generation and Current build | Not affected | Failure atomicity and committed state are unchanged. |

## Proposed definitions

These definitions are proposals of this change. They become maintained meaning only at integration.

### Diagnostic (Publishing, value)

A Diagnostic is a statement by Plan output or Publish generation about one problem or notice concerning a Publication. It has a stable code, a severity (error, warning or info), the affected output target when one applies, an optional Source location and optional message parameters. An error prevents the generation of its target. A warning means the output was produced with a fallback. An info entry is informative only. The code identifies the kind of problem across versions. The English text shown to authors is derived from the code and its parameters and is not part of the Diagnostic's identity.

### Source location (Publishing, value)

A Source location identifies where in the captured Publication outline a Diagnostic applies. It has the node's durable UUID and a readable path. The path consists of the Publication title, the enclosing Chapter title when present, the enclosing Slide's Slide reference and title when present, and a content excerpt of the node. When the node lies outside every Slide in a presentation context, the path names the nearest preceding Slide instead. When a field is involved, the location names the field by its native display title. A Source location is derived from the Snapshot of the export that produced it. It describes that Snapshot and can become outdated after later edits.

### Slide reference (Shared, value)

A Slide reference is the 1-based position of a Slide among all Slides of a Publication in depth-first outline order. It is written as `S` followed by the number, for example `S7`.

- Numbering does not restart in Chapters.
- It does not depend on output target, Visibility, configured defaults, Slide type or generated Contents and Bibliography slides.
- A Slide hidden from one output keeps its reference.
- References are recomputed from the current outline. They are not stored in the graph.

A Slide reference is distinct from the rendered slide number in a presentation footer.

## Changed meaning and terminology

- Existing terms keep their meaning. Plan output gains an observable completion behavior: it reports all collected node-level errors instead of the first one. That behavior is owned by the suite-foundation delta, not by this model.
- Code alias: the existing Python `Diagnostic` and `DiagnosticReport` types realize Diagnostic.
- Python and JS names: `SourceLocation`, `SourceLocator`, `number_slides` and `slideReferences`. `NativeSnapshot.slide_references` holds the references captured from the full outline.

## Consequences and open questions

- Authors may expect a Slide reference to equal the footer number. The ADR records why it deliberately does not, and the user guide explains the difference.
- Open, non-blocking: whether a later change adds Slide references to rendered output (for example in speaker notes). Nothing in this change depends on it.

## Publication mapping

| Source | Draft | Maintained destination |
| --- | --- | --- |
| Definitions above; basis `openspec/specs/suite-foundation/domain-model.md` as of commit 17fd040 plus its current working-tree edits | This file, § Proposed definitions | `openspec/specs/suite-foundation/domain-model.md`: add Diagnostic and Source location under Publishing, and add a Shared section with Slide reference |
| Glossary entries | This file | `openspec/system-architecture/glossary.md`: add Diagnostic (Value) and Source location (Value) to Publishing, and add a new Shared section with Slide reference (Value). Keep sections and entries alphabetical. |
