# Impact: remember-list-grouping

## Reviewed baseline

- Revision `aa77016` on branch `refine-content-ribbons`.
- `openspec/specs/presentation-selection/spec.md`, "Select presentations by parent page"; the modification of the same requirement in the active change `add-command-line-automation`, which is not this change's work.
- `openspec/changes/refresh-desktop-appearance/specs/suite-distribution/spec.md`, "Remember the Auto-generate switch".
- Code:
  - `apps/lecturer-app/app/state.py`: `AppState`, `save_to_file`, `load_from_file`;
  - `app/ui/check_list.py`: `render_groups`, `_expanded`, `_toggle_focused_branch`;
  - `app/ui/publish_page.py`: `_build_toolbar`;
  - `app/ui/theme.py`: `_mark_sources`;
  - `app/gui.py`: `restore_ui_from_state`, `update_presentation_listbox`, `on_closing`, the tooltips.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `presentation-selection` | Owner | Contract delta | "Select presentations by parent page": the view choice and opened groups are remembered, groups start closed, open all and close all. |
| `suite-distribution` | Owner of the desktop application | Unchanged | "Remember the Auto-generate switch" already covers the switch; the Outputs choice is already saved. |

## Boundary assessment

- **Saved state.** `AppState` gains `group_by_parent_page` (default off) and `expanded_groups` (a list of group row identifiers). Older state files without the keys load with the defaults.
- **Check list.** `CheckList` opens a group only when it is remembered as open or while a search runs. It reports the lecturer's own opening and closing, offers `expand_all`, `collapse_all` and `expanded_groups`, and keeps the search's temporary opening out of the memory.
- **Desktop composition.** `app/gui.py` restores the view and the opened groups and writes them back into the state, which is saved when the window closes, as before.

No cross-context contract, port of another context or shared kernel changes.

## Model, architecture, and documentation effects

- Domain model, glossary and process definitions: not affected; see `domain-model-changes.md`.
- `openspec/specs/presentation-selection/spec.md`: one modified requirement, merged during integration.

## arc42 impact

No view changes.

## User documentation impact

`user-doc/README.md`, the paragraph on **Group by parent page** (design, "User documentation plan").
