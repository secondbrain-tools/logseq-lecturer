# Design: ignore-irrelevant-watch-changes

## Approach and decisions

- **Compare content, not timestamps.** The dependency probe keeps its scope, every row the export can read, and leaves out only the fields whose last name part is `updated-at` or `created-at`.
- **A baseline is not a change.** The first check of a Publication only records its comparison value. A Publication that newly joins the selection still counts as changed, as today.
- **Say why.** Each run's reason travels with the run's `started` event into the Log.

## Hexagonal realization

### Dependency probe

- `VOLATILE_FIELDS = {"updated-at", "created-at"}`; a field is volatile when the part after its last `/`, without a leading `:`, is in the set.
- `DependencyState(digest, rows, assets)`: `rows` maps each row's `uuid` (or its id) to the hash of the row without volatile fields; `assets` is the asset digest map.
- `capture_rows(identity, cancel=None) -> DependencyState`; `capture(identity, cancel=None)` returns `capture_rows(...).digest`, so existing callers and tests keep their contract. The digest covers the same rows, assets, errors and missing ids as before, with volatile fields removed from every row and schema entity.

### Page monitor

- `check_for_changes` keeps `DependencyState` per key. Without a previous state it records the new one and reports nothing, unless the key newly joined the selection.
- For a changed key it records `changes[key] = (rows, files)`: the number of rows that were added, removed or changed, and whether `assets` differ.

### Automatic generator

- `invalidate(*reasons)` adds new reasons to the pending ones; a run takes and clears them and reports `('started', "; ".join(reasons) or None)`. A superseded run puts its reasons back in front, so the run that replaces it reports them too.
- Reasons: "Auto-generate was turned on" (`enable`); per changed Publication "N block(s) changed in “Label”", with " and its files" when assets changed, or "Files changed in “Label”" when only assets changed, or "Logseq data changed for “Label”" when neither a row nor a file changed (for example an asset that could not be read) (`on_pages_changed`, labels through `UiCalls.selection_label`, the key when that fails); "Templates changed" (`on_templates_changed`); "The selection changed" (`update_monitored_presentations`).

### Desktop

- `_show_run_event` writes the reason under the "Auto-generate" heading when the payload is a text.

## Delivery slices and risks

| Slice | Content | Risk and mitigation |
| --- | --- | --- |
| 1 | Volatile fields and row hashes in the probe | A future export reading a timestamp would miss changes: `test_watcher.py` documents the excluded fields, and the grep in `verification.md` records that no app code reads them today. |
| 2 | Baseline and change counts in the monitor | The blind spot at start (proposal). |
| 3 | Reasons in the generator and the Log | – |

## Publication and reconciliation mapping

None outside the requirement merge.

## Verification strategy

| Concern | Test | Real dependency |
| --- | --- | --- |
| Probe | `test_watcher.py`: on the native fixture graph, changing only `updated-at` and `created-at` of the Publication's rows and its page leaves the digest unchanged; changing a block's text changes it and its row hash; the existing asset, source-title and property tests still pass | Real `NativeRepository` on the fixture host |
| Monitor | `test_watcher.py`: the first check reports nothing; a newly selected key still counts; one changed block gives `(1, False)`, an asset change `(0, True)` | Fake probe states |
| Generator | `test_watcher.py`: turning on with an unchanging probe runs exactly once in five seconds without a cancelled run (the planning experiment as a test); reasons for each trigger reach the `started` event | Real `AutoGenerator` and `PageMonitor` threads, fake probe and export |
| Desktop | `test_publish_page.py`: the reason appears under the run's heading | Real Tk main window |

## arc42 views

No view changes.

## User documentation plan

| Reader and need | Basis | Action and target | Check |
| --- | --- | --- | --- |
| Lecturer wondering why a run started | The added requirement | `user-doc/README.md`, the Auto-generate paragraph: each run's Log section starts with its reason | Read against the code and tests; `docs-check.py --source-only` |
