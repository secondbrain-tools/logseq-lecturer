# Verification: Always include the built-in catalog

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `command-line-automation`, `suite-distribution` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `apps/lecturer-app/MODULAR_TEMPLATES.md`
- `openspec/specs/command-line-automation/spec.md`
- `openspec/specs/suite-foundation/architecture/implementation-map.md`
- `user-doc/command-line.md`
- `user-doc/themes.md`

- Reconciled the shared settings rule with the current inverse key and kept the earlier key solely in the migration scenario and its compatibility rule.

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply is complete. The requirement deltas await separate authorization.

## Checks, 2026-12-15

| Subject | Evidence |
| --- | --- |
| Composition, earlier key, duplicate IDs | `test_legacy_template_startup.py`, `test_neutral_theme.py` |
| Availability, persistence, unreadable folder, empty list | `test_config_editor.py` with real Tk widgets |
| Copy template from the command line | `test_cli_catalog.py` |
| Named problems through `plan` and `export` | `test_neutral_theme.py` |

Apart from the one failure named below, the complete native tests of the Lecturer app, the plugin and Demo tool tests, the script tests, `migration:check`, `contracts:check`, `test:architecture`, `check`, the documentation checks and `openspec validate --all --strict` pass. In the last complete run of the native tests, `test_minimizing_hides_the_window_in_the_tray` failed once on the position of the window on the desktop. It passed in the complete run before and in five repetitions of its file afterwards. The protected files are unchanged (`evidence/protected-snapshot-before.sha256`).

The browser suite passes 82 of 98 tests; the 16 failures are the same tests as before this change. The Demo check in Logseq passes all eight tests.

Not run: the installed-package acceptance, whose setup only loses the earlier setting.
