# Tasks: add-tray-icon

Apply follows `design.md`. Write each test first and see it fail where the design names a behaviour change. Record results in `verification.md`. Snapshot the protected paths before the first edit.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`. Confirm that `add-dark-colour-scheme` is committed (`1911a20`).

## 2. Tray state and symbols

- [x] 2.1 Add `app/ui/tray_state.py` and `test_tray_state.py`. Add the module to the architecture check's toolkit-free rule with its negative control.
- [x] 2.2 Add `app/ui/tray_icon.py` with the symbols from `design/tray-symbols-draft.svg` and the `tk systray` adapter, and `test_tray_icon.py`. Add the autouse fixture that replaces `TrayIcon` in other tests.

- [x] 2.3 Added in Apply (finding T1, user decision of 2026-12-11, ADR-suite-015): add `app/ui/status_notifier.py` with `jeepney` and `test_status_notifier.py` against a private `dbus-daemon`; use it in `TrayIcon` before `tk systray`. Add the module to the toolkit-free rule with its negative control, and the dependency to `pyproject.toml`, `uv.lock` and `requirements.txt`.

## 3. Settings

- [x] 3.1 Add the three settings, their validation, the "System tray" group with its no-tray hint, and the problem option on the Auto-generate page.

## 4. Main window

- [x] 4.1 Feed the tray from connection, auto-generate, Generate and Problems; add show and hide from the tray and the menu.
- [x] 4.2 Add minimize to the tray, the lost-tray check, the problem response and the closing clean-up. Prove `test_tray_window.py` and the thread rule.

## 5. Documentation and evidence

- [x] 5.1 Update `user-doc/README.md` (design, "User documentation plan") and review the whole unit.
- [x] 5.2 Review the tray on the development desktop (KDE Plasma, X11): icon, symbols at tray size, right-click menu, minimize and restore. Record the findings in `evidence/`.
- [x] 5.3 Run the repository checks (`npm test`, `npm run test:architecture`, `npm run check`, `npm run docs:check`, `openspec validate --strict`), compare the protected snapshot, and record the conclusion in `verification.md` and `integration.json`.

## Integration handoff - not executed by Apply

Separate authorization is required for these steps:

- Merge this change's `suite-distribution` delta (three added requirements) after the deltas of `refresh-desktop-appearance`, `resolve-main-window-critique` and `add-dark-colour-scheme`.
- Add the implementation-map sentence mapped in design, "Publication and reconciliation mapping".
- Publish ADR-suite-015 as mapped in `architectural-decisions.md`, "Records and publication mapping".

No model, glossary or contract companion is pending. Release qualification and deployment remain separate.
