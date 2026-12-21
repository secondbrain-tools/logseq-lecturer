# Verification

## Conclusion

The dependency comparison accepts the Preview edits without a new inventory. Main at `71a4df3` and this checkout have byte-identical `licenses/review.json` files. The only differences between the recorded fingerprints and the observed files are `native-session.js` and `native-runtime.js`. They rebind the browser session and signal Preview before Reveal starts. Neither edit adds a dependency, changes the license grant or alters native packaging. The original source-only checklist item is therefore resolved. The user subsequently approved reuse of the existing inventory decision. The restored approval record matches main at `71a4df3` byte for byte. The release guard `require_review()` accepted the matching digest, native evidence reference and empty pending list. No release was created.

Desktop startup also works with the local font directory identifier present. Dependency review remains in explicit checks and package preparation.

## Development startup evidence on 2026-12-21

- Before the fix, `python3 scripts/license_inputs.py` rejected the local fonts/.uuid file. With the file still present, `python3 scripts/license_inputs.py --base $(git rev-parse main)` checked 58 records against main at 03403c2. The corresponding source file list also excluded the identifier.
- `python3 -m unittest scripts.tests.test_license_review scripts.tests.test_license_materials` passed 22 tests. `npm run dev:app -- --help` returned usage. With a temporary LOGSEQ_LECTURER_CONFIG, `npm run dev:app` opened a Logseq Lecturer window before the seven-second test timeout. This smoke test did not exercise the Help menu or rebuild packages.

## Evidence on 2026-12-20

- Before implementation the new source edit and package tests failed. Afterwards the focused review and material tests passed. Negative cases cover new and missing paths, a changed vendored script, manifests, license texts, changed notice references, stale product bytes and invalid approval decisions.
- `python3 scripts/license_inputs.py --base 71a4df3e885c828fece692ffc1c57fa41bab5ee2` checked 58 records. The PR workflow uses this command. The inventory and native evidence review remain separate from product qualification.
- `UV_NO_SYNC=1 npm run check`, `npm run test:architecture` and `UV_NO_SYNC=1 npm run build` passed. The release review graph negative control rejects adapter imports. The package checks used `check_entries` on all 357 wheel entries and 365 source distribution files and `check_plugin_license` on the built ZIP. No AppImage was built or qualified locally.
- `./scripts/book.sh build` and the selected schema’s source-only and rendered documentation checks passed. The maintainer procedure distinguishes changes to dependencies and license references from rebuilding changed candidate bytes.

Source classification cannot detect third-party code pasted into an existing project file. The maintainer must report such changes. A new source path still requires classification. Publication of the requirement delta remains separate.
