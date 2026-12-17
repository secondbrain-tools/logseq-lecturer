# Design: Always include the built-in catalog

## Approach and decisions

- **Setting.** `templates.only-custom-directories` is a new setting with the default `false`. The earlier key `templates.include-builtins` is dropped when settings are loaded and disappears from the file when they are saved. It is not converted: the desktop app wrote `false` into every file, so the value does not show whether a user chose it.
- **Composition.** `resolve_template_roots` appends the built-in catalog unless the new setting is on. Without custom folders the built-in catalog is used in any case.
- **Availability of the box.** `missing_for_custom_only` in `app/application/catalog.py` reads the listed folders without the built-in catalog and names which of Template and Theme is missing. Each output resolves one Template and at least one Theme, so these two are the minimum. The check does not judge whether the folders suffice for a given Publication. A missing artifact is reported when it is needed.
- **A box that is on.** It stays on and can be turned off while a folder cannot be read. Otherwise a disconnected drive would change the saved choice. Removing the last folder turns it off.
- **Duplicate IDs.** They remain an error, as `suite-distribution` requires. The banner names the ID and the two remedies.
- **Error codes.** `UnknownArtifactError` carries the code `ARTIFACT_UNKNOWN` with type and ID. `_error_code` in `app/native_processor.py` keeps the code that leads the text of any other composition error. Before, all of them were reported as `TARGET_INPUT_INVALID`, which is described as an internal problem.

## Publication and reconciliation mapping

| Source | Action | Maintained target |
| --- | --- | --- |
| Both specification deltas | Reconcile during integration | `openspec/specs/suite-distribution/spec.md`, `openspec/specs/command-line-automation/spec.md` |

## Verification strategy

| Behavior | Check |
| --- | --- |
| Composition, earlier key, duplicate IDs | `test_legacy_template_startup.py`, `test_neutral_theme.py` |
| Availability and persistence of the box | `test_config_editor.py` with real Tk widgets |
| Copy template from the command line | `test_cli_catalog.py` |
| Named problems | `test_neutral_theme.py` through `NativeProcessor.plan` and `export` |

## User documentation plan

`user-doc/themes.md`, "Select an independent theme", explains the box, its condition and duplicate IDs. `user-doc/command-line.md` names the new setting.
