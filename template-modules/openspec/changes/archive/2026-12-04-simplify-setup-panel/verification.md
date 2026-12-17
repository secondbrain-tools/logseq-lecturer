# Verification: Simplify the Setup panel

## Current conclusion

Apply on 2026-12-02 implemented the `authoring-setup` delta in the Logseq extension, including Rename tag prefix and Options → Review and apply (added on 2026-12-02 at the user's request), and delivered the mapped user guide changes. The new Setup unit tests, installer tests, architecture controls and the compiled Setup browser smoke pass, and the plugin builds. Profiling showed that rendering the operation report blocked the plugin's main thread for 22–38 s during one installation in the browser fixture. That rendering is now coalesced, and the same installation's longest task is about 3.4 s.

Manual check (task 3.2): on 2026-12-04 the user reported in the conversation that they had tested the rebuilt plugin in their own Logseq, including the Setup flow, an update, the prefix rename and `#` link titles, and that all was OK. This is the user's report; the individual observations were not recorded by the agent.

Limitations: the Python UI smokes were updated but not run, because Python Playwright is not installed here and those smokes need archived bundles. Two existing Node smokes fail independently of this change (see Results).

Integration status: complete on 2026-12-04 after the user's authorization to sync and archive. See [Integration and closure](#integration-and-closure) and [integration.json](integration.json).

## Checked basis

- Working tree on top of Git revision `60b61ed` with this change's uncommitted edits (see Apply write-boundary review).
- Change artifacts as of 2026-12-02, including the database-deadline additions requested by the user on 2026-12-02.
- Node 24.15.0, the repository's Playwright with its bundled Chromium build 1208 (headless), Linux x64.
- Commands were run from the repository root or `apps/logseq-plugin` as listed.

## Results

| Behavior / boundary / mapped target | Command or review method | Actual result | Evidence |
| --- | --- | --- | --- |
| Setup status, fingerprint, summary, options indicator | `node --test tests/setup-status.test.js` | Passed, 13 tests | Includes the failed-check repair route and the secondary actions |
| Installer fingerprint, structured details, deadlines | `node --test tests/installer.test.js` | Passed, 49 tests | New: fingerprint only after verification, kept on failure, recorded by verify, 30 s read-back deadline → stopped status, expired preview → no writes and unchanged checkpoint |
| Report coalescing | `node --test tests/report.test.js` | Passed, 8 tests | — |
| Plugin unit suite | `npm test` in `apps/logseq-plugin` after `npm run build` | Passed, 527 tests (after the rename addition) | — |
| Pure-module dependency rule | `node scripts/architecture-js.mjs` | Passed, 73 modules scanned | With `setup-status.js` removed from the presentation set, the script fails with "Setup status negative control failed", so the control detects a violation |
| Compiled Setup flow | `node tests/setup-ui-smoke.mjs` | Passed, 14 checks (after the rename addition) | Zero queries on open, one primary action, collapsed sections, four tabs, concise review, cancel, invalidation, install, failed check and repair, Help/Diagnostics/contextual tab, slow query (8 s note), expired query in review and in install, conflict sentence, nothing-to-change → check. Rename: unchanged or invalid prefix rejected without queries, 24 renames reviewed with an example, Rename now, same tag UUID with the new title, current prefix updated, collision blocked. Options → Review and apply while Up to date. Longest task during install under the 10 s bound |
| Main-thread blocking before and after | Chromium long-task observer and CDP CPU profile on the committed bundle (`git show HEAD:apps/logseq-plugin/dist/index.js`) and on the rebuilt bundle | Before: 22.0 s (HEAD, `#install`) and 33.9–38.1 s (pre-fix build, `#confirm-install`). After: 3.4 s | The profile attributed about 25 s to the operation-report `render` callback in `main.js`. The remainder is fixture DB event work |
| Existing compiled smokes | `node tests/<name>.mjs` for ribbon-details, ribbon, inline-save, outline-performance, slide-context, outline-header and backgrounds-browser | Passed | ribbon, inline-save and slide-context were re-run after the rename addition and passed |
| `tests/ribbon-layout-ui-smoke.mjs` | Same | Failed: expected option text "Always", got "Always (default)" | The HEAD version of this smoke fails the same way against the committed HEAD bundle. Pre-existing, not caused by this change. It stops `npm run test:ribbon` before the later smokes, so they were run individually |
| `tests/design-authoring-ui-smoke.mjs` | Same | Failed at line 50 (table views: 0 instead of 9), after the install step passed | The HEAD version times out at its install click against the HEAD bundle (the 22 s blocking task exceeds its 20 s timeout), so its later steps could not be compared. The failing step concerns outline controls for Block.Table, which this change does not touch. Unresolved |
| `tests/nested-outline-diagnostic.mjs` | Not run | — | Diagnostic script, not a gate |
| Python UI smokes (`ui-smoke.py`, `authoring-ui-smoke.py` and 12 others) | Not run | — | `playwright` Python module unavailable. Edits were reviewed by reading: new controls, maintenance/uninstall nesting, command-based Selected node and footer Diagnostics. Archived-bundle pages keep `#install` |
| Manual check in the user's Logseq (task 3.2) | User's own test, reported on 2026-12-04 | Reported OK | User statement in the conversation; no recorded details |
| Real Logseq E2E | Not run | — | `tests/e2e` has no Setup UI test, and its host requires a download |
| Root checks | `npm run check` | Passed | — |
| Root tests | `npm test` | Passed (exit 0) | Plugin suite plus Publisher pytest: 540 passed, 7 cleanup warnings for temporary directories; the unittest group ran 25 tests OK |
| OpenSpec | `npx --no-install openspec validate --all --strict` | Passed, 14 items | — |
| Books | `./scripts/book.sh build`, `docs-check.py --source-only`, `docs-check.py` | Passed | Rendered user guide contains the new sections |

## Semantic and boundary review

- Setup status: `deriveSetupStatus` implements the five values from the model assessment. Two edge cases, a checkpoint without `phase` and an interrupted removal, are mapped as documented in the design. The failed-check flag is session state in `main.js`, not stored, so the model's statement that a failed verification leaves the stored status unchanged holds.
- Process vocabulary: requirements and installer messages keep Preview changes, Install / update and Verify stored schema as operation names. Report labels still use them, for example "----- Preview changes (read-only) -----". UI labels follow the mapping in the domain model.
- Boundaries: `setup-status.js` imports only `sha1.js` and is enforced by the architecture script. `installer.js` receives the fingerprint by injection and does not import `setup-status.js`. Opening Setup issues no query (smoke check). Review and install use the existing `SchemaInstaller.preview`/`install` and the setup gateway. Deadlines remain those of Install schema in `suite-foundation`.
- Glossary and model publication are pending integration. Inspection only; no tool check.

## Documentation review

- `user-doc/README.md` was reviewed as a whole unit. § Install and connect and § Updates were rewritten for the new labels. § Maintain the installation was created and takes over the explanations removed from Setup. § Preview and troubleshooting gained one sentence on Help, Diagnostics and Appearance. The backup warnings stay at the update and removal actions. No other user page references removed labels (`grep` for Selected node, Styles, Install / update, Preview changes).
- Labels were checked against `index.html` by inspection. The procedures were not executed in Logseq (task 3.2).
- Historical documents in `apps/logseq-plugin/docs/` keep their wording.

## Apply write-boundary review

- SHA-256 snapshots of `openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` taken before Apply and compared afterwards: identical.
- Outside-tree writes: plugin sources, tests, `dist/` (rebuilt bundle and `BUILD.json`), `scripts/architecture-js.mjs`, `user-doc/README.md` and this change directory.

## Integration and closure

Authorized by the user on 2026-12-04 ("sync and archive").

- Requirements: the `authoring-setup` delta was merged as the new capability `openspec/specs/authoring-setup/spec.md` (ADDED requirements become the Requirements section, text unchanged). The capability was registered in `openspec/catalog.json` with a dependency on `suite-foundation`.
- Companions: § Setup status and § Installed schema fingerprint were published in `openspec/specs/suite-foundation/domain-model.md` after Install schema, condensed from [domain-model-changes.md](domain-model-changes.md) without changing meaning. Two glossary rows were added to `openspec/system-architecture/glossary.md` § Authoring in alphabetical order.
- Reconciliation: the implementation map row "Install schema / Edit publication", the JavaScript architecture paragraph and the compiled smoke paragraph were updated per [design.md](design.md#publication-and-reconciliation-mapping). A search of `user-doc/` and `openspec/system-architecture/` found no obsolete labels (Styles tab, Tag catalogue tab, Diagnostics tab). Operation names in specs remain the process vocabulary.
- Checks after integration: `openspec validate --all --strict` passed (15 items); `./scripts/book.sh build` and both `docs-check.py` modes passed; the built arc42 `domain-model.html` contains the anchors `setup-status` and `installed-schema-fingerprint` linked from the glossary. `closure.py check` was run before the archive move; its output is kept outside the change.
