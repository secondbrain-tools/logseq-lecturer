# Design: Streamline the content ribbons

## Approach and decisions

The change is confined to the Authoring presentation of Edit publication. The pure presentation model gains three kinds of description per field: its home (tab, group, detail), its control form, and, for settings that exist per output, its link state. The view renders these descriptions with new shared controls. Every write still passes through the existing guarded save path with existing field keys and values. Publishing, the schema, the native contract and the installer are untouched.

Decisions taken in this design:

- **Fields behind the linked settings.** View uses `view`, `presentation_view` and `document_view`. Tone uses `tone`, `presentation_tone` and `document_tone`. Layout uses `layout_common`, `slide_layout` and `document_layout`, and its options use the `shared_*`, unprefixed and `document_*` option fields; mode and options form one setting for the link state. Bullets uses `presentation_bullets` and `document_bullets` and has no shared field.
- **Split affordance.** Every linked setting carries the same small Set per output mark at its group, and a split setting shows Join in the same place. Bullets uses it like View and Tone, so the author learns one sign for "can differ per output".
- **Linear in document** stores `document_layout` with the choice `flow`. Turning it off clears that field.
- **Join.** The presentation's value wins, as the author decided on 2026-12-06. Join first stores the presentation's own value in the shared field and then clears the output-specific fields; without a presentation-specific value it only clears the document-specific field. A failure between these writes leaves the setting split with the presentation value already stored, so the kept value is not lost. For Bullets, Join writes the presentation value to the document field, or clears the document field when the presentation stores none. The Join control names the resulting value before activation. All steps use the existing sequential multi-field save.
- **Normal fallback of a toggle.** The model reads the packaged default that `config/authoring-semantics.js` attaches to every checkbox field through the supplied schema object. It adds no import and no resolver. The Show toggles invert the stored meaning: Footer shown corresponds to `hide_footer` No.
- **Alignment grid.** The grid edits `halign` and `valign`. A position writes both fields; the two stretch options write one field each.
- **Caption home.** `figure_caption`, `figure_label`, `figure_reference` and `figure_all_columns` belong to the image, video or diagram task that owns the element's media, to the Table task on a Table, and to More on every other element.
- **Crop to fill** edits `media_fit` with `cover` for on and `contain` for off. It stands once in the Size group, because the field is shared between outputs. A stored `natural` is shown as a stored value under the rule for values a control does not offer.
- **Length completion.** A pure function completes a committed value that consists only of a number greater than zero, for fields whose `validation` is `length` (13 fields at the reviewed revision). It runs before `validateAuthoringValue` in the commit path of both surfaces.
- **Font scale** keeps its numeric input and receives step buttons. **Font size** moves to More.
- **Label glyphs.** Lists and inputs on Slide, Group and Block ribbons lose the small glyph before their label, so that a symbol always denotes a control. The pictograms come from the local monochrome set in `config/glyphs.js`; no external asset is added.
- **Initial tab.** A Slide opens on Slide. Group keeps Layout and Block keeps Design.

Rationale for the linked-setting approach over a global output switch or tabs per output is the comparison in the concept of 2026-12-05: a global switch hides the other output's values behind a mode, and tabs per output double the navigation and contradict the task-oriented requirement. No ADR is needed; see `architectural-decisions.md`.

Blocked work: the layout part of the linked settings waits for the exporter check named under "Delivery slices and risks".

## Hexagonal realization

### Edit publication in Authoring

The inspected record is the implementation map section "Task-oriented Edit publication binding". The delta is:

- Driving adapter and application entry point: unchanged. `OutlineControls` in `apps/lecturer-plugin/src/outline-controls.js` and the inspector in `src/main.js` render the model and forward activations to their existing commit handlers.
- Domain rules and application implementation:
  - `config/ribbon.js`: `RIBBON_TABS` gains `slide`, drops `presentation`, `text`, `spacing` and `figure`, and labels `more` as More.
  - `src/ribbon-model.js`: `ribbonPlacement` assigns the new homes by element type and content; `ribbonModel` selects the initial tab and exposes groups with their output mark; a new `ribbonControl(property, values)` returns the control form, options and the normal fallback; help texts that name "Additional settings" are corrected.
  - New pure module `src/ribbon-linking.js` (proposed): `linkedSettings(model)` returns each setting with its fields and its state `linked` or `split`; `linkedEdit`, `joinPlan` and `linearInDocument` return ordered lists of field writes and clears. The module belongs to the pure presentation subset.
  - New pure function `completeLength(spec, text)` (proposed) beside the length rule in `src/authoring-contract.js`.
- Outbound ports and contract references: none is added. The existing injected guarded save, reset and read-back cover every write, including the two-field and three-field edits.
- Driven adapters and external mappings: `src/ribbon-view.js` gains the toggle, segmented control, gallery, alignment grid, swatch row and output mark, their styles in `RIBBON_STYLE` and their keyboard handling. `src/property-help.js` gains control and option anchors, the half-second name stage and long-press handling. `src/ribbon-text-input.js` calls the completion before it submits. `config/glyphs.js` gains the pictograms. `LogseqGateway` and `SchemaInstaller` are reused unchanged.
- Composition location and concrete bindings: unchanged in `src/main.js`. One `RibbonSaves` instance still orders both surfaces.
- Source dependency direction: `ribbon-linking.js` imports nothing outside the pure presentation and core sets. `ribbon-view.js`, `outline-controls.js` and `main.js` import it; it imports none of them. `scripts/architecture-js.mjs` adds the file name to its presentation set and a negative control with a forbidden import, in the manner of the existing `ribbon-model.js` and `setup-status.js` controls. No type-only, generated or re-exported edge is introduced.
- Representative runtime flow: the author activates Columns in the gallery. The view asks `linkedEdit` for the writes, receives one write of `layout_common`, and submits it through the outline's choice commit to `RibbonSaves`, which performs the guarded save and read-back. The refreshed model yields a linked Layout with a local value. Failure flow: Join submits three steps; the second fails; the existing batch reporting names the partial result; the refreshed model yields a split setting with the stored values; no step is retried automatically.
- Verification locations and commands: see "Verification strategy".

## Delivery slices and risks

1. **Homes and tabs.** Placement, tab list, More label, initial tab, caption home, removal of duplicated search and action buttons. No new control yet.
2. **Toggles and segments.** Control form for yes/no and short choices, the three toggle states, the explicit fallback route, header segments for Slide type and Visibility.
3. **Layout gallery and alignment grid.**
4. **Linked settings.** View and Tone, then Bullets, then Layout with Linear in document; Set per output, Join and output marks.
5. **Media task.** Two size rows with word segments, Crop to fill, caption row, length completion and placeholders.
6. **Help on controls.**
7. **Documentation and evidence.**

Each slice leaves a working ribbon. Slices 2 to 6 depend on slice 1 only for placement.

Before the Layout part of slice 4, export a fixture Slide with each shared layout to the document and record the result and its diagnostics. The document renderer was read on 2026-12-06: it renders Stack as vertical flow, treats Centered stack like Stack with `DOCUMENT_CENTERED_STACK_NATURAL_FLOW`, renders Rows and Split-y as natural flow with `DOCUMENT_ROWS_NATURAL_FLOW`, and builds real columns for Columns and Split-x, linearizing nested or page-flow content with `DOCUMENT_LAYOUT_LINEARIZED`. The export confirms this reading and shows how these diagnostics reach the author. If they disturb, the gallery keeps writing `slide_layout` for Centered stack and Rows until the author decides. Result of 2026-12-06: the probe confirmed the diagnostics, so Rows, Split-y and Centered stack are written as the presentation layout only. Author decision of 2026-12-07: this stays, because the document should remain linear, and such a layout is shown as the linked value with Linear in document fixed on instead of splitting the setting (`linkStates` field `presentationOnly`, `linearControl`).

Compatibility: all written values are valid for earlier plugin builds, which show a shared value in their Shared group. No migration and no stored-data rollback is needed; reverting the plugin build restores the former ribbon. The retained smoke gate must pass before the first slice, because it failed on 2026-12-05 and was repaired afterwards.

Risks: a profile or template default that differs from the packaged default makes a neutral toggle misleading; the toggle's help and accessible description state the limit. Symbol-only controls reduce readable text; group titles, the value words at the gallery and Visibility, and the help stages compensate. Width at deep outline indentation is checked through the existing narrow-viewport scenario.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/authoring-ribbons/spec.md` of this change | Integrate four modified and four added requirements | `openspec/specs/authoring-ribbons/spec.md` | Compare with the implementation and with the then-current baseline, including the visibility requirement if `default-title-slides-to-presentation` was integrated first. |
| `openspec/specs/authoring-ribbons/spec.md`, section Purpose | Reuse | Same section | Confirm that "task-oriented ribbon navigation and compact, coherent settings groups" still describes the capability. |
| Implementation map, sections "Task-oriented Edit publication binding" and "Enforced dependencies", and the realization above | Prepare `companions/implementation-map.md` during Apply with the actual modules, symbols, checks and the extended presentation set | `openspec/specs/suite-foundation/architecture/implementation-map.md`, same sections | Verify each named module and symbol against the code and the architecture script. |
| `openspec/system-architecture/implementation-map.md` | No action; the page includes the owned map | Same page | Render check after the companion is published. |
| `openspec/system-architecture/building-blocks.md` | Reuse | Same page | Read the paragraph against the delivered modules. |
| `contracts/README.md` and the packaged field projections | Reuse | Unchanged | `npm run contracts:check` shows no changed projection. |
| `apps/lecturer-plugin/docs/RIBBON.md` | Update during Apply: tab order, groups, control forms, linked settings, help triggers, corrected workspace name in the commands | Same file | Read the whole file against the delivered ribbon. |
| User guide pages | See "User documentation plan" | `user-doc/` | See that plan. |

The model and ADR assessments map no further publication.

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Homes, tab lists, initial tab, one owner per field, caption home by content | Extend `tests/ribbon-organization.test.js` and `tests/ribbon-model.test.js` | Pure model for every schema type; no DOM. |
| Control form, toggle states, fallback display, stored Inherit and unknown values | New cases in `tests/ribbon-model.test.js` for `ribbonControl` | Pure model. |
| Link state, linked edit, Linear in document, Join plans, content with only output-specific values | New `tests/ribbon-linking.test.js` | Pure model; covers every setting and the order of writes. |
| Length completion and unchanged validation | Extend `tests/authoring-contract.test.js` | Pure function for the 13 length fields and for a non-length field. |
| Multi-field edits through the save coordinator, partial failure, no automatic retry | Extend `tests/ribbon-saves.test.js` | Application module with injected save. |
| Rendering, keyboard movement, one-activation edits, reset on second activation, states in forced colours, width and row scenarios, help stages, long press | Extend the compiled fixture checks behind `scripts/ribbon-smoke.mjs` (`ribbon-layout-ui-smoke.mjs`, `ribbon-ui-smoke.mjs`, `ribbon-details-ui-smoke.mjs`, `outline-header-ui-smoke.mjs`, `slide-context-ui-smoke.mjs`) | SDK fixture in Chromium at the widths the gate already uses, plus a narrow nested width. Not a real Logseq host. |
| Real writes and read-back of a toggle, the alignment grid, a linked layout, Join and a completed length; opening content with only output-specific values writes nothing | Extend `tests/e2e/specs/ribbon.spec.mjs` | Isolated Logseq 2.0.2. |
| Document result and diagnostics of each shared layout | Export a native fixture through the normal pipeline and inspect the PDF | One-time evidence before slice 4; it decides, it does not test the ribbon. |
| Source dependencies of the pure presentation subset | `npm run test:architecture` with the new negative control for `ribbon-linking.js` | Static source graph; the control must fail on a deliberate import of a view module. |
| Unchanged packaged contract and schema | `npm run contracts:check` and `npm run migration:check` | Confirms that no field, choice or default moved. |
| Whole suite | `npm run check`, `npm test`, `npx --no-install openspec validate --all --strict` | Local and CI. |

Accessible names and non-colour state are checked in the fixture through roles, names and computed styles. A screen-reader session is not part of the automated checks and is recorded as a manual review item.

## arc42 views

Use the mapping above. No handbook page, diagram, navigation entry or ADR index link changes during Apply. The owned implementation map is reconciled through the companion at integration, and the handbook page that includes it follows without an edit.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Authors who edit Slide, Group and Block settings in Logseq with the plugin installed | `user-doc/README.md`, section "Edit publication settings" | Rewrite the tab and group description for Slide, Design, Animation and More; explain toggles and their three states, the alignment grid, a linked setting, Set per output, Join and Linear in document; state where help opens. Keep the visibility, save, conflict and Slide reference paragraphs and the anchor `#edit-publication-settings`. | Read the whole section against the isolated Logseq procedure; verify every label against the build. |
| Authors who size images, videos and diagrams | `user-doc/README.md`, section "Size images and other media" | Describe the two size rows, the word segments, Crop to fill, the caption position and that a plain number becomes `em`. Keep the size semantics as they are. | Follow the procedure once in isolated Logseq; compare the wording with `media-sizing`. |
| Authors who read default states | `user-doc/defaults.md`, section "Read the ribbon's default states" | Add the toggle states and the explicit fallback route; correct the help sentence. Keep the caption table and its limits. | Whole-section review for overlap with the README section. |
| Authors who configure chapter overviews | `user-doc/presentation-contents.md` | Replace "Additional settings" with More in both places. | Source link check. |
| All readers | `user-doc/SUMMARY.md`, `book-builder.toml` | Reuse. | `./scripts/book.sh build`, then `docs-check.py --source-only` and `docs-check.py`. |

Rendering and link checks support review only. The isolated Logseq run is the procedure test for the two README sections.
