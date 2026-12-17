# Tasks: Always include the built-in catalog

## 1. Catalog composition

- [x] 1.1 Replace `templates.include-builtins` by `templates.only-custom-directories`, drop the earlier key on loading, and compose the built-in catalog by default; test composition, the earlier key and duplicate IDs.
- [x] 1.2 Let `templates copy --add-root` turn the new setting off.

## 2. Settings dialog

- [x] 2.1 Show "Use only custom directories" with its condition; test availability, persistence, an unreadable folder and an empty list.

## 3. Problem reports

- [x] 3.1 Keep the code of composition errors and describe a missing artifact, a missing dependency and an unsuitable Theme; test through `plan` and `export`.

## 4. Documentation and checks

- [x] 4.1 Update `user-doc/themes.md`, `user-doc/command-line.md` and the settings references of the Lecturer app.
- [x] 4.2 Run the checks of `verification.md` and compare the protected snapshot.

## Integration handoff

Separately authorized, after Apply: reconcile both requirement deltas with `openspec/specs/suite-distribution/spec.md` and `openspec/specs/command-line-automation/spec.md`. No model, glossary, ADR or companion is pending.
