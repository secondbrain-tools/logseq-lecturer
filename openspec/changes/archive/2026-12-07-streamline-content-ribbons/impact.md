# Impact: Streamline the content ribbons

## Reviewed baseline

Reviewed on 2026-12-06 at commit `a2e4887`: `openspec/specs/authoring-ribbons/spec.md` in full, the requirement lists and ribbon-related clauses of `slide-context-formatting`, `media-sizing`, `slide-content-fitting` and `presentation-contents`, the implementation map sections "Boundaries and composition", "Task-oriented Edit publication binding", "Fit slide content and Media size" and "Enforced dependencies", the glossary entry for Edit publication, the handbook page `building-blocks.md`, the user guide pages and the plugin's `docs/RIBBON.md`. The current ribbon was inspected through `config/ribbon.js`, `src/ribbon-model.js`, `src/ribbon-view.js`, `src/property-help.js`, `src/authoring-contract.js` and `config/authoring-semantics.js`, and through a model dump for Slide, Group and an image Block.

Evidence gaps: the document treatment of shared layouts was read in `apps/lecturer-app/app/renderer/typst_renderer.py` but not confirmed by an export, and how its layout diagnostics reach the author was not inspected. Usage frequencies of individual fields in real graphs are unknown. The capture gate `tests/ribbon-layout-ui-smoke.mjs` failed on 2026-12-05 on a visibility label; a later commit repaired the smoke gate, and its current state must be confirmed when Apply starts.

The active change `default-title-slides-to-presentation` carries a MODIFIED delta for "Show concise visibility choices without changing stored meaning" in the same capability. No other active change touches `authoring-ribbons`.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `authoring-ribbons` | Authoring owns the ribbon presentation of Edit publication | Contract delta | Modifies "Give settings one discoverable task-oriented home", "Organize dense tasks with discoverable details", "Use available width before wrapping controls" and "Preserve guarded editing and accessible feedback". Adds control form, linked output values, help on symbol controls and length completion. |
| `authoring-ribbons`, requirement "Show concise visibility choices without changing stored meaning" | Same owner, modified by an active change | Unchanged with reason | Its text names "the selector" and stays true for a segmented control. Leaving it untouched avoids two competing full replacements. |
| `authoring-ribbons`, requirement "Present meaningful default states without changing resolution" | Same owner | Unchanged with reason | Captions for unset values remain. Symbol controls reuse them in accessible descriptions and help. |
| `slide-context-formatting` | Owns contextual eligibility, allowed fields and guarded contextual saves | Unchanged with reason | It names no content tab. Its clause "output targets identified" is met by the output mark. The reorganized groups apply to the overlap of field sets only, as "Keep navigation meaningful and preserve contextual scope" already requires. |
| `media-sizing` | Owns size choices and "Crop media only in a fixed frame" | Unchanged with reason | Field meanings, applicability and the Image tab remain. Only the form of the cropping control changes, and that form belongs to `authoring-ribbons`. |
| `slide-content-fitting`, `presentation-contents`, `document-heading-numbering` | Consumers of ribbon placement for their own fields | Implementation or docs only | Preferred and minimum height stay in the media task. The chapter overview controls stay under the same tab, which is renamed More. The Publication and DesignProfile Document tab is unaffected. |
| `suite-foundation` | Owns Edit publication, the implementation map and the native field contract | Implementation or docs only | No process, model or contract meaning changes. The implementation map section needs a companion update for new presentation modules. |
| Publishing runtime contracts under `contracts/` | Consume stored native values | Unchanged with reason | No field identity, choice key, default or export rule changes. Linked controls write existing fields with existing values. |

## Boundary assessment

Edit publication in Authoring is the only affected use case.

- Core owner: Authoring. Driving entry points: the outline editor in `apps/lecturer-plugin/src/outline-controls.js` and the inspector in `src/main.js`. Disposition: change.
- Application boundary: the pure presentation model in `config/ribbon.js` and `src/ribbon-model.js` and the save coordinator `src/ribbon-saves.js`. Disposition: change for the model, reuse for the coordinator. Linked edits that write two or three fields use the existing sequential multi-field save with partial-failure reporting.
- Required external capabilities: reading and writing native property values of the selected element. Port owner and adapters: the existing injected guarded save, `SchemaInstaller` and `LogseqGateway`. Disposition: reuse. No additional host call is needed, because link state, control form and placement derive from the model values that the editor already holds.
- Validation: `src/authoring-contract.js` owns the length rule. Disposition: reuse. The completion of a plain number happens before this validation in the Authoring input path; the accepted stored grammar stays as it is.
- Help: `src/property-help.js` and `config/property-help.js`. Disposition: change of triggers and anchors, reuse of texts.
- Cross-context contracts: none changes. Publishing reads the same fields.

The claimed reuse was inspected: `ribbonPlacement` already returns tab, group, detail and output target per field; `ribbonSelectState` already supplies the normal fallback for Slide type and Visibility; `config/authoring-semantics.js` declares a packaged default value for every checkbox field; `saveTextOnLeave` is the single text commit path where completion can apply.

## Model, architecture, and documentation effects

- Definitions and glossary: Edit publication keeps its scope, start and completion. The new presentation terms are assessed in `domain-model-changes.md`.
- Code: `config/ribbon.js` (tab list and labels), `src/ribbon-model.js` (placement, initial tab, link state, control form, help text that names "Additional settings"), `src/ribbon-view.js` (controls, output marks, styles), `src/outline-controls.js`, the inspector part of `src/main.js`, `src/property-help.js`, `src/ribbon-text-input.js`, `config/glyphs.js`.
- Tests: `tests/ribbon-organization.test.js` and `tests/ribbon-model.test.js` assert the current tabs and initial tab; `tests/property-help.test.js`, `tests/ribbon-saves.test.js`, the smoke scripts behind `scripts/ribbon-smoke.mjs` and `tests/e2e/specs/ribbon.spec.mjs` exercise the current lists and labels.
- Architecture checks: `scripts/architecture-js.mjs` lists the pure presentation modules by file name. A new presentation module must be added to that set together with its negative control.
- Implementation map: `openspec/specs/suite-foundation/architecture/implementation-map.md`, section "Task-oriented Edit publication binding", is protected and needs a companion for integration.
- ADRs: none is affected; see `architectural-decisions.md`.
- Plugin documentation: `apps/lecturer-plugin/docs/RIBBON.md` describes tab order, groups, default states, help triggers and checks, and names a stale workspace in its commands.

## arc42 impact

`openspec/system-architecture/building-blocks.md` describes one pure presentation model for headers, groups, default-state menus and search routes. This stays accurate; the sentence can be reused without change. The handbook's implementation-map page follows the owned map and is reconciled with the companion during integration. Runtime, deployment, glossary and the ADR index are not affected.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Authors editing Slide, Group and Block settings | `user-doc/README.md`, section "Edit publication settings": names the Presentation, Layout and Design tabs, shared and output-specific View/Tone, Spacing with Sides, and help on labels | Update the whole section for the new tabs, toggles, the alignment grid, linked and split settings, Join and help on controls. Keep the save, conflict and Slide reference paragraphs. |
| Authors sizing media | `user-doc/README.md`, section "Size images and other media": describes a Presentation, a Document and a Shared column and the Cropping list | Update for the two size rows, word segments, Crop to fill, the caption position and the completed unit. Keep the size semantics, which `media-sizing` owns. |
| Authors reading default states | `user-doc/defaults.md`, section "Read the ribbon's default states": explains captions and "Hover a field label or icon for its help" | Add how a toggle shows no local value, a local Yes and a local No, and how to store the fallback explicitly. Correct the help sentence. Keep the table of captions. |
| Authors configuring chapter overviews | `user-doc/presentation-contents.md` names "Additional settings → Compatibility" twice | Rename to More. |
| Authors setting document headings | `user-doc/themes.md` names "Document → Headings" on the Publication | No impact. The Publication tabs are out of scope. |
| Navigation | `user-doc/SUMMARY.md` | Reuse. No page is added, split or removed. |

## Slide reference impact

- `apps/lecturer-plugin/src/main.js` no-impact — The inspector renders Visibility, Slide type and linked settings with new control forms that save the same stored values through `saveOutlineField`; presentation eligibility, Slide reference reads and the graph-change revision invalidation are unchanged.
- `apps/lecturer-plugin/src/outline-controls.js` no-impact — The outline editor gains segment, toggle and gallery controls and completes lengths; Visibility still writes the same presentation value, and revision refresh and Chapter annotations are untouched.
- `openspec/changes/archive/2026-12-07-streamline-content-ribbons/specs/authoring-ribbons/spec.md` no-impact — The delta changes ribbon control forms, linked output settings and tab placement; it moves the Chapter overview controls to More without changing their stored meaning, presentation eligibility or Slide reference numbering.
- `openspec/specs/authoring-ribbons/spec.md` no-impact — The merged requirements are the delta above; Visibility keeps its stored presentation meaning, and the Chapter-start and reference requirements are unchanged apart from the tab name More.
