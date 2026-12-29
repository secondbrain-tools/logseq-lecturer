# Impact of Arrange

## Reviewed baseline

Planning started at `1f0b823` with local edits to the plugin, resolver tests, books and active changes. Preserve them. The [foundation map](../../specs/suite-foundation/architecture/implementation-map.md), [contract index](../../../contracts/README.md), packaged `manifest.json`, `layout-names-authoring-extension.json`, plugin `config/design-schema.js` and `docs/RIBBON.md` establish the current seams. ADR-suite-001, 011 and 018 cover deployment, extensions and Theme choices. The [model assessment](domain-model-changes.md) accounts for the pending Lecture and Tone vocabulary.

Today `captureSelection` in plugin `src/main.js` takes the first selected block. The gallery edits direct-child layouts. Publishing's `app/authoring/tables.py` derives one native heading axis from orientation and retains cell subtrees. The shared `project_cell` in `app/renderer/tables.py` linearizes some nested layouts. Neither the existing renderer nor a passing schema check establishes compositional support. Preservation through native moves remains unverified.

## Owners and consumers

Paths are relative to `openspec/specs/`.

| Exact capability path | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `arrange-outline/spec.md` | Authoring and Publishing | New contract | Owns scope, verified grouping, interpretation and per-output results. |
| `authoring-ribbons/spec.md` | Authoring | Added requirements | Owns the Arrange surface and editor hints. Keep the existing Layout gallery, field ownership, search, Join and accessibility rules. |
| `suite-foundation/spec.md` | Both | Reuse requirements, extend model and map | Edit lecture already covers structure. Install schema, Capture snapshot, Plan output, diagnostics and both publishers retain their boundaries. No new Slide positions or visibility rule. |
| `slide-context-formatting/spec.md` | Authoring | Unchanged | Keep the restricted untagged menu and the tagged Table editor. A multi-selection command operates on the selection. |
| `block-type-defaults/spec.md`, `neutral-default-theme/spec.md` | Both | Regression checks | Existing View and Tone resolution, fonts and heading emphasis remain applicable. |
| `generation-notices/spec.md`, `slide-content-fitting/spec.md`, `content-typesetting/spec.md`, `document-text-columns/spec.md` | Publishing | Reuse | Preserve fit reporting, fallback notices, pagination and reading order. Test rich cells and nested grids against these contracts. |
| `command-line-automation/spec.md` | Publishing delivery | Unchanged | Check and Generate consume the same plans without new command switches. |

Recheck active `default-title-slides-to-presentation` for target eligibility, `split-figure-captions` for Table and linked field routing, `simplify-views-and-expand-tones` for the gallery and `refresh-suite-default-slides` for fit and template styles. Do not copy their deltas into this change.

## Boundary assessment

| Process and driver | Core and application | External dependencies and disposition |
| --- | --- | --- |
| Install schema from Setup | Reuse SchemaInstaller and native read-back | Extend the Authoring projection under ADR-suite-011 and register its packaged revision. |
| Arrange from the outline, inspector or selection | New selection and interpretation rules in Authoring, coordinated by a guarded edit operation | Extend the Logseq adapter for ordered selection, insertion, moves and verification. Reuse typed saves and graph session checks. |
| Plan output from desktop and CLI | Extend TargetPlanner with pure occurrence mapping | Reuse captured native data and versioned decoding. No live graph reads during planning. |
| Publish direct output and Publish generation | Reuse composition and render a planned arrangement through HTML and Typst | Extend both renderer adapters. Existing compiler, staging and commit boundaries suffice. |

## Model, architecture, and documentation effects

The [design map](design.md#publication-and-reconciliation-mapping) inventories the producer files, consumer manifest, fixtures, model, glossary and binding updates. No change to public CLI options, tagged Table fields, Slide references or Template extension APIs. New fields require coordinated plugin and app qualification. A generated editor hint must never become acquired text.

## arc42 impact

Update `openspec/system-architecture/building-blocks.md` at the editing boundary and `runtime.md` at Edit lecture. Reuse the identity and snapshot account in `crosscutting-concepts.md`. The current deployment and context diagrams remain accurate. Reconcile the included model, map and decision navigation separately.

## User documentation impact

| Audience and need | Existing unit and gap | Action |
| --- | --- | --- |
| Authors arranging Slides and selected branches | `user-doc/edit.md` explains direct layouts. `ribbons.md` routes controls. Neither explains a structural edit. | Keep the basic task short and add a linked Arrange walkthrough. |
| Authors comparing notes in two outputs | `media.md` covers Table captions and `handout.md` covers document columns. | Distinguish the new matrix choice from these existing tasks. |
| Authors updating or recovering a graph | `install.md`, `updates.md` and `troubleshooting.md` already cover Setup and diagnostics. | Reuse installation steps and add recovery for interrupted grouping and invalid axes. |
