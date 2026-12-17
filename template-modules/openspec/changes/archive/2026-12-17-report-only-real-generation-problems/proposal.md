# Proposal: report-only-real-generation-problems

## Why and outcome

Generation reports designed behaviour as problems and misses one real problem. The Demo graph found three cases (`todo.md`, entries A1, A4 and A11, observed on 2026-12-12 and 2026-12-13):

- Every Document generated with the default composition gets four warnings "Lecturer hit an internal problem", one for each presenting Plugin and the Runtime that apply only to a Presentation (A1). `check --strict` therefore fails for every Publication with a Document output.
- The PDF shows a video as one frame, a diagram as a picture, a reveal effect in full and so on. Each such element is reported as a warning with the generic text "There is no detailed description for this problem yet" (A4). The tour has 28 of them. A person cannot tell them from real problems.
- A Title Slide without a Visibility value is left out of the Document. In a Publication that generates only a Document, its content is missing from the only output, and nothing is reported (A11).

Outcome: a warning means what the domain model says it means, "the output was produced with a fallback". An artifact that the composition selects by default and that does not apply to an output is left out silently. The PDF form of a Presentation feature is reported as information with its own text. A Title Slide whose content is missing from the only output of its Publication is reported as a warning.

## Scope and acceptance

In scope:
- the composition notice for an App, Plugin or Runtime that does not apply to the requested output;
- the severity and the text of the notices with which the document renderer and the capability fallbacks say that the PDF shows a Presentation feature in another form;
- a new warning for a Title Slide with content that Plan output leaves out of the only output of its Publication;
- the tolerances of the Demo graph's generation tool that exist because of A1 and A4, and the entries of `todo.md`.

Acceptance examples are the scenarios in `specs/generation-notices/spec.md` of this change.

Not in scope:
- notices that report a real fallback, for example a layout that loses its tracks because of a page break inside it (`DOCUMENT_LAYOUT_LINEARIZED`): they stay warnings;
- whether `check` sees the notices of the document renderer: `check` does not render, so a warning of the renderer can still appear in `generate` only. After this change no designed adaptation remains among them;
- the rule that a Title Slide defaults to the Presentation (active change `default-title-slides-to-presentation`): it is unchanged;
- the Problems tab of the desktop app: it already shows errors and warnings only.

## Owning contexts and architecture

Publishing owns composition resolution, Plan output and the Diagnostics of a run. The work stays in the Lecturer app: the composition resolver (`app/template_architecture/resolver.py`), the planner (`app/authoring/planner.py`), the Diagnostic catalog (`app/authoring/diagnostics.py`, `app/authoring/diagnostic_text.py`) and the run that turns notices into Diagnostics (`app/native_processor.py`). No port, contract file or plugin behaviour changes. The document renderer is unchanged. The sealed Suite Default receipt hashes the whole `app/authoring` package and `app/native_processor.py`, so a new receipt is sealed.

## Capabilities

### New Capabilities

- `generation-notices`: which notices of composition, Plan output and rendering a run reports, and with which severity. No maintained spec owns these rules today.

### Modified Capabilities

None. `suite-foundation` "Report actionable diagnostics" already requires a description for every error and warning; this change adds descriptions and does not change that requirement.

## Decisions and risks

- **Selected for the output, or silent.** The lecturer decided on 2026-12-13: a notice for an inapplicable artifact is justified only when the artifact was requested for that output (target-specific selection, for example on the command line). An artifact from the built-in defaults, a Template, a Preset, a Design profile or the Publication's shared selection serves the outputs it applies to and is left out of the others without a notice. This also removes the notice for the demonstration App in a Publication with both outputs.
- **Warning for an omitted Title Slide.** The lecturer decided on 2026-12-13 to report the case and to keep the default of `default-title-slides-to-presentation`.
- **One home for the severity.** Whether a renderer code is an adaptation is decided in one catalog next to the Diagnostic, not at the emission sites, so the renderer and its sealed receipt stay unchanged.
- **Risk:** a script that counted warnings of the Document now sees fewer. No code in the repository reads these codes by name except the Demo graph's tool (impact).
- **Unresolved:** none. ADR assessment: no ADR required (see `architectural-decisions.md`).
