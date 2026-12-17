# Verification of split Figure captions

## Current conclusion

The local implementation passed the focused checks, including Edit publication and Publish generation through Logseq 2.0.2 and an installed wheel. One image block retained its media after clearing the Presentation Caption. The PDF showed "Figure 2: Context image caption" after the table. The HTML retained the table as Figure 1 and omitted the image caption. The repository migration gate remains open.

## Integration status

The requirements and implementation map are pending separate integration. No sync, archive, release or deployment took place. The file inventory and SHA-256 values for openspec/specs and openspec/catalog.json matched evidence/protected-snapshot-before.sha256 after Apply. No new glossary entry or decision is proposed. The existing context owners and process names still apply.

## Checks on 2026-12-17

The basis was the dirty local checkout at 1bf0c86 with schema 29, plugin build 14c7b332ff9dd88e, Node 24.15.0 and CPython 3.13 on Linux.

- Plugin workspace npm run schema:export, npm run build, npm run check, npm run check:build and npm test passed. The 61 test files include split visibility, Join and contextual field eligibility. The compiled slide-context-ui-smoke.mjs and ribbon-ui-smoke.mjs tests passed with Chromium and a simulated host.
- npm run contracts:check passed including the frozen vectors and producer checks. npm run test:architecture passed for 163 Python and 78 JavaScript modules with 90 script tests including negative controls.
- In apps/lecturer-app, .venv/bin/python -m pytest -q on tests/native/test_{slide_context_formatting,linked_assets,contract_revisions,native_adapter,media_sizing,html_renderer,document_renderer}.py passed 116 tests. A follow-up run of test_linked_assets.py passed all six including the additional two-caption asset acquisition test. The tests exercise compiled Typst, HTML, table representations, images, diagrams, references and numbering.
- From the repository root, npm --prefix apps/lecturer-plugin/tests/e2e test -- slide-context-formatting.spec.mjs passed in the dedicated split-captions profile. LECTURER_CONTEXT_INSTALLED pointed to the isolated installation of the wheel built with uv build --offline --wheel. LECTURER_CONTEXT_PYTHON selected a dependency-only environment using the local dependency packages. The test read back native properties and checked the generated HTML and PDF text.
- npm test --workspace lecturer-demo-tools passed all seven files. Source inspection confirmed four merged pairs and one deliberate overlay exception. The complete 18-slide demo was not regenerated in this check. The installed export used the focused real-host fixture.
- ./scripts/book.sh build and the selected docs-check.py with --source-only and without it passed. The generated user-doc index includes the per-output instructions and the Join warning. Reviewed the existing Caption, linked controls, demo and reference guidance together. No new navigation or separate topic was needed. mdbook-mermaid reported its 0.5.0 build against mdBook 0.5.4. The rendered links and anchors passed.
- openspec validate split-figure-captions --strict passed. npm run migration:check failed. The remaining 52 imported files with mismatched hashes were outside this change. Their existing review records were preserved. The full repository test suite was not run.

## Earlier attempts

The first installed export mixed the editable checkout and wheel in the Typst resource path. The dependency-only environment isolated the wheel and the repeated export succeeded. The bundle consistency test detected a stale build after a source comment moved. Rebuilding and rerunning the plugin tests resolved it.
