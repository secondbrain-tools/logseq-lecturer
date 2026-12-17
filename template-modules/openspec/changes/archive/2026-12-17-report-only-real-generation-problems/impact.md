# Impact: report-only-real-generation-problems

## Reviewed baseline

- Revision `94c9b8a` on branch `add-demo-graph`; Apply works on branch `fix-demo-graph-findings`, which starts there.
- `openspec/specs/**`: `suite-foundation` "Report actionable diagnostics" requires a summary, location, explanation and action for every error and warning, and a generic text for an undescribed code. The domain model (`openspec/specs/suite-foundation/domain-model.md`, "Diagnostic") defines a warning as "the output was produced with a fallback" and info as "informative only". `command-line-automation` "Check a Publication without publishing" fails `--strict` on warnings. No requirement names the composition notice, the renderer notices or an omitted Title Slide.
- Active change `default-title-slides-to-presentation` (not integrated) owns the rule that a Title Slide without Visibility defaults to the Presentation. The rule is implemented in `app/authoring/planner.py` (`BasicSettings.resolve`) and `app/authoring/resolver.py`.
- Code:
  - `apps/lecturer-app/app/template_architecture/resolver.py`: `TemplateCompositionResolver.resolve`, local function `applies`;
  - `apps/lecturer-app/app/native_processor.py`: `plan` and `_export` turn composition notices into `COMPOSITION_NOTICE` warnings, renderer notices and capability fallbacks into warnings;
  - `apps/lecturer-app/app/renderer/typst_renderer.py`, `typst_tables.py`: emit the notices (unchanged);
  - `apps/lecturer-app/app/authoring/diagnostic_text.py`: texts; `apps/lecturer-app/app/authoring/diagnostics.py`: `Diagnostic`;
  - `apps/lecturer-app/app/authoring/planner.py`: `TargetPlanner.plan`, `build`.
- Readers of the affected codes (`grep` over the repository without archives and qualification receipts): `demo/tools/generate.mjs` and its test, which tolerate them; `tests/e2e/production-specs/document.spec.mjs`, which expects `DOCUMENT_ROWS_NATURAL_FLOW` among the Diagnostics of a result without naming a severity; the renderer tests, which read the renderer's own notice list.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `generation-notices` | New capability of Publishing | Contract delta | Adds "Leave out an artifact that does not apply to an output", "Report the PDF form of a Presentation feature as information" and "Warn when a Title Slide is missing from the only output". |
| `suite-foundation` | Owner of Diagnostic presentation | Unchanged | Its requirement already covers the new texts. |
| `command-line-automation` | Consumer: `check --strict` | Unchanged | The exit rule is unchanged; fewer warnings reach it. |
| `interactive-app-components` | Consumer: App outputs | Unchanged | An App that declares the Presentation only is left out of the Document as before, now without a notice. |
| `default-title-slides-to-presentation` (active change) | Owner of the Title Slide default | Unchanged | The new warning reports the effect of its rule in one case and does not change the rule. |

## Boundary assessment

- **Composition resolver.** The resolved composition keeps its fields. Its `diagnostics` list holds a notice only for an artifact requested for the output.
- **Diagnostics of a run.** Composition notices become Diagnostics with their own code (`ARTIFACT_TARGET_INAPPLICABLE`) and the artifact as a parameter instead of `COMPOSITION_NOTICE`. Renderer notices and capability fallbacks take their severity from one catalog. Reports, the CLI output and `report.json` keep their shape; info entries already exist (`TEMPLATE_SELECTED`).
- **Plan output.** A document plan can carry one more warning. Plans and their fingerprints are otherwise unchanged.
- **Template receipts.** No renderer or contract file changes, but the changed modules are inputs of the sealed Suite Default receipt in `app/qualifications/`; a new receipt is sealed.

No cross-context contract, port of another context or shared kernel changes.

## Model, architecture, and documentation effects

- Domain model, glossary and process definitions: not affected; see `domain-model-changes.md`.
- `openspec/specs/generation-notices/spec.md`: new, merged during integration.

## Slide reference impact

- `apps/lecturer-app/app/authoring/planner.py` no-impact — A notice is added where a hidden Title Slide was already left out of the PDF; presentation eligibility is unchanged.
- `apps/lecturer-app/app/native_processor.py` no-impact — Notices keep their code and severity; the planned Slides and each Slide reference are unchanged.

## arc42 impact

No view changes. The resolver, planner and run are building blocks that the handbook already shows.

## User documentation impact

No user guide page states the warnings that disappear. `user-doc/app-components.md`, "Try the built-in demonstration App", and `user-doc/defaults.md` (Title Slide) are reviewed. `demo/README.md` and `todo.md` describe the tolerances and are corrected (design, "User documentation plan").
