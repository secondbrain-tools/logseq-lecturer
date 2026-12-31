# Verification: Render Bermaid diagrams

## Current conclusion

Apply passed on Linux x86-64 with Python 3.13.18, Node 26.15.0 and an isolated upstream mmdr 0.3.1 on PATH. The working checkout uses the suite-foundation baseline pinned by evidence/protected-snapshot-before.sha256 plus this change's delta. The plugin build identifier was ba02d5be01eb9db2. The integration receipt identifies the planning inputs.

## Integration status

Publication is pending. A byte comparison of the 134 protected files matched the pre-Apply path and digest list. No requirements, contracts, model, glossary, decisions, catalog or architecture pages were published. The design maps the implementation binding for integration. Mermaid and Bermaid are input formats, not glossary terms or new processes. The existing runtime entry points and Edit lecture and Plan output meanings remain applicable. No translation or alphabetical regrouping is proposed.

## Automated and visual evidence

- From apps/lecturer-app, `.venv/bin/python -m pytest -q tests/native/test_mermaid.py` passed 11 tests. The native fixture used the exact Bermaid macro with width 445 and a native child. The real converter produced one reusable SVG for the two outputs. Chromium showed Start pointing to Finish and pdftotext found both labels in the compiled handout without a code listing. An edit changed the asset, and malformed source raised a located conversion error without replacing the prior HTML. The tests also exercised missing source, missing tool, target visibility, literal examples, direct code, plain lines, fences and the UUID renderer. The executable was extracted locally for verification, not added to the distribution.
- In the same environment, `pytest -q tests/native/test_{content,planner,diagrams,media_cache,svg_pdf,target_snapshot,diagnostic_text,backgrounds,generated,linked_assets,source_scope,resolver,snapshot,web_link_migration}.py` passed 187 tests and 23 subtests. `pytest -q tests/native/test_performance.py -k 'media or asset or export_budget or confirmed_pair_fences'` passed 16 tests.
- `npm --prefix apps/lecturer-plugin run build` and `run check:build` passed. `node --test apps/lecturer-plugin/tests/{design-authoring,formatting-context,outline-fields,backgrounds}.test.js` passed 51 tests. The content hints for code and renderers use the existing diagram controls.
- `python3 scripts/architecture.py` resolved 168 modules with 39 known legacy edges and no new violations. `node scripts/architecture-js.mjs` checked 81 JS and six website modules. `python3 -m unittest scripts.tests.test_architecture` passed 23 checks including negative controls. The publishing planner has no executable dependency. The media adapter owns process execution and validation.
- `sh scripts/book.sh build` built the two configured books. `python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py` passed both with `--source-only` and without it. The preprocessor reported a build against mdBook 0.5.0 rather than the running 0.5.4. The example is intentionally literal text, not a diagram for that preprocessor. Chromium showed the indented outline correctly and the reference table fit its column. The runtime view still describes the shared generation path. The Reference entry and links from media and troubleshooting keep source selection separate from sizing and preserve existing recovery anchors. No new ADR links are needed.
- `openspec validate render-bermaid-diagrams --strict` passed. These checks do not establish deployment, release qualification or user acceptance. The user's live graph, Logseq plugin preview, other mmdr versions and syntax beyond the tested flowchart were not exercised.

## Earlier verification attempts

The synthetic child rows initially lacked their native page relation, so capture omitted them. The corrected fixture then exposed an incorrect expectation of inline HTML rather than a referenced SVG. The test now inspects the actual asset and PDF. Reusing an explicit temporary test directory containing immutable generated files failed during pytest setup. The successful run used fresh storage.
