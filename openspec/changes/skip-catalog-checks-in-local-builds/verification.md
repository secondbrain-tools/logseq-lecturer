# Verification

The local build succeeded with both 0.10.0 and 0.11.0 packages in the working checkout. The release checks remain separate. Integration and publication are pending.

- The new test failed on the original wrapper because it invoked the catalog checker twice. After the change, `python3 -m unittest scripts.tests.test_suite_verification` passed all three tests. `npm run test:architecture` passed the module checks and all 119 wrapper tests, including negative controls.
- `npm run build` completed after granting the build access to the uv cache. It rebuilt the wheel and source archive and produced a readable 0.11.0 plugin ZIP. SHA-256 comparison confirmed that the 0.10.0 archives and AppImage were unchanged.
- `npm run check` passed, including the 99-file catalog and documentation source checks. In an isolated directory containing only the new packages, the CI command `python3 scripts/builtin_inventory.py dist/*.whl dist/*.tar.gz` passed. The same checker rejected each earlier archive individually with a public catalog mismatch.
- `npx --no-install openspec validate --all --strict` passed 41 items. The [protected snapshot](evidence/protected-snapshot-before.sha256) matched all 70 files. Review of the workflow and release adapters confirmed that candidate verification and the single-wheel AppImage prerequisite remain in place. The developer guide is outside the configured books. No book sources changed for this work.

The hosted workflows, AppImage build and full release qualification were not run.
