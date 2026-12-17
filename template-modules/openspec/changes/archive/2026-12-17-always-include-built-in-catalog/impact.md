# Impact: Always include the built-in catalog

## Reviewed baseline

`suite-distribution` requires that settings with only custom folders keep their custom-only interpretation unless the user opts in. `command-line-automation` requires `templates copy --add-root` to turn on `templates.include-builtins`. `neutral-default-theme` owns Copy template and the exact selection of artifacts.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `suite-distribution` | Publishing owns catalog composition | Requirement delta | The default and the direction of the choice change. |
| `command-line-automation` | Names the setting | Requirement delta | The setting is replaced. |
| `neutral-default-theme` | Copy template and selection | Reuse | A copy is still used alongside the built-ins, and missing IDs are still errors. |

## Boundary assessment

`resolve_template_roots` in `app/config.py` is the one place that composes the catalog roots. The desktop menus, generation, the runtime manager, the watcher and the command line all use it. No port or adapter changes.

## Model, architecture, and documentation effects

No term, model or architecture view changes. The user guide page `user-doc/themes.md`, the replacement table in `user-doc/command-line.md` and the settings references of the Lecturer app change.

## Slide reference impact

- `apps/lecturer-app/app/native_processor.py` no-impact — A composition error keeps its code; the planned Slides and each Slide reference are unchanged.
