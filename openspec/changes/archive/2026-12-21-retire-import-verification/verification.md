# Verification

## Current conclusion

The suite now checks current deployment boundaries, producer bytes, frozen inputs and stale dependency exceptions. ADR-suite-022 replaces only the import accounting obligation of ADR-suite-001. The archived provenance remains historical. The implementation map identifies the current verification scripts and pinned input inventory.

The maintainer authorized local integration and archival on 2026-12-21. The accepted scope is the reviewed local change. No release, external deployment or platform qualification is implied.

## Integration checks on 2026-12-21

Checked the merged requirements and scenario inventory against the change, then reviewed the affected references, symbols, catalog and handbook navigation. The repository checks passed with npm run check and npm run test:architecture, including 103 script tests. Both configured books built and both docs-check.py modes passed. Strict OpenSpec validation passed for 39 items before the moves. The closure receipt records the final targets.

The plugin and demo suites passed 636 and 73 tests respectively. On the host display, test_closing_remembers_the_window_geometry received 780 by 764 instead of the requested 1000 by 820. It passed unchanged in a separate 1440 by 1100 Xephyr display.
The full npm test command stopped at this one display-dependent failure after 1,355 passing app tests and 145 passing subtests. The remaining script suite ran separately under npm run test:architecture and passed. No test or product code was changed to obtain these results.

## Historical Apply record

### Apply conclusion

On 2026-12-17 the local suite and clean-copy checks passed without the repository import inventory. All test cases passed across the runs below. The full npm test command stopped at a local Poppler incompatibility. The affected test and remaining stage passed separately. Remote CI and installed native release qualification have not run for these changes. Protected integration remains pending.

## Checked basis

The checkout started clean at 0f7f14c. This change overlays suite-foundation. The predecessor checkout at 4b933c3 supplied the reviewed Python exceptions, current proof tools, template guide and selected verification inputs. No sibling checkout is required to run them. The concurrent README and DEVELOPMENT.md reorganization was preserved.

## Results

- `npm run check` and `npm run check:clean` passed. The latter installed dependencies and rebuilt the plugin in a temporary source copy. Both checked the packaged freeze, 24 shared vectors, published approvals and actual module graphs. The Python graph has 163 modules and matches all 39 reviewed exceptions.
- `npm test` passed 636 plugin and 72 demo tests. The app passed 1,351 tests and 145 subtests before reporting one failure. The bundled pdftoppm required GLIBC_2.38. With /usr/bin first for Poppler, `.venv/bin/python -m pytest -q tests/native/test_typesetting.py::test_a_formula_in_the_pdf_has_the_size_of_its_text` passed from the app directory. Pytest also warned about temporary directory cleanup.
- `python3 -m unittest discover -s scripts/tests` passed 90 tests, including malformed approval and dependency controls, proof output isolation and native harness paths.
- From the app directory, `.venv/bin/python scripts/verification/check_integration_matrix.py` passed 740 cases across 462 renderer and 278 producer executions. The probes now select target-specific activation controls, use a fixture preset and check Contents exclusion directly. `python3 scripts/verification/verify_fixtures.py` verified 109 native captures. No live graph was used.
- `npx --no-install openspec validate --all --strict` passed all 37 items. The selected schema's docs-check.py passed with --source-only and after rendering. `./scripts/book.sh build` built both configured books with a Mermaid tool version warning. Local rendered links and anchors passed. The developer, contract and harness paths were reviewed separately. External URLs were outside the check.
- `sha256sum --quiet -c openspec/changes/retire-import-verification/protected.sha256` matched the pre-Apply snapshot. The protected requirements, model, decisions and catalog await the handoff in design.md and integration.json.
