# Design for Arrange

## Approach and decisions

Use [ADR-suite-021](architectural-decisions/ADR-suite-021.md) as the proposed division of work. The [operation](specs/arrange-outline/spec.md) and [editor contract](specs/authoring-ribbons/spec.md) define the outcomes. This design describes a single implementation. Paths in the Authoring and Publishing sections are relative to `apps/lecturer-plugin/` and `apps/lecturer-app/` respectively.

### Editing sequence

1. Capture the explicit owner or ordered selection when Arrange opens. Retain the graph token while focus moves to the editor. Show the proposed Group in the preview only. A single block invocation targets its children. The selection command can explicitly wrap even one selected cell item.
2. Show the current choice, possible interpretations and a small outline preview with accessible labels. Highlight which levels supply labels and where content begins. Selecting an option updates the draft. The preview uses loaded information and marks uncertain target visibility. It does not predict final fit. Let authors select adjacent values in a positional row even if it currently has excess values. Group as one cell previews the repaired row. Its separate confirmation commits the Group and refreshes the preview. Dismissing a later arrangement draft leaves that confirmed edit intact.
3. For an existing owner, reuse the Layout gallery for collection choices. Offer Tree with All levels or a positive limit. Table and Swimlanes share mapping and transpose options. Show a separate preview for each target whose result differs. Keep defaults and inactive options visible through their existing homes. No role picker is needed.
4. Confirm changes through the guarded operation. For grouping, show the resulting indentation and the fact that both outputs share the new Group before moving anything. Refresh the selected owner after verification. A fresh inspection after interruption always uses observed native state.

When a Group represents an untitled positional cell, show its direct children as peer bullets by default. Respect an explicit bullet choice. A cell with authored text keeps that text above its child outline. Derive a hint from a confirmed positional mapping only when the two outputs agree or only one supplies a heading. Otherwise use the neutral Group hint. An editor-only name is graph metadata visible to other editors, so the control should explain that it is omitted from published content.

### Native contract and compatibility

Propose these additions through the existing extension chain. Names below are proposed producer keys. For each target replace `{output}` with `presentation` or `document`. Use the current Slide, Group and layout-capable Block scope and exclude specialized owners through activation. Do not write inactive defaults.

| Field | Typed value and absence | Planning translation |
| --- | --- | --- |
| `{output}_arrangement` | One of `tree`, `table`, `swimlanes`. Unset selects existing Layout resolution. | `arrangement.mode` |
| `{output}_tree_depth` | A positive integer for Tree. Unset means all levels. | `arrangement.depth` |
| `{output}_matrix_mapping` | `position` or `name`. Unset means position. Preview the actual choice before saving. | `arrangement.mapping` |
| `{output}_matrix_transpose` | Boolean. Unset means false. | `arrangement.transpose` |
| `group_editor_name` | Optional shared text for Groups. Clearing the value restores a generated hint. | `editor.groupName` is excluded from output text and labels. |

Use the same arrangement for both outputs by writing equal target values when explicitly requested. Reset clears the selected mode and restores the underlying Layout. Preserve dormant options. While a mode is active, identify the underlying Layout as inactive for that target and offer return to Layout before editing it. Preserve the existing linked Layout write rules, `split-x` and `split-y` translations and document Flow exception. Never infer an independent arrangement from default Flow, a View or a Tone. Explicit local layout modes, including Flow, count for the targets on which they apply.

Install schema assigns stable native identities through the producer export. Freeze the reviewed field identities and validate the ordered extension against the previous manifest at Apply, after reconciling other schema work. Retain existing fields and choices. Require a matching plugin and app for the new settings. Before downgrade, retain a graph backup and explain that clearing settings cannot undo moves.

### Interpretation algorithm

Work on one immutable occurrence tree per output. Retain authored sibling indices alongside eligibility before filtering. Notes and background providers keep their existing channels and take no positions. Exclude hidden values from labels and previews for their excluded target. Plan nested explicit owners first. Preserve their original occurrence identities and present their result to the next owner as a single unit. Recompute from the snapshot regardless of edit order.

| Interpretation | Branches read | Handoff |
| --- | --- | --- |
| Collection | Direct eligible children | Pass child plans to the existing Layout path. |
| Hierarchy | Ordered roots and edges until a boundary or limit | Render the remaining outline once under the frontier node. Preserve the author's own text above its child plan. |
| Positional matrix | First authored content branch, its headings and the original index of each data cell | Keep an empty slot for an excluded cell before projecting visible axes. Pass the entire cell block to its body renderer. |
| Named matrix | Ordered row titles and direct category titles | Use trimmed plain text as the key. Retain the first heading's display text. A category supplies its descendants as content. |

For a matrix, require a visible header source in positional mode, at least one visible data row and one visible data column. Allow a blank corner. Require usable, unique plain-text axis labels within the authored axis. Reject rich labels whose links or media would be lost and repeated category keys within a row. In named mode the same key across different rows deliberately identifies one column. First occurrence order is deterministic for the visible output. Swap the completed axes and coordinates for transpose. Keep a mapping from every consumed label occurrence to the displayed heading so references survive consolidation.

Only descend when the mapping needs a structural role. A nested arrangement is legal as a complete positional cell or in a named cell's contents. Splitting a nested owner's children into coordinates is an incompatible interpretation. Map failures to `ARRANGEMENT_OUTLINE_FALLBACK` with the reason, target and location. Keep existing native validation and output errors distinct. Perform this check before rendering so Check publication can surface it too.

## Hexagonal realization

### Install schema and Arrange in Authoring

- Existing Setup, `src/main.js` and SchemaInstaller use `config/design-schema.js`, `config/authoring-semantics.js` and `config/authoring-scope.js`. Extend them for the fields above. Reuse typed choices, installation verification and the existing contract export.
- Drive the proposed `src/arrange.js` operations `previewArrangement` and `applyArrangement` from `src/outline-controls.js`, `src/ribbon-view.js` and an explicit selection command registered in `src/main.js`. Keep ordinary `captureSelection` behavior for unrelated editing. Use `src/ribbon-model.js` for ownership, search and current values. Limit hint reads to relevant mounted Groups, with placement beside the empty body. Leave the narrow tag-style query untouched.
- Proposed pure `src/arrangement-model.js` derives candidates, selection checks and preview roles from ordered values. The application owns the injected read, create Group, move existing root, typed save and verify operations of [the native boundary](specs/arrange-outline/spec.md#requirement-verify-native-grouping-and-edits). It has no SDK imports.
- Compose `LogseqGateway` and `GraphSession` from `src/api.js` in `src/main.js`. Adapt native selection and ordered reads, and qualify actual insert and move operations with Logseq DB. Use `RibbonSaves` in `src/ribbon-saves.js` for serialization and the existing `src/outline-fields.js` save boundary for fields. Keep drafts and expected values across the operation. Serialize the whole operation once, without re-entering the same queue.
- Compare each observed state with the expected result of prior confirmed steps. Create the wrapper before the first selected root, move roots in order and apply typed options before activating a mode. Verify remaining siblings as well as moved IDs. Treat an uncertain write as an interruption. If native moves cannot preserve identity, block the grouping slice and report the evidence. Copying and deleting blocks would break the contract.

### Plan output and publish in Publishing

- Reuse the desktop and command line bindings from the [map](../../specs/suite-foundation/architecture/implementation-map.md). `app.authoring.boundary.validate_model` drives `NativeAdapter` and `app.authoring.planner.TargetPlanner.plan`. Translate new target values through `app/authoring/resolver.py`. Add pure `app/authoring/arrangements.py` with `plan_arrangement` and immutable axis, cell and tree values referenced from `app/authoring/models.py`. Preserve source paths across planning and reference resolution. No outbound port is needed to interpret an in-memory snapshot.
- The planner calls this code after target eligibility is known with original indices still available. Keep label aliases in reference resolution. Add location-aware diagnostics via `app/authoring/diagnostics.py` and `diagnostic_text.py`. Include mode, effective options and nested choices in content fingerprints. Verify identical plans for Check and export.
- `app.native_processor.NativeProcessor` retains existing direct and generation publisher bindings. Extend `app/renderer/presentation.py` and `block_renderer.py` for bounded Slide and ordinary block children. Extend `app/renderer/typst_renderer.py` for matching document entry points. Render Tree with nested content and connectors, and Swimlanes with aligned labeled bands and accessible axis order. Test unconstrained and bounded heights independently.
- Adapt matrix values to the logical cell machinery in `app/authoring/tables.py`. Extend `app/renderer/tables.py` and `typst_tables.py` so composed cells dispatch through planned children, preserving nesting and the new axis labels. Keep the existing tagged Table and Markdown normalization and legacy cell projection separate. Qualify page breaks and fit for actual compiled output.
- Source dependencies point from UI and renderers into application and pure values. The two deployments share a contract and examples, never implementation imports. Keep generated projection reads at the existing boundary. Include new code in the JS resolver and Python graph checks, including re-exports, aliases, type edges and generated paths. No new exception is proposed.

## Delivery slices and risks

First verify native selection and moves on disposable data and agree the cross-product contract. Deliver the Slide with two Trees through both renderers, then grouping and hints, then both matrix mappings and Swimlanes. A failed native move proof blocks grouping acceptance. A failure to preserve associations, source identity or content blocks the corresponding output slice. Compatibility and reversion use the existing Layout and additive schema behavior described above.

## Publication and reconciliation mapping

The code changes and descriptive documentation belong to Apply. Stage protected companions locally for separately authorized integration. Paths here are project-relative.

| Basis | Action and destination | Required check |
| --- | --- | --- |
| Deltas under this change's `specs/` | Create `openspec/specs/arrange-outline/spec.md` with Purpose and requirements. Add the two requirements to `openspec/specs/authoring-ribbons/spec.md`. | Reconcile the Purpose, existing field and contextual rules, active deltas and all scenario links. |
| [Model mapping](domain-model-changes.md#publication-mapping) and [record mapping](architectural-decisions.md#records-and-publication-mapping) | Publish the mapped entries and decision with actual status. Add the capability, suite dependency, agreement fixtures and decision references in `openspec/catalog.json`. | Validate headings, current terminology, decision identifier and catalogue paths. |
| Realization above | Add Arrange under Authoring and interpretation under Plan output in `openspec/specs/suite-foundation/architecture/implementation-map.md`. Record final bindings and enforced checks. | Compare actual imports, composition and tests with the rendered map include. |
| Producer contract and ADR-suite-011 | Export `apps/lecturer-plugin/docs/authoring-contract.json` and `schema-manifest.json`. Add `apps/lecturer-app/app/contracts/arrange-authoring-extension.json` to the adjacent `manifest.json`. Index the extension and new `contracts/arrange-vectors.json` in `contracts/README.md`. | Compare final hashes, shipped identities, activation, typed read-back and older graphs. Review `source-record-contract.json` for full coverage before reusing its generic fields. |
| Ribbon controls and ownership | Extend Header and navigation, Linked and split settings and Implementation and checks in `apps/lecturer-plugin/docs/RIBBON.md`. | Match keyboard paths and target behavior to the compiled plugin. |

### arc42 views

During Apply update the editing paragraph in `openspec/system-architecture/building-blocks.md` with the preview and planner responsibilities. In `runtime.md` extend the Edit lecture flow with verification, interruption and target planning. Check rendered links and these two flows against real wiring. Keep the existing include pages. Defer the dependent decision navigation, glossary and protected map to the mappings above.

### User documentation plan

All paths below are under `user-doc/`. Reuse the two configured books and their native source and build paths. Keep the existing installation procedure and its graph preparation instructions.

| Audience and need | Basis | Action and target | Checks |
| --- | --- | --- | --- |
| Authors with an updated graph | `edit.md` side-by-side task and `ribbons.md` ribbon lookup | Keep both anchors and link to a new `arrange.md` after Edit in `SUMMARY.md`. Walk through two Trees, the Slide, grouping and returning to Layout. | Follow with keyboard on a disposable graph. Warn before shared structural edits. |
| Authors comparing notes | `media.md` Table paragraph and `handout.md` PDF columns | Cross-link to rich cells, matching, transpose and output differences in `arrange.md`. Retain existing tagged captions and page-column guidance. | Compare the Rust and Java example in HTML and compiled PDF. Check that screenshots and field names match if used. |
| Authors recovering after a change | `install.md` Prepare the graph, `updates.md` and `troubleshooting.md` export problems | Link existing Setup steps from Arrange. Add interrupted move and fallback recovery to troubleshooting. | Exercise recovery in isolation. Review whole pages for duplicated procedures, missing navigation, long tables and stale warnings. |

## Verification strategy

| Behavior or boundary | Test level and concrete check | Scope and limitation |
| --- | --- | --- |
| Preview and planner agree | Run `apps/lecturer-plugin/tests/arrange.test.js` and `apps/lecturer-app/tests/native/test_arrangements.py` on `contracts/arrange-vectors.json` through `npm test`. | Include both edit orders, hidden positions, collisions, rich cells, label aliases, transpose twice, incomplete rows, depth and mixed outputs. Compare IDs and roles, not pixels. |
| Real native edits | Add `apps/lecturer-plugin/tests/e2e/specs/arrange.spec.mjs` to the isolated Logseq suite. Exercise `npm run test:e2e` with matching builds. | Observe native UUIDs, order, references, typed fields, save races and reload. Inject timeouts at each application step and distinguish those tests from real moves. |
| Editor and rendered results | Extend compiled ribbon smoke and native HTML, Table, document and browser tests through `npm test` and the installed pair. | Check keyboard focus, per-output drafts, tag query budget, column geometry, readable labels, scoped headers, outline order, no missing or duplicated occurrences, actual PDF pages and both publication paths. |
| Production boundaries | Run `npm run contracts:check`, `npm run test:architecture`, `npm run check` and strict OpenSpec validation. | Extend `scripts/architecture-js.mjs`, `scripts/architecture.py` and negative controls in `scripts/tests/`. Require discovery of new modules. Reject a JS core import of the SDK adapter through a re-export and an aliased Python core import of a renderer. Check that CI runs the affected suites. |
| Books and procedures | Run `./scripts/book.sh build` and `python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py` with and without `--source-only`. | Inspect generated Arrange and arc42 pages, anchors, current terminology, all incoming links and documented procedures separately. Record any unavailable host or compiler qualification. |
