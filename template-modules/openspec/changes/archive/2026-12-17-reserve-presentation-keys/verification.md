# Verification of presentation keys

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `interactive-app-components` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `apps/lecturer-app/MODULAR_TEMPLATES.md`
- `contracts/README.md`
- `docs/migration/destination-changes.json`
- `openspec/catalog.json`
- `openspec/specs/suite-foundation/architecture/implementation-map.md`
- `user-doc/app-components.md`

- Published the version 1 keyboard mapping under the existing App Component contract anchor. The change does not depend on either deferred demo requirement.
- All five generated App Component browser cases passed with the local Chromium runner, including exact opt-in, Escape and navigation in the unopted-in App.

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Regenerated in-page App Components keep Presentation navigation available after button clicks. The selected App can opt individual IDs into keyboard handling. The browser checks demonstrate that both occurrences of an opted-in ID receive the keys, Escape releases focus, and another ID in the same App cannot swallow Left. Text input, radio choices and button activation with Enter remain usable.

## Integration status at Apply handoff
Apply delivered the local implementation and presenter guide. The protected file list and hashes match evidence/protected-snapshot-before.sha256. Requirement integration, publication of the App interface companion and reconciliation against the current baseline remain pending under the design mapping. There was no archive, deployment or release.

## Evidence from 2026-12-17

The basis was checkout 1bf0c86 with pre-existing local changes including the short tour and dice animation. The native tests used the Lecturer app's Python 3.13 environment. The browser tests used Playwright Chromium with generated Presentations served locally.

- In apps/lecturer-app, the six new checks selected with `-k keyboard` failed before the manifest change and passed afterwards. The full `.venv/bin/python -m pytest -q tests/native/test_app_components.py` run passed 17 tests with isolated temporary storage and local sockets. Two Preview cases had failed with socket permission errors in the sandbox.
- `node_modules/.bin/playwright test --config apps/lecturer-app/tests/e2e/production.config.mjs app-components.spec.mjs --reporter=list` passed five tests. The sandbox blocked fixture launch. With local process and server access the first run exposed the old Escape behavior. A fresh export with the completed runtime passed. The dice check also verifies that Space advances without adding a sample, that Left returns and that Right advances after Enter. This uses a test App and the built-in demonstration. No external editor or iframe was tested.
- `npm run check` passed with access to the uv cache. `npm run test:architecture` scanned 161 Python modules and 77 JavaScript modules and passed 72 tests including negative controls. The generated browser binding is exercised by Playwright. `npm run migration:check` initially reported the changed imported files and passed after refreshing the four reviewed implementation hashes in docs/migration/destination-changes.json. The historical import manifest is unchanged.
- `openspec validate reserve-presentation-keys --strict` passed after separating keyboard routing from mounting. `npx --no-install openspec validate --all --strict` passed all 54 items.
- The selected schema's `helpers/docs-check.py --source-only`, `./scripts/book.sh build` and `helpers/docs-check.py` passed with the cached toolchain available. The sandbox initially prevented toolchain access. The existing Mermaid preprocessor version warning remains. Reviewed the App Component page, its navigation, the tour procedure and the rendered keyboard section. Keeping one procedure beside the demo avoids repeating it in the tour. The catalog loader accepted the staged YAML example with only vscode enabled. Reviewed the contract anchor, model and glossary links, implementation map and accepted ADR. Existing names and scope remain accurate.
- The full `npm test` suite, release qualification and a live third-party App session were not run.
