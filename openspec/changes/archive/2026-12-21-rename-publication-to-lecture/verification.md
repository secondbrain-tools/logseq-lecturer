# Verification

## Current conclusion

The model, process names, glossary and consuming requirements now use Lecture, Lecture group and Lecture reference. The implementation map connects Edit lecture and Check lecture to their existing bindings. Schema revision 28 renames managed tags without changing their identities. Checked SchemaInstaller.plan, LogseqGateway.renameTag and the CLI location test. The publication and publication-group keys, publications commands and result.publications remain compatible. Older Publisher tag examples describe the original graph.

The maintainer authorized local integration and archival on 2026-12-21. The accepted scope is the reviewed local change. No release, external deployment or platform qualification is implied.

## Integration checks on 2026-12-21

Checked the merged requirements and scenario inventory against the change, then reviewed the affected references, symbols, catalog and handbook navigation. The repository checks passed with npm run check and npm run test:architecture, including 103 script tests. Both configured books built and both docs-check.py modes passed. Strict OpenSpec validation passed for 39 items before the moves. The closure receipt records the final targets.

The plugin and demo suites passed 636 and 73 tests respectively. On the host display, test_closing_remembers_the_window_geometry received 780 by 764 instead of the requested 1000 by 820. It passed unchanged in a separate 1440 by 1100 Xephyr display.
The full npm test command stopped at this one display-dependent failure after 1,355 passing app tests and 145 passing subtests. The remaining script suite ran separately under npm run test:architecture and passed. No test or product code was changed to obtain these results.

## Historical Apply record

The local implementation passed the upgrade checks on 2026-12-17. The plugin suite passed all 61 test files, including installer.test.js for no-checkpoint upgrades, collisions, custom titles and repeat review. In the isolated lecture-rename profile, Logseq 2.0.2 kept the same tag ID, UUID, page title and tag relation through LogseqGateway.renameTag. The real host check covers the adapter operation. The installer scenarios use the memory gateway.

The app run passed 1,088 tests with 210 skipped, 12 failures and 16 errors under restricted execution. All failures and errors passed on targeted reruns with local server and display access and the system pdftoppm. The affected desktop and CLI run passed 217 tests. The plugin build check, schema check, seven demo test files, contract checks, architecture checks, strict change validation, protected snapshot comparison and both source and rendered book checks passed.

No user graph was opened. Integration still needs the protected terminology updates in domain-model-changes.md, the schema revision 28 reference in contracts/README.md and reconciliation of current requirements. Existing demo screenshots may still show the old labels. No release or archive was performed.
