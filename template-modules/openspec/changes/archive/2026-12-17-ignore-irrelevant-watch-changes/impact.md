# Impact: ignore-irrelevant-watch-changes

## Reviewed baseline

- Revision `6d2fa8e` on branch `refine-content-ribbons`.
- `openspec/specs/suite-foundation/spec.md`; the unsynced deltas of `accelerate-generation-and-preview` ("Schedule automatic updates promptly") and `refresh-auto-preview-before-pdf`, and of `resolve-main-window-critique` in `suite-distribution` ("Report automatic generations").
- Code:
  - `apps/lecturer-app/app/watcher/page_monitor.py`: `DependencyProbe`, `PageMonitor.check_for_changes`;
  - `app/watcher/auto_generator.py`: `enable`, `invalidate`, `on_pages_changed`, `on_templates_changed`, `update_monitored_presentations`, `_run`;
  - `app/ui/auto_generate_ui.py`: `_show_run_event`;
  - `app/logseq/native.py`: `fingerprint`.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `suite-foundation` | Owner of automatic updates | Contract delta | Adds "Start automatic updates only for relevant changes". "Schedule automatic updates promptly" (unsynced) is unchanged. |
| `suite-distribution` | Owner of the desktop Log | Unchanged | "Report automatic generations" already puts each automatic run in the Log; the reason is one more line of that section. |

## Boundary assessment

- **Dependency probe.** `DependencyProbe.capture_rows` returns the digest and one hash per row, both without timestamp fields; `capture` keeps returning the digest.
- **Page monitor.** The first check of a Publication sets its comparison value; later checks report the changed Publications and their number of changed rows and whether assets changed.
- **Automatic generator.** Collects the reasons of the changes that a run covers and reports them with the run's `started` event.
- **Desktop.** Writes the reason under the run's Log heading.

No cross-context contract, port of another context or shared kernel changes.

## Model, architecture, and documentation effects

- Domain model, glossary and process definitions: not affected; see `domain-model-changes.md`.
- `openspec/specs/suite-foundation/spec.md`: one added requirement, merged during integration.

## arc42 impact

No view changes.

## User documentation impact

`user-doc/README.md`: one sentence in the Auto-generate paragraph on the reason line (design, "User documentation plan").
