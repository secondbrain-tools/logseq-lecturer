# Design: report-only-real-generation-problems

## Approach and decisions

- **Requested ids per output.** `TemplateCompositionResolver.resolve` already receives the selection for one output as `request` (level `local-target` in its provenance). The resolver collects the ids that this layer names in `apps`, `plugins` and `runtimes` or adds with `plugins_add` and `runtimes_add`. `applies` records `ARTIFACT_TARGET_INAPPLICABLE: <id>` only for such an id and leaves every other inapplicable artifact out silently. The resolved composition's fields keep their meaning.
- **A code of its own for the composition notice.** `native_processor` turns a composition notice of the form `CODE: detail` into a Diagnostic with that code, the severity warning and the parameter `artifact`, instead of `COMPOSITION_NOTICE`, whose family text reads "internal problem". A notice without that form keeps `COMPOSITION_NOTICE`.
- **One catalog of adaptations.** `app/authoring/diagnostics.py` gets `DOCUMENT_ADAPTATIONS`, the frozen set of codes that the requirement "Report the PDF form of a Presentation feature as information" lists, and `notice_severity(code)`, which returns `info` for them and `warning` otherwise. `native_processor._export` uses it for renderer notices and capability fallbacks. The renderer keeps emitting the same codes, and its files do not change.
- **Texts.** `app/authoring/diagnostic_text.py` gets an explicit entry for every adaptation code, for `ARTIFACT_TARGET_INAPPLICABLE` and for `DOCUMENT_TITLE_SLIDE_OMITTED`. The explicit entries take precedence over the family `DOCUMENT_MEDIA_`, which described the media adaptations wrongly as unusable files. The summary of an info entry states what the PDF shows; the action says how to avoid the adaptation when it is not wanted.
- **Capability context of a frame.** `plan_features` in `native_processor.py` passed `paginationDescendants` as true for every element that has a page setting itself or anywhere below it, including the Publication. The qualification receipt of the Suite Default template marks that case as reduced, so every Document with a page break got the capability warning `DOCUMENT_PAGINATION_SURFACE_LINEARIZED` without a location, although the renderer linearized nothing. The context is now true only for a framed element (not a Publication, Chapter, Slide, table or generated list) whose child or note carries a page setting, which is the condition under which `DocumentRenderer.node` prints the frame as plain flow. Found in Apply, when the Demo graph's tolerance was removed (`verification.md`, finding 1).
- **Omitted Title Slide.** In `TargetPlanner.plan`, `build` already decides `allowed` from the resolved Visibility. When the target is the Document, the Publication's enabled outputs do not include the Presentation, `allowed` is false, the node is a Slide with at least one child, and the provenance of its Visibility is `title-slide-fallback`, the planner adds a `NativeDiagnostic('DOCUMENT_TITLE_SLIDE_OMITTED', uuid, 'warning')`. The plan returns it with the structure's notices. Both settings resolvers (`BasicSettings` and `app/authoring/resolver.py`) already report that provenance through `__provenance__`; the planner reads it from the settings for the node.

## Hexagonal realization

### Check publication and Publish generation (Publishing)

- Driving adapters and entry points: CLI `check` and `generate`, desktop Publish; `NativeProcessor.plan` and `NativeProcessor.export`.
- Domain rules: the severity catalog and the texts (`app/authoring/diagnostics.py`, `app/authoring/diagnostic_text.py`, both pure); the Title Slide rule in `app/authoring/planner.py`; the applicability rule in `app/template_architecture/resolver.py`.
- Outbound ports: none change. The planner works on the captured Snapshot; the resolver on the catalog.
- Driven adapters: the document renderer and the capability materializer emit notices as before.
- Composition: `NativeProcessor` binds the resolver and the planner as before.
- Dependency direction: `native_processor` (application) imports the catalog from `app/authoring`; `app/authoring` imports nothing new. `npm run test:architecture` checks the graph.
- Failure flow: an error still stops the target; warnings and info entries are reported with the run.

## Delivery slices and risks

1. Resolver and composition Diagnostic (A1), with tests first.
2. Severity catalog and texts (A4).
3. Title Slide warning (A11).
4. Demo graph tool, `demo/README.md`, `user-doc/demo.md`, `user-doc/defaults.md`, `todo.md`.
5. A new Suite Default receipt (`scripts/migration/proof_templates.py --template suite-default`, `scripts/migration/vendor_qualifications.py`), because the changed modules are its inputs.

Risk: the tour of the Demo graph may contain real fallbacks that were hidden among the tolerated `DOCUMENT_*` warnings. `npm run demo:generate` shows them once the tolerance is removed; each one is either fixed in the tour or recorded in `todo.md`.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/generation-notices/spec.md` | Merge as a new capability | `openspec/specs/generation-notices/spec.md`; `openspec/catalog.json` | `openspec validate --all --strict` after merge |

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Default artifacts are left out silently; requested ones are reported | `tests/native/test_composition.py` with the real resolver and catalog manifests | Unit level of the resolver |
| The composition notice reaches the run with its own code and text | `tests/native/test_cli_check.py` or a processor test through `NativeProcessor.plan` | Production wiring of `check` |
| A page break outside a frame does not announce a linearized frame | `tests/native/test_generation_notices.py` with `plan_features` on two planned outlines | Feature context only; the receipt is unchanged |
| Adaptations are info, other renderer notices stay warnings | `tests/native/test_diagnostic_text.py` for catalog and texts; a processor test for `_export` severity | The renderer's emission is covered by its existing tests |
| Every adaptation code has an explicit text | A test that iterates `DOCUMENT_ADAPTATIONS` and asserts `message_spec(code)[1]=='explicit'` | — |
| Omitted Title Slide | `tests/native/test_planner.py`: Document-only Publication with and without children, with Visibility, with both outputs | Planner with `BasicSettings`; the configured resolver is covered by one case |
| Demo graph | `npm run demo:generate` without tolerance; `demo/tools/tests/generate.test.mjs` | Needs the built Demo graph |
| Whole suite | `npm test`, `npm run check`, `npm run migration:check`, `npm run test:architecture`, `openspec validate --all --strict` | — |

## arc42 views

No view changes.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Author who reads the Problems of a run | `user-doc/defaults.md`, Visibility paragraph | Add one sentence: a Document-only Publication reports such a Title Slide | Read the paragraph as a whole; `docs-check.py` |
| Reader of the Demo graph | `user-doc/demo.md`, `demo/README.md` "Known limits" | Remove the statements about tolerated problems | Same |
| Maintainer | `todo.md` A1, A4, A11 | Add **Implemented** lines and the table rows | — |
