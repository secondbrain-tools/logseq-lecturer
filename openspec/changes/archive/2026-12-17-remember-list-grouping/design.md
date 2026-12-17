# Design: remember-list-grouping

## Approach and decisions

- **Reuse the state file.** The view choice and the opened groups join `AppState` and are saved with it when the window closes, like the Auto-generate switch and the Outputs choice.
- **The list owns its groups.** `CheckList` already keeps the open state of its groups between renders. It now starts them closed, reports the operator's changes and offers open all and close all; the window only saves and restores.
- **A search is temporary.** A search opens matching branches without touching the memory, as the list already did for its in-session memory.

## Hexagonal realization

### Saved state

- `AppState.group_by_parent_page: bool = False` and `AppState.expanded_groups: list[str] = []`, both saved in `state.json`. A state file without the keys loads with these defaults.
- `expanded_groups` holds the list's branch row identifiers, the path of page identities such as `/page:<uuid>/page:<uuid>`. Only open groups are stored.

### Check list

- `render_groups` opens a branch when a search is active or the branch is remembered as open; otherwise it is closed. The previous default was open.
- `set_expanded(ids)` replaces the remembered open groups; `expanded_groups()` returns them, including the open state of the branches shown outside a search.
- `<<TreeviewOpen>>`, `<<TreeviewClose>>` and the Return key on a branch update the memory after Tk has changed the row, outside a search, and call `on_expand(ids)`.
- `expand_all()` and `collapse_all()` set every shown branch and, outside a search, the memory, and call `on_expand(ids)`.

### Desktop composition

- `PublishPage` adds two icon buttons, `expand_all_button` and `collapse_all_button`, after **Group by parent page**, packed only while the grouped view is on. Their icons, `expand-all` and `collapse-all` (two chevrons pointing down and up), are theme marks, so they follow the colour scheme.
- Tooltips: "Open all groups" and "Close all groups".
- `restore_ui_from_state` sets the toggle from `group_by_parent_page`, gives the publication list `expanded_groups`, and shows or hides the buttons.
- Turning the toggle on or off writes `group_by_parent_page`; `on_expand` writes `expanded_groups`. The state is saved when the window closes.

## Delivery slices and risks

| Slice | Content | Risk and mitigation |
| --- | --- | --- |
| 1 | Saved fields and the list's open state | A Tk open event fires before the row changes: the memory is read with `after_idle`. |
| 2 | Buttons, icons, tooltips, restore | The toolbar overflowing at narrow widths: a test checks that the search field keeps a usable width at the default window size. |
| 3 | User guide | – |

## Publication and reconciliation mapping

None outside the requirement merge.

## Verification strategy

| Concern | Test | Real dependency |
| --- | --- | --- |
| Saved state | `test_list_grouping.py`: both fields round-trip through `state.json`; an old file without them loads the defaults | Real file in a temporary settings folder |
| Check list | `test_list_grouping.py`: closed by default, remembered groups open, a search opening branches without changing the memory, open all and close all inside and outside a search, the Return key and Tk's open event updating the memory | Real Treeview |
| Window | `test_list_grouping.py` on the real main window for every scenario: restart in the grouped view, first grouping closed with the buttons shown, open all surviving a refresh, the buttons hidden in the flat view, the search scenario, the search field keeping at least 120 pixels and Refresh its full width at 781 pixels | Real Tk main window, fake catalog |
| Colour schemes | The new marks exist in light and dark | Real Tk |

## arc42 views

No view changes.

## User documentation plan

| Reader and need | Basis | Action and target | Check |
| --- | --- | --- | --- |
| Lecturer browsing a large hierarchy | The modified requirement | `user-doc/README.md`, the paragraph on **Group by parent page**: groups start closed, the two buttons, the remembered choice and groups | Read against the code and tests; `docs-check.py --source-only` |
