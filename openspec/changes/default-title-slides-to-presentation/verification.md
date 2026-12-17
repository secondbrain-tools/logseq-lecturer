# Verification: Title Slide visibility

## Current conclusion

Apply is incomplete. The implementation and initial focused tests are present, but the production export, isolated Logseq procedure, complete contract check and rendered documentation checks have not passed. No task is marked complete. Integration and publication remain pending and require separate authorization.

## Evidence, 2026-12-01

Basis: checkout at `17fd040`, with an existing unrelated modification to `openspec/changes/publish-stable-build-artifacts/verification.md`. The protected snapshot taken before edits covered `openspec/specs`, `openspec/catalog.json`, the architecture domain model and glossary, and `contracts`; its recorded files were unchanged on comparison. This comparison does not establish a complete snapshot of every maintained model or ADR outside those paths.

- `PYTHONPATH=apps/publisher python3 -m unittest apps.publisher.tests.native.test_planner apps.publisher.tests.native.test_resolver`: 23 tests passed, including Title Slide fallback, local and template overrides, subtree exclusion and an internal hidden reference.
- `npm run test:architecture`: passed, including 19 negative-control tests; scanned 115 Python and 70 JavaScript modules.
- `cd apps/logseq-plugin && node --test tests/ribbon-organization.test.js`: passed, including the Title Slide selector fallback.
- `npm run contracts:check`: initial run could not write the default uv cache. Retrying with `UV_CACHE_DIR=/tmp/title-uv-cache` passed producer-source and frozen runtime checks but failed on `Unapproved producer projection revision: authoring-contract.json`. No contract projection was changed by this Apply.
- `python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py --source-only`: passed structural source checks.
- `./scripts/book.sh build` and the rendered `docs-check.py` failed because the mdBook toolchain download could not resolve its host. No rendered output was verified.
- Not run: production native export and Typst PDF checks, external-reference regression, isolated Logseq save/read-back/reset procedure, compiled ribbon smoke, full suite checks, and whole-unit/rendered documentation review. The inspector's type-change handling also needs an integration test.
- `git diff --check`: passed.

The companion implementation map is provisional. The required receipt and full protected-path audit still need preparation before Apply can finish.
