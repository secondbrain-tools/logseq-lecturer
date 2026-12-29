# Impact: Title Slide visibility

## Reviewed baseline

The suite foundation implementation map and its Plan output and Edit publication definitions establish the boundaries. The Authoring field projection currently declares `show` as the generic Visibility fallback, and Slide Type has a native Title choice. The authoring-ribbons baseline describes how the ribbon displays missing Visibility. The presentation appearance change treats title style as a display choice and preserves visibility, so this change owns the separate output policy. The Typst renderer separately builds a title block from Publication metadata.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `suite-foundation` | Publishing owns Plan output | Requirement delta | Define Title Slide subtree eligibility with unset Visibility. |
| `authoring-ribbons` | Authoring owns Edit publication controls | Requirement delta | Display the normal Title Slide fallback and support explicit choices and reset. |
| `neutral-default-theme` | Themes consume planned Slides | Reuse | Title treatments continue to render Slides admitted by the plan. |

## Boundary assessment

| Process and owner | Entry point and application boundary | Ports and consuming adapters |
| --- | --- | --- |
| Edit publication in Authoring | Outline and inspector use the shared `ribbon-model.js` Visibility representation and existing typed save and reset operations. | Reuse the existing Logseq SDK boundary, local-value read-back, and the native field projection indexed by `contracts/README.md`. The display change needs no extra host calls. |
| Capture snapshot and Plan output in Publishing | CLI and GUI use `NativeProcessor`. `TargetSnapshotBuilder` calls `validate_model`, which normalizes native values and invokes `TargetPlanner`. | Reuse native decoding, the existing resolver policy, the target plan, and asset selection. Review reference and acquisition consumers so none bypasses the new default. |
| Publish generation in Publishing | `NativeProcessor` composes the Reveal and Typst renderers and generation commit. | Reuse the existing render and package interfaces. The Typst title block still reads Publication metadata. |

## Model, architecture, and documentation effects

The established Slide Type choices, Visibility meanings, processes, and glossary links remain sufficient. The application policy combines two existing values. Existing choice IDs, legacy aliases, outputs, references, and configuration shapes require no migration. Review the generic fallback consumers in `planner.py`, `resolver.py`, `snapshot.py`, and both ribbon entry points. Record edition and export evidence from the real wiring during Apply.

## arc42 impact

The runtime, deployment, and navigation views can be reused. Map the concrete visibility bindings to the owned implementation map through a change-local companion for integration.

## User documentation impact

| Audience and task | Existing unit and gap | Action |
| --- | --- | --- |
| Authors exporting presentations and documents | The ribbon section of `user-doc/README.md` states Always as the default. The defaults guide explains local and configured settings. Both are linked in the existing book navigation. | Update the ribbon paragraph with the Title Slide behavior and override procedure. Update the Visibility explanation in `user-doc/defaults.md` for the precedence and reset behavior. Retain both current units and navigation. |
