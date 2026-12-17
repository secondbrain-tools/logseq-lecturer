# Verification: typeset-content-with-the-text

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `content-typesetting` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `docs/migration/destination-changes.json`
- `openspec/catalog.json`

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply finished on 2026-12-13 in the worktree `logseq-publisher-suite-findings-2`, branch `fix-demo-graph-findings-2`, on top of `83ecac6`.

- **Delivered:** tasks 1.1 to 5.3; on 2026-12-14 section 6 added A15 (code colours), see below. Each scenario of `content-typesetting` is proved by an automated test: the PDF scenarios with the real Typst compiler, the Slide scenarios in Chromium on a deck rendered by the real planner, renderer and Suite Default template.
- **Changed in Apply:**
  - A Contents or Bibliography block always has a resolved Font scale, so its list is always wrapped (finding 1).
  - The golden Typst source of `test_document_columns.py` is updated for the sticky Card title (finding 2).
  - A new Suite Default receipt is sealed (finding 3).
- **Limits:**
  - The Bibliography shares the branch of the Contents list; only the Contents list is tested.
  - `production-specs/media.spec.mjs` failed at its image check because its fixture lacked **Size** Fixed (finding 4); with the fixture corrected in task 6.1 it runs to its end and proves the code colours.
  - The code colours are proved on the fixture deck in Chromium, not on the Demo graph's Presentation.
- **Protected paths:** unchanged, 56 of 56 entries match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Apply results

| Task | Check | Result |
| --- | --- | --- |
| 1.1 Snapshot | `sha256sum` of `openspec/specs/**`, `openspec/system-architecture/**`, `openspec/catalog.json` before the first edit | 56 entries. |
| 1.2 Tests first | `tests/native/test_typesetting.py` and `typesetting.spec.mjs` against the unchanged sources | 7 of 7 app tests fail: white page fill in the formula picture, no `em`, the word after a 7-line group at another distance, a Group title on another page than its child (title 17), no wrapper with the text size. Both browser tests fail: formula height 0.21 of the text size; list size ratio 1 instead of 0.5. |
| 2.1 Formula picture | `test_a_formula_is_mathjax_svg_with_its_em_extent`, `test_a_formula_with_a_descent_is_whole` | Pass. `\mu = 3.5\,n`: 0.882 em high, 0.216 em below the baseline; `x_{i}^{2}`: 0.292 em below the baseline. |
| 2.2 Placement | `test_the_presentation_sizes_a_formula_in_em`; `test_a_formula_in_the_pdf_has_the_size_of_its_text`; `typesetting.spec.mjs`, "an inline formula …" | Pass. In the PDF the printed formula is 7 to 11 pt high at 10 pt text and stays inside the line. On the Slide the formula is 0.7 to 1.1 times its text size, straddles the baseline, has no background, and doubles with Font scale 2. |
| 3.1 Numbered code | `test_numbered_code_keeps_the_line_distance_of_plain_code` | Pass: lines 1–2, 2–3, 4–5 and 5–6 have the distance of code without numbers within 0.5 pt. |
| 3.2 Own text with first child | `test_the_text_of_a_block_stays_with_its_first_child` | Pass: 30 Group titles at every position of a page, each on the page of its child. |
| 4.1 Generated lists | `test_a_generated_list_takes_the_text_size_of_its_block`; `typesetting.spec.mjs`, "a placed Contents block …" | Pass: the entries of the list with Font scale 0.5 are half the size of the other list's. |
| 5.1 Receipt | `scripts/migration/proof_templates.py --template suite-default`; `scripts/migration/vendor_qualifications.py --name typesetting`; `tests/native/test_neutral_theme.py` | Sealed as `app/qualifications/typesetting-dc4c548a076e57bc.json`; the neutral-theme tests pass. |
| 5.2 Records | `todo.md` A6, A8, A9, A14 | Written. |
| 5.3 Linter | `ruff check` per changed file, before and after | `math.py` 6 → 8, `block_renderer.py` 61 → 63, `typst_renderer.py` 90 → 91, `native_processor.py` 112 → 112: one-line statements, the style of these modules. `proof_typesetting.py` 13, of the kinds of `proof_content_fit.py` (E402, E702); the test module none. |
| 5.3 Test suites | `npm test` | Exit 0: plugin 585 of 585, demo tools 63 of 63, app 1116 passed. |
| 5.3 Browser | `typesetting.spec.mjs`, `content-fit.spec.mjs` | 9 of 9 pass. |
| 5.3 Demo graph | `npm run demo:generate` | Exit 0; the three Publications pass `check --strict` and `generate`; `output/demo/report.json` holds 785 information entries and no warning or error. |
| 5.3 Repository checks | `npm run check`; `npm run migration:check`; `npm run test:architecture` | All exit 0. Migration: "3872 files verified, 375 reviewed changes"; the six changed imported files are declared in `docs/migration/destination-changes.json`. |
| 5.3 Documentation | `./scripts/book.sh build`; `docs-check.py` | The books build; links and anchors of the built HTML verified. |
| 5.3 OpenSpec | `npx openspec validate --all --strict` | 37 passed, 0 failed. |
| 6.1 Tests first (A15) | `scripts/migration/proof_media.py` with **Size** Fixed for the framed pictures; `production-specs/media.spec.mjs` | The image check passes; the spec then fails at the code colours: 0 instead of 6 coloured code elements. |
| 6.2 Code colours | `production-specs/media.spec.mjs` | Pass: 6 coloured code elements with number tokens in the Python block, the steps `1-2`, `3-4`, `5-6` twice each, 6 distinct code identifiers, no page error, no request outside the deck. |
| 6.3 Runtime tests | `tests/native/test_staged_runtime.py`, `tests/native/test_behavior.py` | 9 of 9 pass; the staged runtime and its hashes are unchanged. |
| 6.3 Test suites | `npm test` | Exit 0: plugin 601 of 601, demo tools 63 of 63, app 1134 passed. |
| 6.3 Demo graph and checks | `npm run demo:generate`; `npm run check`, `contracts:check`, `migration:check`, `test:architecture`; documentation checks; `openspec validate --all --strict`; protected snapshot | `demo:generate` exit 0 after 1,320 seconds, 785 information entries, no warning or error. All checks exit 0; OpenSpec 40 of 40; 56 of 56 protected entries identical. |
| 5.3 Protected snapshot | `sha256sum -c evidence/protected-snapshot-before.sha256` | 56 of 56 identical. |

## Findings during Apply

1. **Every generated list has a text size.** A Contents block without a value of its own resolves Font scale to 1, as every block does. The wrapper is therefore always present; no style or script selects the list as a direct child of its cell.
2. **A golden Typst source pins the renderer's output.** `test_a_pdf_without_a_wide_element_keeps_its_source` compares against `tests/fixtures/document_columns/two-columns-without-span.typ`. The only difference is the sticky block around the Card title; the fixture is regenerated and its comment says so.
3. **The Suite Default receipt hashes the renderers.** `test_neutral_theme.py` failed with `unsupported` until a new receipt was sealed.
4. **`media.spec.mjs` failed without this change.** After `scripts/migration/proof_media.py`, the spec failed with `object-fit` `contain` instead of `cover`, also with `app/media`, `native_processor.py` and `app/renderer` of `83ecac6`. Cause, found on 2026-12-14: the fixture sets width, height and cropping without **Size** Fixed (`presentation_media_size`, `presentation_media_width`, `presentation_media_height`), which media sizing requires; the app correctly applies Fit. Task 6.1 corrects the fixture. It is not part of `npm test`.
5. **The highlight steps were not split either (A15).** The Reveal deck adds the highlight plugin only when `RevealHighlight` exists at its creation, which it never does with the late loader. The plugin's `init` now runs after loading and splits the steps; `deck.sync()` makes Reveal count the new fragments.

## History

- 2026-12-14: A15 added as section 6, after the lecturer asked to continue with the remaining entries of `todo.md`.

- 2026-12-13: Planned and applied on the same day, after the lecturer chose four large changes for the remaining `todo.md` entries; this is the first of them.

## Merge into fix-demo-graph-findings, 2026-12-15

The receipt that this change sealed is removed, because the change `remove-capability-receipts` removed all receipts.
