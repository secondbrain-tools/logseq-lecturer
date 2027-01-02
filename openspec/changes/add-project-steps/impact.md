# Impact of Workspaces and Project steps

## Reviewed baseline

The [suite model](../../specs/suite-foundation/domain-model.md), [implementation map](../../specs/suite-foundation/architecture/implementation-map.md), [glossary](../../system-architecture/glossary.md) and [contract index](../../../contracts/README.md) at `c95f6da` supply the baseline. This plan considers the existing working tree, including [Browser Panes](../add-interactive-browser-panes/specs/interactive-browser-panes/spec.md), [Presentation services](../manage-presentation-services/specs/presentation-services/spec.md) and [desktop Preview and Present](../streamline-desktop-preview-and-present/design.md). Their local changes do not establish baseline publication.

Under `apps/lecturer-app/app`, `logseq/presentation_selection.py` groups by page ancestry. `logseq/repository.py:NativeRepository.group_members` reads ordered child references. `logseq/selection.py:NativeSelection.publications` deduplicates selected Lectures. That flattening loses the source needed to distinguish Project assignments. `gui.py` currently composes Publish, Artifacts, Problems and Log. `state.py` remembers one selection and output directory. `artifacts/models.py` indexes outputs. `presentation/sessions.py` resolves the editor beneath a copy of published runtime resources. Placing private materials there would distribute them with the deck.

## Owners and consumers

Paths below are relative to `openspec/specs` unless identified as overlays.

| Capability | Disposition and reason |
| --- | --- |
| `workspaces/spec.md` | Add local management, selection, assignments, working modes, duplication and cross-Workspace browsing. |
| `project-steps/spec.md` | Add references, occurrence instructions and session operations for prepared material. |
| `presentation-selection/spec.md` | Amend Select presentations by parent page. Navigation-only rows need a narrow exception for contextual commands. Preserve CLI and checked-key behavior. |
| `suite-foundation/spec.md` | Reuse graph and Lecture keys, Check lecture, Plan output, output ownership, direct and history publication, automatic updates and Preview. Add model and implementation map companions. |
| `suite-distribution/spec.md` | Preserve desktop keyboard access, status text, output changes, existing shortcuts, auto-update preferences and existing slide opening. Apply the same checks to the new tab. |
| `interactive-browser-panes/spec.md` and `presentation-services/spec.md` (overlays) | Reuse the editor source, private delivery and the exact opening's service permissions. Project preferences cannot extend the permitted service set. Recheck the overlays before implementation. |
| `authoring-ribbons/spec.md`, `command-line-automation/spec.md` and `generation-notices/spec.md` | Use contextual fields and existing CLI keys, checks and document notices. CLI validation needs no local Workspace. |
| `demo-graph/spec.md` and `product-website/spec.md` | Review offline coverage and keep public examples independent of private folders and external executables. |

## Boundary assessment

| Process and owner | Entry, boundary and adapter impact |
| --- | --- |
| Manage Workspaces and Activate a Workspace in Publishing | New desktop commands use a local registry and versioned settings. Bind existing native discovery, automatic sessions and artifact lookup without changing graph identity. |
| Configure Projects in Publishing | A shared desktop command handles Workspaces and Publish. Resolve keys through source associations and local file review. Delegate browsing to the system and tests to Presentation services. |
| Edit lecture in Authoring | Extend the plugin inspector and browser field policy through guarded Logseq writes and read-back. |
| Plan output and Follow preview in Publishing | Keep references private. Capture the selected context at opening and resolve service folders through authorized session bindings. |
| Apply a project step in Publishing | A desktop request drives file review, commit and session operations through the Preview service. The browser only consumes the resulting binding. |

## Architecture and documentation impact

The [design](design.md#hexagonal-realization) maps symbols, contracts, adapters and failure boundaries. The [model assessment](domain-model-changes.md) covers terminology. The Runtime and Building blocks views need the Workspace selection and delivery flow. Crosscutting concepts already covers graph identity and private sessions. Reconcile protected records and references using the [publication map](design.md#publication-and-reconciliation).

The current user guide splits selection, generated files and presentation services across separate topics. A trainer needs a single setup procedure for assignments and reuse. A presenter needs the consequences of changing live files beside the actions. The [reader plan](design.md#user-documentation-plan) maps those needs, recovery and operator guidance. No installation or graph migration is needed for an ordinary Lecture.

## Slide reference impact

- `apps/lecturer-plugin/config/authoring-semantics.js` no-impact — The activation rules select fields for Code server panes. They preserve Presentation output settings and ancestor visibility.
- `apps/lecturer-plugin/config/design-schema.js` no-impact — The new properties describe a Project and its optional action. They do not determine which Slides appear in the Presentation.
- `apps/lecturer-plugin/src/main.js` no-impact — The ribbon suggests an icon value without changing the Slide reference picker or its candidates.
- `apps/lecturer-plugin/src/outline-controls.js` no-impact — The outline offers the same icon suggestion and leaves Presentation eligibility and reference resolution unchanged.
- `apps/lecturer-app/app/contracts/*authoring-extension.json` no-impact — Revisions 32 and 33 add Browser Pane fields only. Neither extension changes Slide reference fields or visibility rules.
- `apps/lecturer-app/app/contracts/manifest.json` no-impact — Pinning the two Project extensions preserves all existing Slide reference contracts.
- `apps/lecturer-app/app/logseq/target_snapshot.py` no-impact — Service validation reads pane occurrences after Presentation visibility and contents planning. It does not change the Slide sequence.
- `apps/lecturer-app/app/native_processor.py` no-impact — The private runtime specification affects cache reuse for the planned Presentation. The planner still determines Slide reference targets before capture.
