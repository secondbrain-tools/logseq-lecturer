# Verification: fill-slide-footer-from-publication

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `authoring-ribbons`, `neutral-default-theme` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `apps/lecturer-app/MODULAR_TEMPLATES.md`
- `contracts/README.md`
- `openspec/specs/neutral-default-theme/spec.md`
- `openspec/specs/suite-foundation/architecture/implementation-map.md`
- `openspec/system-architecture/implementation-map.md`
- `user-doc/defaults.md`

- The existing scaling requirement now references the separate three-slot placement rule. Verified consistent ribbon placement with the task-oriented ribbon requirements.

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply ran on 2026-12-15 on branch `fix-demo-graph-findings`, on top of `d387de8` and in the same uncommitted checkout as `add-date-format-setting`.

- **Delivered:** tasks 1.1 to 6.1; "Full checks" names the failures that remain.
- **Adoption steps (task 5.1):** followed with Suite Default of `d387de8` and of its predecessor, which has the look before `refresh-suite-default-slides`. The trial corrected the page in three points: a copy without `date_format` showed the ISO date; the older copy lacks `--pad-bottom`, which put the footer at the top of the Slide; and the bundled Theme `default` stops generation with every copy that does not declare the token `accent-secondary`. With the corrected steps both copies show the three texts at the bottom of the Slide. The trial was a manual run with a temporary catalog in Chromium and is not an automated test.
- **Follow-up in `declare-theme-tokens`:** the third point no longer applies. Since the lecturer's decision of 2026-12-15 an undeclared token is a warning. The trial rendered the copies with the composition resolver and `PresentationRenderer`; At that time `NativeProcessor` refused every copy; `remove-capability-receipts` ended this.
- **Established (task 1.3):** Logseq 2.0.2 stores `{title} – {slide} / {slides}` unchanged and shows it again after a reload. The Lecturer defaults are the `semantics.defaults.effective` values of the authoring contract, which the plugin sets in `config/authoring-semantics.js`.
- **Defect found and fixed (task 1.2):** the browser runtime turns each step of a sequence into a Slide of its own. The first implementation counted the authored Slide once, so the steps shared a number and every later Slide was numbered too low. The first fixture had no sequence and did not show this; `presentation-templates.spec.mjs` did ("3 / 5" instead of "4 / 6"). `design.md`, "Resolution and placeholders", describes the count.
- **Protected paths:** unchanged, 56 of 56 entries match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Apply results

| Task | Check | Result |
| --- | --- | --- |
| 1.2 Count | `slide-footer.spec.mjs`: "Count the Slides as the running deck does"; "Count every step of a sequence" in Suite Default and in the footer of the Lecturer app | The sequence tests failed first (total 8 instead of 16), then pass. |
| 2.1 Contract | `npm run contracts:check` | Passed; schema version 21. |
| 2.2, 2.3 Rule and renderer | `test_slide_footer.py` | Failed first, then 18 pass. |
| 3.1 Suite Default | `slide-footer.spec.mjs`, `suite-default-look.spec.mjs`, `theme-tokens.spec.mjs` | Pass; lines that addressed the removed slide number element or the class `date` now address `.left` and `.right`. |
| 3.2 Catalog and receipt | `builtin_inventory.py`, `proof_templates.py`, `test_neutral_theme.py` | Pass; receipt `slide-footer-b30db9769321cef0.json`. |
| 4.1 Ribbon | `slide-footer.test.js`; `npm run test:ribbon` | Pass. |
| 4.2 Logseq | `ribbon-publication.spec.mjs` in Logseq 2.0.2 | Passed. |
| Demo graph | The publication "Lightning talk" uses the three fields; `test_demo_graph_source.py` | 11 pass. |

## Full checks

| Check | Result |
| --- | --- |
| `npm test` | Plugin 596, Demo tools 63 and app 1195 tests passed. One app test failed, `test_list_grouping.py::test_first_grouping_starts_closed_and_shows_the_buttons`; repeated runs of that file are reported in the last row. The script tests passed when run on their own. |
| Production browser suite | 58 of 77 passed. The 19 failures have the causes recorded in `declare-theme-tokens`, "Full checks". They include `behavior.spec.mjs`, the existing test of sequences, which needs a proof output that the repository does not hold. |
| `npm run check`, `contracts:check`, `test:architecture`, `migration:check`, book build, `docs-check.py` | Passed. |
| `npm run demo:check` | 7 of 7 passed in 7.2 minutes. The lightning talk shows its three footer texts in the generated deck. |
| Repeated `test_list_grouping.py` | Four runs, 13 of 13 passed in each. The failure did not recur; its cause was not established. This change touches no module of the app window. |
