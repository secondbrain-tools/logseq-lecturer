# Verification of Lecture tag actions

## Current conclusion

On 2026-12-31 the isolated Logseq checks confirmed the three new assignments, immediate feedback during assignment and the Settings route in the local plugin. The working tree is based on 9c82470 with the authoring-setup and authoring-ribbons deltas in this change. The final tested plugin fingerprint is 24c03f626ca8dd5f. The checks do not publish the change, establish acceptance or qualify a release.

The full suite is not green. The unchanged desktop test at `apps/lecturer-app/tests/native/test_problem_list.py:84` calls `app.generate()` without the required `on_main` argument. Both the test and the signature in `app/gui.py` match HEAD. No desktop code or tests were changed.

## Pending assignment checks on 2026-12-31

The two host tests below passed again. The Slide check sampled the disabled button, busy accessible label, visible ring and hidden tag symbol in the same click task, then verified the stored tag and absence of the action. All 19 outline performance tests passed. A controlled clock and deferred assignment covered simultaneous copies, row replacement just before 30 seconds, the transition to three dots, graph and sibling isolation, verification before Start values, failure and retry. The native run used a small test graph. The delay test simulated a slow write and did not measure throughput on a large presentation.

The build, input hashes, all 64 plugin test files, project checks, JavaScript dependency checks and strict validation of all 32 OpenSpec items passed. Both documentation checks passed and the rendered tutorial includes the pending state. The protected inventory still matches the recorded after snapshot. The full desktop suite and separate browser smoke suite were not repeated for this feedback change.

## Pull request preparation on 2026-12-31

The PR starts from 27efb20 on main, which has the same Git tree as 9c82470. The Slide reference review covered four registered paths and the dependency comparison checked 58 records. The website installation page allows for an older plugin that opens Setup directly. The plugin README describes the new menu. All four website tests passed with `npm run website:check`, including browser checks for Settings before Setup on the website, in the installation chapter and in the update procedure. These checks cover the instructions, not installation through the Marketplace.

## Initial results on 2026-12-31 for df5f0b38237f7ea7

| Boundary | Method | Result |
| --- | --- | --- |
| Eligibility and write guards | `node apps/lecturer-plugin/tests/structure-actions.test.js` | All four tests passed. They cover direct containment, ambiguous parents, empty and unknown choices, inherited tags, stale graph, page and parent identities, a moved Chapter, read-back failure and preservation of other tags and text. |
| Host integration | `LOGSEQ_E2E_PROFILE=structure-actions npm --prefix apps/lecturer-plugin/tests/e2e test -- structure-actions.spec.mjs toolbar-logo.spec.mjs` | Both tests passed on Linux with isolated Logseq DB 2.0.2. The real plugin assigned page and block tags, opened the automatic Lecture ribbon, retained an edited title, removed and restored the action on moves, followed Flat slides, preserved Slide content and opened Setup from Settings. The test exercised pointer and keyboard activation and verified the stored identities through the SDK. |
| Appearance | Native trace review and assertions in structure-actions.spec.mjs | The first menu inherited the large toolbar icon font. The fix uses the body font for the menu. A regression assertion and inspection confirmed the corrected size. The native test checks the transparent, borderless action and inherited secondary and accent colors with injected theme tokens. It does not cover every third-party theme. |
| Production wiring | `npm --prefix apps/lecturer-plugin run build`, `npm run check` and `npm --prefix apps/lecturer-plugin test` | The bundle and 85 input hashes matched. Schema, contracted projections and source checks passed. All 64 plugin test files passed. |
| Editor refresh and regressions | `node apps/lecturer-plugin/tests/outline-performance.test.js` and `npm run test:ribbon --workspace logseq-plugin-lecturer` | All 18 refresh tests and eight compiled browser checks passed. The added remount case queues an eligible replacement without rereading blocks and skips a plain sibling. The compiled checks use a simulated SDK. |
| Change and baseline format | `npx --no-install openspec validate --all --strict` | All 32 items passed. Length advisories are informational. |
| Full suite | `npm test` | Plugin and demo tests passed. Desktop pytest reported 1,523 passed and three failed. The remaining script checks were run independently through test:architecture. |
| Desktop follow-up | Isolated pytest runs of the three failing cases | The problem list failure reproduced. The tray minimization test passed on rerun. The formula size check failed with the environment's pdftoppm requiring GLIBC_2.38 and passed with /usr/bin first on PATH. The entire suite was not rerun with the alternate PATH. |
| Dependency direction | `npm run test:architecture` | The graph checks passed for 82 plugin, 167 Python and six website modules. The controls reject direct, re-exported and dynamic imports from structure-actions.js to outward adapters. All 109 script tests passed. |
| Documentation | `./scripts/book.sh build` and the selected schema's `helpers/docs-check.py` with and without `--source-only` | Both configured books built. Local links and anchors passed. The Mermaid preprocessor reported its existing mdBook version warning. Inspection of the rendered first Lecture procedure confirmed the page and inline actions. The host test exercised the new steps. The other mapped routes were reviewed against the panel navigation. External URLs were outside these checks. |

## Semantic and publication review

The native fixture uses the existing schema identities and only the fields needed for editing. A separate local run also exercised minimal mode with automatic initialization disabled. The host can report a startup style read before a graph becomes available. The checks waited for the isolated graph and verified the native results after initialization. The structure action is an explicit addition to Edit lecture and preserves the existing field editor and Publishing contracts. A native write and the following reads are separate calls. A verification failure reports the problem and refreshes the UI without automatically removing a possibly saved tag.

The before and after inventories include the entire architecture book in addition to protected content. The only difference is the mapped descriptive Editing in Logseq section in runtime.md. Protected specifications, maintained models, ADRs and catalog are unchanged. The prepared implementation-map section and both requirement deltas remain change-local for separate integration. See [the handoff](tasks.md#integration-handoff).
