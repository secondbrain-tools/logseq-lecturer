# Tasks: remember-list-grouping

Apply follows `design.md`. Write each test first and see it fail where the design names a behaviour change. Record results in `verification.md`. Snapshot the protected paths before the first edit.

## 1. Foundation

- [x] 1.1 Snapshot `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` into `evidence/protected-snapshot-before.sha256`.

## 2. State and list

- [x] 2.1 Add the two saved fields with their tests.
- [x] 2.2 Make groups start closed, remember opened groups, and add open all and close all to `CheckList`, with tests.

## 3. Main window

- [x] 3.1 Add the icon buttons, marks and tooltips; restore and record the view and the groups; prove every scenario on the real main window. Added in Apply: the search field requests less width, so Refresh stays visible.

## 4. Documentation and checks

- [x] 4.1 Update `user-doc/README.md` (design, "User documentation plan").
- [x] 4.2 Run the repository checks (`npm test`, `npm run test:architecture`, `npm run check`, `npm run docs:check`, `openspec validate --strict`), compare the protected snapshot, and record the conclusion in `verification.md` and `integration.json`.

## Integration handoff

Separately authorized, after Apply:
- Merge the modified requirement into `openspec/specs/presentation-selection/spec.md`, together with the modification of the same requirement in `add-command-line-automation` if that change is synced first.

No model, glossary, ADR or contract companion is pending.
