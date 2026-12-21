# Verification: Title Slide visibility

## Current conclusion

The two deltas agree on an unset Title Slide, explicit Always and configured precedence. Verified the mapped title_slide_fallback, TargetSnapshotBuilder.prepare and ribbon-model.js bindings. The isolated Logseq read-back and real PDF export checks below cover both sides of the boundary. The model and stored choices are unchanged.

The maintainer authorized local integration and archival on 2026-12-21. The accepted scope is the reviewed local change. No release, external deployment or platform qualification is implied.

## Integration checks on 2026-12-21

Checked the merged requirements and scenario inventory against the change, then reviewed the affected references, symbols, catalog and handbook navigation. The repository checks passed with npm run check and npm run test:architecture, including 103 script tests. Both configured books built and both docs-check.py modes passed. Strict OpenSpec validation passed for 39 items before the moves. The closure receipt records the final targets.

The plugin and demo suites passed 636 and 73 tests respectively. On the host display, test_closing_remembers_the_window_geometry received 780 by 764 instead of the requested 1000 by 820. It passed unchanged in a separate 1440 by 1100 Xephyr display.
The full npm test command stopped at this one display-dependent failure after 1,355 passing app tests and 145 passing subtests. The remaining script suite ran separately under npm run test:architecture and passed. No test or product code was changed to obtain these results.

## Historical Apply record

### Apply conclusion

Apply is complete. An unset Title Slide defaults to Presentation only. Explicit and configured choices still take precedence. Integration, companion publication, acceptance and archive remain pending and require separate authorization.

## Evidence, 2026-12-19

This Apply resumed at `1f0b823`. The current checkout uses `apps/lecturer-app` and `apps/lecturer-plugin`. The existing Publishing policy passed the new tests without a runtime change. The inspector treated the displayed fallback as a local selection. The fix keeps unset header drafts empty, derives the display from the shared ribbon model and refreshes the fallback after a verified reset.

### Plan output and Publish generation

From `apps/lecturer-app`, `.venv/bin/python -m pytest -q tests/native/{test_resolver,test_planner,test_title_visibility}.py` passed 27 tests and 14 subtests with a fresh temporary directory. The cases cover explicit choices, Lecturer and Template defaults, Standard and missing Slide Type, excluded descendants and internal and external references. A temporary copy of the public catalog with a Template Visibility default of `show` admitted the Title Slide and its child to both plans.

The native fixture used a simulated gateway transport with the real repository, configuration, target preparation, renderers, compiler and generation storage. The second Slide was set to Title. The document captured zero branch images by default and one after Always. In both runs Reveal contained Talk Cover and Deck Introduction. Text extracted with `pdftotext` contained Research Notes and Methods in both runs and the authored cover and subtitle only after Always. The external reference failed with `REFERENCE_HIDDEN` for the default document and was eligible after Always. These exports used isolated fixture data, separate from the desktop procedure.

### Edit publication

- `npm run build --workspace apps/lecturer-plugin` produced build `7e4c83944ee6b50e`.
- `LOGSEQ_E2E_PROFILE=title-default npm --prefix apps/lecturer-plugin/tests/e2e test -- ribbon.spec.mjs` passed in the isolated Logseq 2.0.2 DB desktop profile on the final build. Native queries confirmed absent Visibility at the Title fallback, stored Hidden, Presentation only and Always, the unchanged Always identity across Standard and Title, and an absent field after selecting Always again.
- `npm run test:ribbon --workspace apps/lecturer-plugin` passed all eight compiled UI scripts in Chromium with the simulated SDK. The inspector test checked no writes on opening and staging, the accessible default indication, explicit Save, type changes, refresh and Reset. Native desktop coverage used the outline.

### Contracts, documentation and preservation

- `npm run contracts:check` passed the producer projection, frozen package and 24 shared vectors. `npm run test:architecture` checked 164 Python modules, 78 plugin modules and six website modules. All 103 script tests passed, including negative controls. `npm run check` passed, including the build and documentation source checks. `npx --no-install openspec validate --all --strict` passed all 36 items.
- `npm test` passed 636 plugin and 72 demo tests. The app suite passed 1,354 tests and 145 subtests. Its one failure was the formula size test because the runtime override of `pdftoppm` required unavailable GLIBC 2.38. From the app directory, `PATH="/usr/bin:$PATH" .venv/bin/python -m pytest -q tests/native/test_typesetting.py::test_a_formula_in_the_pdf_has_the_size_of_its_text tests/native/test_title_visibility.py` passed all four cases with system Poppler. This rerun included the final Template case added after suite collection. The full command was not repeated. The script tests ran separately under the architecture check.
- The guide landing page now delegates to the ribbon chapter. The design follows that move. Review covered the landing page, navigation, both chapters, the first export and troubleshooting links. The ribbon chapter keeps the action and reset together. The defaults chapter explains precedence and retains the document-only warning. The existing headings and navigation remain appropriate.
- `./scripts/book.sh build` built both configured books. `python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py` verified local rendered links and anchors. Inspection confirmed the procedure and precedence text in the generated HTML. The Mermaid preprocessor reported its mdBook 0.5.0 build against 0.5.4. Neither edited section uses a diagram. Cache, browser launch and toolchain access required running outside the initial sandbox.
- The 124-file snapshot in `evidence/protected-before.sha256` covers the specification tree, system architecture including models and decision indexes, catalog, shared contracts, app contracts and plugin docs, excluding Python bytecode caches. File names and hashes matched after Apply. The pre-existing plugin ribbon documentation edit and the separate illustrated-guide archive work were preserved. The implementation-map companion and pending receipt remain change-local.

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
