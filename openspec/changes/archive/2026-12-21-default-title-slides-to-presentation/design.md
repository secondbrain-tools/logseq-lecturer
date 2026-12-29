# Design: Title Slide visibility

## Approach and decisions

Resolve the Title Slide fallback during Plan output, before traversing the Slide's children or acquiring target assets. Apply it to the existing native Title choice on a canonical Slide. Template-provided slide appearance and a missing Slide Type do not turn the generic fallback into a Title Slide fallback. Existing local and configured Visibility precedence comes before this fallback. The ribbon describes the normal default without persisting it or promising the effective export result.

## Hexagonal realization

### Plan output and Publish generation in Publishing

- **Entry and composition.** The CLI and GUI invoke `NativeProcessor`. `TargetSnapshotBuilder.prepare` constructs `SettingsResolver` and calls `validate_model`, which invokes `TargetPlanner.plan`. Reuse the existing plan and asset-selection interfaces.
- **Policy.** Put the conditional Visibility fallback in the existing Publishing settings policy used by `SettingsResolver` and `BasicSettings`. Resolve the canonical native Slide Type for this rule independently of renderer target. Reuse the current choice and presence states. Keep ordinary `show` as the packaged generic default. Apply the same Title Slide eligibility when checking external reference ancestry, along with existing reference restrictions and diagnostics.
- **Acquisition and dependencies.** `SnapshotAcquirer._included` can continue its early filtering for explicitly excluded branches. Capture metadata conservatively for unset Visibility because composition and configured defaults are resolved later. The completed target plan selects required assets in `TargetSnapshotBuilder.prepare`. Keep the new policy within Publishing's existing source dependency graph. The native gateway, decoders and packaged contracts retain their current interfaces.
- **Output and failure.** `TargetPlanner.plan` excludes the branch before planning descendants, contents, anchors or assets. Existing diagnostics and atomic generation handling govern references to excluded targets. Reveal and Typst consume the plan through their current entry points. Typst's Publication metadata title stays in `typst_renderer.py`.

### Edit publication in Authoring

- **Entry and composition.** `outline-controls.js` and the inspector in `main.js` call `ribbon-model.js` for choice state and help. Use the selected element's typed model and native Slide Type to display the normal fallback.
- **Policy and dependencies.** Derive the caption and accessible description in the shared pure ribbon model. Retain every explicit option and its stable choice key. Distinguish missing Visibility from an explicit choice, including an explicit Presentation only. Reuse existing save/reset operations and Logseq SDK read-back. Changing Slide Type alone must preserve any stored Visibility. No new imports across the deployment boundary or additional host reads are needed.

## Delivery slices and risks

Implement the Publishing and Authoring changes together. Existing Title Slides with unset Visibility change behavior automatically. Authors can recover the former inclusion by selecting Always. Existing explicit choices, ancestor exclusions and configured defaults continue to take precedence. Preserve compatible Theme composition and prior committed output on failed export.

## Publication and reconciliation mapping

| Source or inspected basis | Action | Maintained target | Required check |
| --- | --- | --- | --- |
| Both change-local specification deltas | Reconcile requirements during integration | `openspec/specs/suite-foundation/spec.md` and `openspec/specs/authoring-ribbons/spec.md` | Review precedence and scenarios against implementation and baseline. |
| Existing implementation map and the realization above | Prepare a companion updating the bindings for Plan output and Edit publication | `openspec/specs/suite-foundation/architecture/implementation-map.md`, Boundaries and composition and Task-oriented Edit publication binding | Verify exact modules, symbols, source dependencies and existing arc42 links. |
| `contracts/README.md` and packaged Visibility/Slide Type meanings | Reuse current field projections and ownership references | Producer projections, packaged runtime contract, and historical freeze | Run the existing contract check. Verify that native IDs and configuration/API surfaces are preserved. |

## Verification strategy

| Behavior or boundary | Concrete check | Scope |
| --- | --- | --- |
| Publishing settings and target planning | Extend `test_resolver.py` and `test_planner.py` for unset Title and Standard Slides, explicit choices, reset, configured default precedence, and subtree exclusion. Confirm the existing diagnostic for references to hidden content, including external ancestry. | In-process native model and output plans. |
| Acquisition and output wiring | Exercise target preparation with a native fixture and the real configured resolver. Confirm document asset selection skips the excluded branch and includes it when an override applies. Export both targets with the normal pipeline and Typst compiler. Check the authored title and subtitle in Reveal and their absence from PDF, which retains Publication metadata and Standard Slide content. Repeat with Always. | Isolated native fixture and real output renderers. |
| Authoring choice and persistence | Exercise `ribbon-model.js` display/help tests and the isolated Logseq ribbon harness for selection, read-back, reset and a type change with a stored override. | Cover shared outline and inspector behavior, including opening without graph writes. |
| Module graph and contracts | Run `npm run test:architecture` and `npm run contracts:check`. Confirm the existing architecture negative controls execute. | Python and JavaScript production dependency scans and packaged field contract consistency. |

## arc42 views

Reuse the runtime and building-block views. Reconcile the owned implementation map using the companion above. The glossary and ADR index retain their current entries.

## User documentation plan

| Audience and need | Inspected basis | Action and maintained target | Checks |
| --- | --- | --- | --- |
| Publication authors editing a Title Slide | Existing Lecturer ribbon and Defaults and DesignProfiles guidance | Update Choose where content appears in `user-doc/ribbons.md` and Where a value comes from in `user-doc/defaults.md`. The current `user-doc/README.md` links to the ribbon chapter and needs no duplicate procedure. Retain book navigation. | Review both units, verify menu terminology and reset with isolated Logseq, build configured books, and run source and rendered documentation checks. |
