# Verification of contextual Block types

## Current conclusion

The PR targets main at `1a87d36` and includes plugin build `aca3980d2d789618`. The updated Browser instructions retain the site's icon option. The rebuilt bundle matched all 86 input hashes. All 698 plugin tests and the compiled outline menu check passed with the updated base. The Slide reference assessment covered three paths. The dependency review, `npm run check`, strict validation of 42 OpenSpec items and both freshly rendered books passed. The full desktop and native Logseq runs below were completed before the rebase. Acceptance, protected publication and release remain separate.

## Apply results before the rebase

The checks below used main revision `c58adc5` with the Authoring delta in this change, the active Lecture tag actions and Browser Pane overlays, Linux and Logseq DB 2.0.2. The final Apply fingerprint was `9b8272517b1d57f0`. The protected inventories below document that Apply revision.

## Behavior and checks

| Boundary | Method | Result |
| --- | --- | --- |
| Eligibility, assignment and refresh | `node --test apps/lecturer-plugin/tests/{structure-actions,outline-performance,refresh-scope}.test.js` | All 61 cases passed. Tests covered both Structures, Groups, Browser restrictions, partial installation, the current selector order, retired types, prefixes, missing read-back, cycles, nested moves and a substituted choice. |
| Read scope | The 700-sibling test in `structure-actions.test.js` and the compiled outline test | A single revision issued four parent pulls for 700 untyped siblings under a Group. Each tracked the path to its Lecture. A new revision saw the Group move into a Browser. A delayed fixture exercised a replacement row during a pending Browser assignment. These tests use simulated data. |
| Plugin and production bundle | `npm --prefix apps/lecturer-plugin test`, `npm --prefix apps/lecturer-plugin run build` and `npm --prefix apps/lecturer-plugin run check:build` | All 696 tests passed. The bundle matched all 86 input hashes. |
| Compiled UI | `npm run test:ribbon --workspace logseq-plugin-lecturer` | All eight browser checks passed. The type menu test covered the full first list, More types, Escape, arrows, focus, outside dismissal, an unchanged draft, a narrow viewport, theme overrides, pointer travel, row replacement and both disabled targets. The controlled clock also checked the 30-second state in the unit suite. |
| Native editing | `npm --prefix apps/lecturer-plugin/tests/e2e test -- structure-actions.spec.mjs` with a disposable profile | Passed with the final bundle. The host retained the edited title and stored the generic tag and Text type. The test read back a standalone Browser Pane, a Browser without an extra Block tag, a Group and a nested pane. Moving the Group to the Slide restored Block. The toolbar, contextual code entry, keyboard menu navigation and Settings worked. |
| Large native page | `npm --prefix apps/lecturer-plugin/tests/e2e test -- long-page.spec.mjs` | On the final bundle the 700-tagged-block fixture reached visible controls in 7,339 ms after load and 1,101 ms after reopening, within the respective 20,000 and 10,000 ms limits. All 70 rendered offscreen blocks had controls. This measures page readiness, not write latency. |
| Browser regression | `npm --prefix apps/lecturer-plugin/tests/e2e test -- structure-actions.spec.mjs browser-panes.spec.mjs` | Both passed on the first implementation build `536a6ae069d7e27f`. Native frame inspection showed one menu with the two Browser descriptions and the restricted menu with Browser Pane and Group. The final build uses named arrow glyphs and checks installed UUIDs. The separate Browser settings test ran on the first build. |
| Full suite | `PATH="/usr/bin:$PATH" UV_OFFLINE=1 npm test` | Passed with 696 plugin tests, 73 demo tests, 1,630 desktop tests, 147 desktop subtests and 120 script tests. The desktop suite reported five skips and nine warnings. |
| Project, dependency direction and language | `npm run check`, `npm run test:architecture` and `npx --no-install openspec validate --all --strict` | The resolved graph covered 83 plugin, 175 Python and six website modules. The existing negative controls rejected forbidden imports, re-exports and dynamic imports from the policy. All 120 script tests and 41 OpenSpec items passed. OpenSpec reports the pending predecessor requirement when assessing archive readiness. |

The first full suite and the first attempt at the final native runs were interrupted by SIGTERM. Electron did not relaunch with the occupied test profile. The successful repeats used the system PDF tools and a separate isolated Logseq profile. No personal graph was used.

## Semantic and publication review

The native assignment uses the installed type directly. The shared choice predicate keeps retired types out of the menu. The scope comparison includes the current Structure and ordered ancestor roles and identities. The SDK write and read-back are separate calls. An uncertain result removes the old offer and schedules discovery instead of silently undoing or repeating a write. No automatic content classification or new persistence format was added.

The [before](evidence/protected-before.sha256) and [after](evidence/protected-after.sha256) inventories differ only in the mapped descriptive runtime page. The [prepared map](companions/implementation-map.md) stays local. Integration must reconcile the preceding structural tag requirement before applying this modification. The current model and ADR assessments require no new protected records.

## Documentation review

`./scripts/book.sh build` and `python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py` with and without `--source-only` passed. Both configured books rendered. The Mermaid preprocessor reported its existing mdBook version warning. Inspection covered the tutorial and ribbon guide, their links to the Browser procedure, the existing layout instructions, the README and the runtime view. The tutorial now gives the one-click action, the ribbon guide explains available alternatives and the Browser procedure keeps setup and URL warnings next to the relevant steps. No extra navigation page was needed. The isolated host exercised the tagging steps. External URLs, service startup and deployment were outside the check.
