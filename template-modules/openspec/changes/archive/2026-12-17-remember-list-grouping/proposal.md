# Proposal: remember-list-grouping

## Why and outcome

Lecturers who keep many Presentations under a deep page hierarchy turn on **Group by parent page** in the Lecturer app. Today the app forgets that choice: every start shows the flat list again. In the grouped view every group starts open, so a large graph shows a long list, and the groups a lecturer closed open again after a restart.

Outcome: the app remembers **Group by parent page** and which groups the lecturer opened. Groups start closed, and two small buttons open or close all groups at once.

The lecturer asked to remember the Auto-generate switch and the Outputs choice as well. Both are already remembered: the Auto-generate switch by "Remember the Auto-generate switch" (change `refresh-desktop-appearance`), the Outputs choice through `presentation_only` and `document_only` in the saved state. The lecturer chose to add the opened groups and nothing else (2026-12-11).

## Scope and acceptance

In scope:
- **Remember the view:** the **Group by parent page** choice is restored in the next session.
- **Groups start closed:** a group the lecturer has not opened is shown closed. A search still opens the branches of matching Presentations while it lasts.
- **Remember opened groups:** groups the lecturer opened stay open across a refresh and a restart, as long as the page still has the same place in the hierarchy.
- **Open all and close all:** two icon buttons with tooltips after **Group by parent page**, shown only while the grouped view is on.

Acceptance examples are the scenarios in `specs/presentation-selection/spec.md` of this change.

Not in scope:
- remembering the search text, which stays per session so that every checked row is visible after a start;
- remembering the open tab or other window state.

## Owning contexts and architecture

The change belongs to the `presentation-selection` capability, which owns the grouped view. The work stays in the desktop composition:
- `app/state.py`: two saved fields;
- `app/ui/check_list.py`: closed by default, the opened groups, open all and close all;
- `app/ui/publish_page.py`, `app/ui/theme.py` and `app/gui.py`: the buttons, their icons and tooltips, and restoring the view.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `presentation-selection`: "Select presentations by parent page" is modified.

## Decisions and risks

- **Icon buttons.** The list toolbar has about 80 pixels to spare at the usual window width. Two text buttons need about 200 and would shrink the search field to about 30 pixels; two icon buttons leave it about 150. The lecturer chose icon buttons (2026-12-11).
- **Group identity.** A group is identified by its path of page identities, as the list already does. A page that moves to another parent therefore starts closed at its new place.
- **Integration conflict.** The active change `add-command-line-automation` also modifies "Select presentations by parent page". Whichever change is synced second merges both modifications.
- **Sequencing.** Apply starts from commit `aa77016`.
- **Unresolved:** none. ADR assessment: no ADR required (see `architectural-decisions.md`).
