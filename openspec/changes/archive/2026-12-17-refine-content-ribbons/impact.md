# Impact: Refine the content ribbons

## Reviewed baseline

Reviewed on 2026-12-09 at commit `1a75397`:

- `openspec/specs/authoring-ribbons/spec.md` in full;
- in `presentation-contents`, the requirement "Select presentation contents at a chapter start";
- in `suite-foundation`, the requirement "Number Slides by outline position";
- in `media-sizing`, the retirement requirement, used as the precedent for retired inputs;
- ADR-suite-011 and `contracts/README.md`;
- the archived change `2026-12-07-streamline-content-ribbons`.

The current ribbon was inspected in:

- `config/ribbon.js`, `src/ribbon-model.js`, `src/ribbon-view.js`, `src/outline-controls.js`, `src/property-help.js`, `config/authoring-semantics.js`, `config/authoring-scope.js` and `config/design-schema.js`;
- 13 screenshots the author took in a real graph;
- a rendered fixture at 1200 px and 900 px (Impeccable critique of 2026-12-09, Assessment B).

The fields that the ribbon currently places under Compatibility were listed from the model on the same day:

| Field | Status at the reviewed revision |
| --- | --- |
| `table_custom_classes`, `background_size`, `position`, `float_position` | Implemented |
| `chapter_contents`, `chapter_contents_outputs`, `chapter_contents_depth`, `chapter_contents_highlight`, `chapter_contents_image`, `chapter_contents_image_position` | Implemented |
| `legacy_column_width`, `legacy_properties`, `presentation_visibility`, `document_visibility` | Already retired; still shown as retired inputs under More |

Evidence gaps:

- How often real graphs use the four presentation compatibility fields and the chapter overview is unknown.
- The effect of the retirement on existing document exports was read in `app/authoring/contents.py` and `app/authoring/resolver.py`. No export was run.
- The minimum text size was measured in the fixture with a 13 px base font, not in Logseq.

The active change `default-title-slides-to-presentation` modifies "Show concise visibility choices without changing stored meaning" in `authoring-ribbons`. This change does not touch that requirement. No other active change touches `authoring-ribbons` or `presentation-contents`.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `authoring-ribbons` | Authoring owns the ribbon presentation of Edit publication | Contract delta | Modifies:<br>- "Retain output exclusion and Publication compatibility"<br>- "Give settings one discoverable task-oriented home"<br>- "Match the control form to the kind of value"<br>- "Organize dense tasks with discoverable details"<br>- "Use available width before wrapping controls"<br>- "Reach field help from the control itself"<br><br>Adds:<br>- separation from the content<br>- readable text and targets<br>- disclosure of retired inputs |
| `authoring-ribbons`, "Show concise visibility choices without changing stored meaning" | Same owner, modified by an active change | Unchanged with reason | The compact header changes the size of the segments, not their choices, labels or stored meaning. |
| `authoring-ribbons`, "Present one value for both outputs until they differ", "Complete a length entered without a unit", "Present meaningful default states without changing resolution" | Same owner | Unchanged with reason | Linked settings, Join, length completion and unset captions keep their behaviour. Only their position in the rows changes. |
| `authoring-ribbons`, "Edit independent document heading numbering" | Same owner | Unchanged with reason | Document heading numbering stays under Document. Presentation chapter numbering stays in Contents; only its group title changes from Inclusion to Chapter numbering. |
| `presentation-contents` | Publishing owns chapter-start selection | Contract delta | Adds "Retire the chapter overview inputs". Modifies "Select presentation contents at a chapter start" by removing the legacy exclusion and the fallback to legacy automatic lists. |
| `suite-foundation` | Owns the native field contract and Slide numbering | Contract delta | Adds "Retire the presentation compatibility inputs". Modifies "Number Slides by outline position" by removing the saved legacy exclusion. |
| `slide-context-formatting` | Owns contextual eligibility and allowed fields | Unchanged with reason | The contextual editors use the same row layout and toggles. Eligibility and field sets do not change. |
| `media-sizing` | Owns media sizes, cropping and its own retired inputs | Unchanged with reason | The media task keeps two size rows and Crop to fill. Its retirement requirement remains the precedent. |
| Publishing runtime contracts under `apps/lecturer-app/app/contracts/` | Consume stored native values | Contract delta | One new authoring extension retires ten fields with `reviseFields`. `manifest.json` changes accordingly. The frozen `integration-matrix.json` does not change, as with the media-sizing retirement. The renderer qualification receipt is resealed. |

## Boundary assessment

**Edit publication in Authoring.**
- Core owner: Authoring.
- Driving entry points: the outline editor in `src/outline-controls.js` and the inspector in `src/main.js`.
- Application boundary: the pure presentation model in `config/ribbon.js`, `src/ribbon-model.js` and `src/ribbon-linking.js`, and the save coordinator `src/ribbon-saves.js`. Disposition: change for the model (tab lists, homes, row arrangement, control forms, retired-input disclosure); reuse for the coordinator.
- The retired-input notice is read-only. Retired values are removed in Logseq's own property editor, outside the plugin.
- Required external capabilities: reading and writing native property values of the selected element. Port owner and adapters: the injected guarded save, `SchemaInstaller` and `LogseqGateway`, all reused.
- The Design profile name is read from the reference value the model already holds. The existing reference editing in the inspector is reused, so no new host query is needed. The claimed reuse must be confirmed when Apply starts.
- Help: `src/property-help.js` changes its placement and name-stage rule.

**Capture snapshot and Plan output in Publishing.**
- Entry points: CLI and desktop application through `NativeProcessor`.
- Application boundary: the native adapter's retired-input handling (`RETIRED_INPUT`), `app/authoring/resolver.py`, `app/authoring/contents.py`, `app/authoring/chapter_start_reference.py` and the renderers that read `position.css`, `position.float`, `table.classes` and `slide.backgroundSize`.
- Disposition: change, so that retired values are ignored and reported.

**Install schema in Authoring.**
- The plugin's retired list in `config/authoring-scope.js` gains the ten fields.
- The installer keeps definitions and values, as for earlier retirements.

**Cross-context contract.** The packaged authoring contract gains one extension under ADR-suite-011. Identity properties of the retired fields stay unchanged.

## Model, architecture, and documentation effects

**Definitions and glossary.** Edit publication keeps its scope, start and completion. The new presentation wording and the retired-input notice are assessed in `domain-model-changes.md`.

**Code, Authoring:**
- `config/ribbon.js`: tab lists, group order and the row arrangement per tab;
- `src/ribbon-model.js`: homes, Publication and DesignProfile tabs, control forms for Outputs, Structure, Date, Columns and the Design profile, plain group titles, retired-input disclosure;
- `src/ribbon-view.js` and `RIBBON_STYLE`: separation rule, inline titles, columns, state marks, sizes, compact header;
- `src/outline-controls.js`: the 130 px input width, the focus handling after pointer activation, the retired-input notice;
- `src/main.js`: inspector rendering of the same model;
- `src/property-help.js`: placement and name stage;
- `config/glyphs.js`: pictograms for Structure, page flow and columns;
- `config/authoring-semantics.js`: No outputs stays a stored value but is no longer offered;
- `config/authoring-scope.js` and `config/design-schema.js`: retired fields.

**Code, Publishing:**
- a new extension file in `app/contracts/`, plus `manifest.json`, and a resealed qualification receipt in `app/qualifications/`;
- `app/authoring/resolver.py`, `contents.py` and `chapter_start_reference.py`;
- the renderers `block_renderer.py`, `layouts.py`, `tables.py`, `typst_tables.py` and `presentation.py`;
- `app/logseq/snapshot.py`.

**Tests.**
- Authoring: `tests/ribbon-organization.test.js`, `tests/ribbon-model.test.js`, `tests/property-help.test.js`, the smoke scripts behind `scripts/ribbon-smoke.mjs`, `tests/e2e/specs/ribbon.spec.mjs` and `tests/slide-reference.test.js`.
- Publishing: `tests/native/test_presentation_contents.py` and `tests/native/test_slide_reference.py`.
- Shared: `contracts/slide-reference-vectors.json`.

**Architecture checks.** `scripts/architecture-js.mjs` keeps its pure presentation set. No module is added to it unless Apply extracts the row arrangement into its own pure module; in that case the module joins the set together with a negative control.

**Implementation map.** The protected `openspec/specs/suite-foundation/architecture/implementation-map.md`, sections "Task-oriented Edit publication binding" and "Contract revision", needs a companion for integration.

**ADRs.** ADR-suite-011 is applied, not changed. See `architectural-decisions.md`.

**Plugin documentation.** `apps/lecturer-plugin/docs/RIBBON.md` describes the tab order, groups, help triggers and the Compatibility detail.

## arc42 impact

`openspec/system-architecture/building-blocks.md` describes one pure presentation model for headers, groups and default-state menus. This stays accurate. The handbook's implementation-map page follows the owned map and is reconciled with the companion. Runtime, deployment and the ADR index are not affected.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Authors editing Slide, Group and Block settings | `user-doc/README.md`, section "Edit publication settings": describes the Slide tab with Background and frame and Contents, and help stages | Update the whole section for the new homes, the inline-title rows, the state marks and the help rule. Keep the save, conflict and Slide reference paragraphs. |
| Authors configuring a Publication | `user-doc/README.md` and `user-doc/themes.md` name the Publication tabs, Defaults and "Edit in More settings" | Update to the six tabs, the Design tab and the Outputs toggles. |
| Authors configuring chapter overviews | `user-doc/presentation-contents.md` names "More → Compatibility → Chapter overview" | Remove the chapter overview procedure. State that stored values are retired and reported, and point to Chapter-start slide modes and placed Contents. |
| Authors reading default states | `user-doc/defaults.md`, section "Read the ribbon's default states" | Add the state mark of text toggles. Keep the table of captions. |
| Navigation | `user-doc/SUMMARY.md` | Reuse. No page is added or removed. |

## Slide reference impact

- `openspec/changes/*/specs/presentation-contents/spec.md` changed — Retiring the chapter overview removes the saved local legacy exclusion from Chapter-start presence and therefore from presentation Slide reference numbering. Evidence: [Legacy exclusion scenario](../../../contracts/slide-reference-vectors.json#legacy-exclusion-of-inherited-mode), [Authoring](../../../apps/lecturer-plugin/src/chapter-start-reference.js), [Publishing](../../../apps/lecturer-app/app/authoring/chapter_start_reference.py) and the [vector test](../../../apps/lecturer-app/tests/native/test_slide_reference.py).
- `openspec/changes/*/specs/suite-foundation/spec.md` changed — The numbering requirement no longer applies the saved legacy exclusion, so a Chapter that a retired overview value excluded now reserves its Chapter-start reference. Evidence: [Legacy exclusion scenario](../../../contracts/slide-reference-vectors.json#legacy-exclusion-of-inherited-mode), [Authoring](../../../apps/lecturer-plugin/src/chapter-start-reference.js), [Publishing](../../../apps/lecturer-app/app/authoring/chapter_start_reference.py) and the [vector test](../../../apps/lecturer-app/tests/native/test_slide_reference.py).
- `openspec/changes/*/specs/authoring-ribbons/spec.md` no-impact — The delta changes ribbon placement, control forms, help and the disclosure of retired inputs. It does not change presentation eligibility, the Chapter-start mode controls or Slide reference display.
- `apps/lecturer-plugin/src/chapter-start-reference.js` changed — The Authoring Chapter-start presence no longer applies the saved legacy exclusion, so the Chapter reserves its presentation Slide reference. Evidence: [Legacy exclusion scenario](../../../contracts/slide-reference-vectors.json#legacy-exclusion-of-inherited-mode), [Authoring](../../../apps/lecturer-plugin/src/chapter-start-reference.js) and [Authoring test](../../../apps/lecturer-plugin/tests/slide-reference.test.js).
- `apps/lecturer-plugin/src/structure-context.js` changed — The Chapter reads only its Chapter-start mode for presentation Slide reference context, matching the Publishing snapshot. Evidence: [Legacy exclusion scenario](../../../contracts/slide-reference-vectors.json#legacy-exclusion-of-inherited-mode), [structure context](../../../apps/lecturer-plugin/src/structure-context.js) and [Authoring test](../../../apps/lecturer-plugin/tests/slide-reference.test.js).
- `apps/lecturer-plugin/config/authoring-scope.js` changed — The ten fields become retired, including the Chapter overview values that formerly excluded a Chapter-start slide from the presentation and its Slide reference. Evidence: [Legacy exclusion scenario](../../../contracts/slide-reference-vectors.json#legacy-exclusion-of-inherited-mode), [authoring scope](../../../apps/lecturer-plugin/config/authoring-scope.js) and [Authoring test](../../../apps/lecturer-plugin/tests/slide-reference.test.js).
- `apps/lecturer-plugin/config/authoring-semantics.js` no-impact — Only the schema version changes from 18 to 19. Presentation eligibility and the Slide reference inputs are unchanged.
- `apps/lecturer-app/app/authoring/chapter_start_reference.py` changed — The Publishing Chapter-start presence no longer applies the saved legacy exclusion, so the Chapter reserves its presentation Slide reference. Evidence: [Legacy exclusion scenario](../../../contracts/slide-reference-vectors.json#legacy-exclusion-of-inherited-mode), [Publishing](../../../apps/lecturer-app/app/authoring/chapter_start_reference.py) and [vector test](../../../apps/lecturer-app/tests/native/test_slide_reference.py).
- `apps/lecturer-app/app/authoring/resolver.py` changed — The resolver no longer derives the legacy chapter-start mode from Chapter overview values, which removes their effect on presentation Chapter-start slides and Slide references. Evidence: [Legacy exclusion scenario](../../../contracts/slide-reference-vectors.json#legacy-exclusion-of-inherited-mode), [resolver](../../../apps/lecturer-app/app/authoring/resolver.py) and [retired-input test](../../../apps/lecturer-app/tests/native/test_retired_inputs.py).
- `apps/lecturer-app/app/authoring/contents.py` changed — No automatic chapter-local list is planned from retired values, and an automatic Chapter-start presentation slide takes no image. Presence and Slide references follow the Chapter-start mode only. Evidence: [Legacy exclusion scenario](../../../contracts/slide-reference-vectors.json#legacy-exclusion-of-inherited-mode), [contents planning](../../../apps/lecturer-app/app/authoring/contents.py) and [retired-input test](../../../apps/lecturer-app/tests/native/test_retired_inputs.py).
- `apps/lecturer-app/app/logseq/snapshot.py` changed — The Chapter reference fields shrink to the Chapter-start mode, so retired values no longer enter presentation Slide reference resolution. Evidence: [Legacy exclusion scenario](../../../contracts/slide-reference-vectors.json#legacy-exclusion-of-inherited-mode), [snapshot](../../../apps/lecturer-app/app/logseq/snapshot.py) and [vector test](../../../apps/lecturer-app/tests/native/test_slide_reference.py).
- `apps/lecturer-app/app/contracts/*authoring-extension.json` changed — The new compatibility-retirement extension retires the Chapter overview fields that formerly affected presentation Chapter-start presence and Slide references. Evidence: [Legacy exclusion scenario](../../../contracts/slide-reference-vectors.json#legacy-exclusion-of-inherited-mode), [extension](../../../apps/lecturer-app/app/contracts/compatibility-retirement-authoring-extension.json) and [retired-input test](../../../apps/lecturer-app/tests/native/test_retired_inputs.py).
- `apps/lecturer-app/app/contracts/manifest.json` no-impact — It registers the new extension and its digest. The presentation and Slide reference effect is assessed at the extension itself.
- `contracts/slide-reference-vectors.json` changed — The legacy exclusion case keeps its id and now expects the Chapter-start slide with presentation reference S2. Evidence: [Legacy exclusion scenario](../../../contracts/slide-reference-vectors.json#legacy-exclusion-of-inherited-mode), [Publishing](../../../apps/lecturer-app/app/authoring/chapter_start_reference.py) and [vector test](../../../apps/lecturer-app/tests/native/test_slide_reference.py).
- `apps/lecturer-plugin/src/main.js` no-impact — The inspector changes control forms, the Outputs toggles and the retired-value notice. It does not compute presentation eligibility or Slide references.
- `apps/lecturer-plugin/src/outline-controls.js` no-impact — The outline editor changes control forms, the reference chip and the retired-value notice. It does not compute presentation eligibility or Slide references.
