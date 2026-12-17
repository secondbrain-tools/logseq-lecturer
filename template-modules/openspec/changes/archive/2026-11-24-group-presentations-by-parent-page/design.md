# Design

## Approach and decisions

Build a read-only picker projection from native page references. Keep page ancestry distinct from the existing outline breadcrumb, which can include block titles and is used to disambiguate labels. Use the loaded selection data for grouping and search. Keep view state local to the picker, and use the existing selection state for publication keys.

A selected item can be hidden by search or a collapsed branch. Show the selected count in the presentation picker and keep selection updates tied to the current view's interaction. Store and restore the publication keys through the existing state path regardless of the active widget.

## Hexagonal realization

### Select presentations / Publishing

- **Driving adapter and application entry point.** In `apps/publisher/app/gui.py`, extend `create_single_page_frame` and `update_presentation_listbox` to pair the existing flat list with an extended-selection `ttk.Treeview`. Make the toggle available in Presentation mode and route a picker **Refresh** action through `_load_selection`. Feed both views from NativeSelection and route leaf changes through `on_presentation_selection` into AppState. Keep publication keys authoritative during save, restore and repopulation. Group headers expand or collapse and never contribute keys.
- **Application rules.** Extend `NativeSelection` in `apps/publisher/app/logseq/selection.py` to supply ancestry and the same eligible keys as the flat view. Implement a pure `group_presentations` function in `apps/publisher/app/logseq/presentation_selection.py` that receives eligible keys, labels and root-to-parent UUID/title sequences and produces the ordered, searchable branches. Sort siblings by case-folded title or label and break ties by UUID. Keep the grouped projection reusable without Tk or host I/O.
- **Outbound boundary.** Extend the discovery projection of `NativeRepository.discover` in `apps/publisher/app/logseq/repository.py` with optional page ancestry for the desktop selection read. `NativeSelection` already receives the repository from composition. Resolve native parent references and use the native containing-page reference as the anchor for blocks. End the path at the built-in Library's UUID, verified against the supported host. Reuse the batched `pull_ids` and current-session read pass. Cache ancestor results within the pass and share reads across siblings. Translate to ordered UUID/title pairs before returning selection data.
- **Driven adapter and composition.** Reuse `NativeGateway.query` over authenticated HTTP. `PresentationApp._load_selection` and `UICalls` retain the existing repository, session and selection bindings. `UICalls.selected_keys` remains the downstream handoff to the generation and watcher paths.
- **Source direction.** The Tk adapter and the existing mixed NativeSelection bridge may depend on the pure grouping function. That function depends on plain values and standard-library types, with no imports of the repository, Logseq transport, Tk, or generated plugin resources. Classify `app.logseq.presentation_selection` in the existing Python graph checker as application logic. Keep native decoding and HTTP reads in the existing adapters. No cross-deployment import is needed.
- **Runtime and failures.** Resolve ancestry during the background load and discard stale results through the existing session-aware loader. A hierarchy-specific invalid or missing reference must leave the affected presentation usable in the flat view and give a grouped-view diagnostic. Keep unresolvable ancestry distinct from a genuinely top-level page. Retain the existing failure behavior for a failed discovery or graph-session check. A move or rename becomes visible on refresh, with selection restored by key.
- **Verification.** Use the matrix below to exercise the pure projection, repository with the real host, desktop widget composition, and dependency enforcement.

## Delivery slices and risks

First confirm page hierarchy and containing-page data with the authenticated Logseq fixture, then deliver the repository and grouping projection through the presentation picker. Use the existing output-selection and graph-session regressions when wiring the alternative view. Browsing introduces no data migration, and reverting the feature requires no graph or artifact changes.

## Publication and reconciliation mapping

| Source or inspected basis | Action | Maintained target | Required check |
| --- | --- | --- | --- |
| Foundation map and the realization above | Reconcile the staged [implementation map section](companions/implementation-map.md) during authorized integration. | `openspec/specs/suite-foundation/architecture/implementation-map.md`, boundaries and bindings | Match the landed symbols, direction, real-adapter evidence and verification commands. |
| Model and language assessment | Reconcile the process entry after the requirement owner is published. | See the model assessment's publication mapping. | Check the process heading and its index link in the intended output. |
| Existing catalog and new capability delta | Register the published capability in the existing catalog as part of integration. | `openspec/catalog.json` | Verify owner, path and links against the merged baseline. |

## Verification strategy

| Behavior or risk | Test level and concrete check | Scope |
| --- | --- | --- |
| Correct grouping independent of UI | Test `group_presentations` with nested and untagged page paths, top-level presentations, duplicate titles and matching ancestor search. Test eligible-key projection in `apps/publisher/tests/native/`. | Pure and application tests use supplied data. |
| Native parent discovery | Extend the fixture-backed repository suite and `apps/publisher/tests/e2e/production-specs/`. On isolated Logseq 2.0.2, create nested pages and an outline block Publication, move a page, and compare the before/after UUID paths read through production Gateway and Repository. Include a same-title or rename case and a shared-ancestor batching check in the appropriate suite. | Run the focused production spec through the existing Playwright harness and native release wrapper. Captures and mock rows support regressions. The live host check qualifies the external shape. |
| Selection and refresh wiring | Add a desktop Tk smoke under Xvfb using the production picker wiring. Toggle views, expand/filter, select two leaves, collapse one branch, refresh after reparenting, and verify keys handed to generation. Cover Group and Document mode regression and stale session rejection. | Exercise actual widget events and the saved selection path. |
| Dependency direction | Run `npm run test:architecture` and add a negative control for a concrete repository import from the pure grouping module. Ensure the new module participates in the production import graph. | Use the existing Python resolver and keep its alias/re-export and dynamic import controls. |
| Documentation accuracy | Build with `./scripts/book.sh build` and run both source-only and rendered `docs-check.py` checks. Review the picker procedure against the desktop smoke. | Record link/rendering checks separately from procedure evidence. |

## arc42 views

Reuse the Runtime view and its existing selection-to-generation sequence. Revalidate the handbook's owned map inclusion and the model-view and glossary targets from the publication mapping.

## User documentation plan

| Audience, need and prerequisites | Inspected basis | Action and maintained target | Checks and review signals |
| --- | --- | --- | --- |
| Desktop operator connected to a native Logseq DB graph who wants to locate and select presentations | `user-doc/README.md`, Install and connect and First export | In First export, explain the actual toggle, parent search, refresh after a move and the flat view. Use a small path example. Retain the current prerequisites and generation procedure. | Review the entire First export section and its place in the guide for duplication or stale labels. Run the safe picker procedure in an isolated test and check both configured books. |
