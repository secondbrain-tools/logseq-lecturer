# Verification: refresh-suite-default-slides

## Baseline review on 2026-12-21

The proposal and Apply handoff require checking the maintainer's own Themes with the generated Presentation. Completion of that external-catalog check has not been confirmed. The existing requirements and scenarios remain in the merged baseline after the Lecture terminology update. Reviewed the affected requirement headings and mapped documentation against the current contracts, implementation map and rendered books. Refreshed the file fingerprints while keeping reconciliation pending. Repository checks cannot confirm the external result.

## Integration review, 2026-12-17

The requirements and mapped publications were integrated. Closure remains pending. The proposal and Apply handoff require checking the maintainer's own Themes with the generated Presentation. Completion of that external-catalog check has not been confirmed.

Reviewed requirement and scenario coverage in `neutral-default-theme` against the approved deltas and the adjacent requirements.

- Reconciled the footer scale and alignment scenarios with the three configurable footer texts introduced by fill-slide-footer-from-publication.

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply ran on 2026-12-13 and 2026-12-14 on branch `fix-demo-graph-findings`, on top of `94c9b8a`, in a checkout with uncommitted work of other changes.

- **Delivered:** tasks 1.1 to 7.1. Every scenario of the seven added requirements is proved by an automated browser test (`apps/lecturer-app/tests/e2e/production-specs/suite-default-look.spec.mjs`) against decks that `apps/lecturer-app/scripts/suite_default_look_fixture.py` renders with the real catalog, materializer and `PresentationRenderer` from `template-modules`.
- **Changed in Apply:** the fixture runs without transitions and with the Theme's colours, as generation supplies them without a Design profile; the Plain Title Slide's accent rule also applies to a deck rendered without a Title Slide style attribute; the roadmap entries are 0.9em; the existing test `neutral-theme.spec.mjs` checks the palette on the Plain Title Slide's rule instead of on the title's text. On 2026-12-14 the Demo graph's check showed that the first paddings made content fitting reduce three tour Slides to 85–89 %; the paddings of Card, Callout and Statement, the default spacing, the distance below a Slide title and the distance above children were reduced until every tour Slide shows at full size again. The existing test `content-fit.spec.mjs` expected a fixed image of `10em` to be 420 px high, which is 10 times the former body text of 42 px; it now derives the height from the Slide's text size. `design.md` states the current values.
- **Limits:**
  - The tests compare ratios, colours and positions; no test judges a Slide as a whole. The fixture's 14 Slides and the tour's 123 Slides were read once as screenshots, with the paddings before their reduction of 2026-12-14; after it, the Demo graph's check shows every tour Slide but the fitting demonstration at full size.
  - Two browser tests fail with and without this change, for reasons outside it (see "Apply results", existing tests).
  - The local Themes outside this repository were not checked (proposal, "Decisions and risks"; owner: the user).
- **Protected paths:** unchanged, 56 of 56 entries match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Apply results

| Task | Check | Result |
| --- | --- | --- |
| 1.1 Snapshot | `sha256sum` of every file under `openspec/specs`, `openspec/system-architecture` and of `openspec/catalog.json`, before the first edit | 56 entries in `evidence/protected-snapshot-before.sha256`. |
| 1.2 Existing tests before the change | `presentation-templates.spec.mjs` on the unchanged template | 2 of 3 passed. "presentation contents fit their placement and preserve link and focus order" failed: it expects a heading colour `rgb(215, 25, 60)` and the marker `"I"` from the fixture Theme `fixture-banner`, which sets only the accent `#7a3e00`. |
| Tests first | `suite-default-look.spec.mjs` (21 tests) on the unchanged template | 16 failed, 5 passed. The five that passed are guards of behaviour that must stay: an authored Slide colour covers the frame, the footer stays hidden on Title, bare and footer-less Slides, an authored spacing and square corners keep their values, a long roadmap keeps its title, and the decks have no page errors. |
| 2.1 Frame | "Paint the presentation frame in the Slide's background" (3 tests), reading window pixels from screenshots | Pass. Before: the frame was `rgb(255, 255, 255)` beside a Slide `#fdfcf9`, because the runtime's `reveal.css` sets `.reveal-viewport` white after the template. |
| 2.2 Footer | "Scale the footer with the Slide" (3 tests) at 1280 × 720 and 1920 × 1080 | Pass: the ratio of footer to title height differs by less than 3 %; the date starts at the title's left edge and the slide number ends at the content's right edge, within one pixel. Before: ratio difference 50 %, offset 123 px. |
| 3.1 Distances | "Space the content of a Slide relative to its text size" (3 tests) | Pass: gap and Card padding are at least half the text size; the padding of a Card with **Font scale** 0.8 is 0.8 times the other; an authored `8pt` gap is 10.67 canvas px. |
| 3.2 Text sizes | "Show a clear order of text sizes on a standard Slide" (3 tests) | Pass. |
| 3.3 Surfaces | "Draw semantic surfaces and tone labels consistently" (3 tests); `template-modules/themes/default/manifest.yaml` accent `#1b5f7a` | Pass: five different icon masks, each filled in its tone colour; accessible names unchanged; equal radius of a nested Card and Callout; square corners with a radius of `0`. |
| 4.1 Chapter start | "Open a Chapter with its title as the headline" (3 tests) | Pass, with stacked lists, lists side by side, and a roadmap of 30 Chapters whose last entry can be scrolled into view. |
| 4.2 Title Slide | "Order the texts of a Title Slide by importance" (2 tests) | Pass, including a contrast of at least 4.5 : 1 for each text on the Banner. |
| 1.2–4.2 Whole suite | `npx playwright test --config production.config.mjs suite-default-look` | 21 of 21 passed, also after the reduced paddings of 2026-12-14. |
| Existing tests | `presentation-templates`, `content-fit`, `neutral-theme`, `generated-layouts` browser specs | `content-fit` 7 of 7 after its image height is derived from the text size (3 of 7 before; 7 of 7 on the unchanged template); `neutral-theme` 1 of 1 after the change of its palette check (it failed on the title's text colour, which is now intentionally the text colour); `presentation-templates` 2 of 3 and `generated-layouts` 0 of 1, with the same failures on the unchanged template: the colour expectation above, and a missing proof output `output/migration-proofs/m905/index.html`. |
| 5.1 Catalog and receipt | Digests in `builtin-public-inventory.json`; `scripts/migration/vendor_artifacts.py`; `scripts/builtin_inventory.py`; `proof_templates.py --template suite-default`; `vendor_qualifications.py --name refresh-suite-default`; `tests/native/test_neutral_theme.py`, `test_presentation_templates.py` | 73 files verified; 12 of 12 template cases passed on input fingerprint `fb51446e04f99de6…`; sealed as `app/qualifications/refresh-suite-default-94f679ba9f6e4794.json` (two earlier receipts of this change, sealed before the README edit and before the reduced paddings, were removed); 32 tests pass. Without the new receipt two failed on the changed file hashes. `docs/migration/destination-changes.json` declares the new hash of `qualifications/manifest.json`. |
| 6.1 Documentation | `template-modules/templates/suite-default/README.md`; `user-doc/themes.md`, four sections | Written; the Themes page was read as a whole. |
| 6.2 Demo graph | `npm run demo:generate`; all 123 Slides of the tour as screenshots at 1280 × 720; overflow of each Slide's content area against the build of `94c9b8a` | Exit 0. The Slides were read in four contact sheets; the animated Slides were caught during their effects. Overflow is unchanged in kind: "A Slide that grows" scrolls by design (781 px, before 641 px), and the chapter-start slide of "Media, code and math", which lists 16 Slides beside the roadmap, scrolls by 74 px (before 70 px). No other Slide overflows. |
| 6.3 Screenshots | `npm run demo:screenshots -- --surface presentation`; `-- --only plugin-ribbon-profile-theme.png` | 3 and 1 scenes replaced; `manifest.json` updated by the tool; each picture was looked at. On 2026-12-14, after the reduced paddings, `--surface presentation` replaced `preview-slide.png` and `preview-experiment.png` and left `preview-title.png` unchanged; both pictures were looked at. `user-doc/demo.md` and `demo/README.md` name neither the font nor the spacing of the profile, so they needed no change. |
| 7.1 Test suites | `npm test` | 2026-12-13: exit 0. 2026-12-14, after the reduced paddings: 1108 of 1109 app tests and 140 subtests pass, and the script, plugin and Demo tool tests pass. `tests/native/test_tray_window.py::test_minimizing_hides_the_window_in_the_tray` failed once in the full run on a heavily loaded machine; it tests the desktop window, not the template, and the file passes alone (23 of 23). |
| 7.1 Demo graph check | `npm run demo:check` (`node check.mjs` in `demo/tools`) | 7 of 7 passed on the first attempt (6.3 minutes), after `uv sync --frozen` in `apps/lecturer-app` had pointed the shared virtual environment at this checkout again. Earlier runs: one could not start the app because another session had installed the environment from a removed worktree; three failed with "Host API timed out" while the machine ran at a load of 12; one ran fully and showed "Five views", "A different tone per output" and "Presets" reduced to 89, 87 and 85 %, which led to the reduced paddings. |
| 7.1 OpenSpec | `npx openspec validate --all --strict` | 37 passed, 0 failed. |
| 7.1 Protected snapshot | `sha256sum -c evidence/protected-snapshot-before.sha256`; `git status` on the protected paths | 56 of 56 entries identical; no change under the protected paths. |
| 6.4 Todo | `todo.md`, entries A15 and A16 | Added. |
| 7.1 Repository checks | `npm run check`; `npm run migration:check`; `npm run test:architecture` | All exit 0. Migration: "3872 files verified, 375 reviewed changes". |
| 7.1 Documentation | `./scripts/book.sh build`; `docs-check.py --source-only`; `docs-check.py` | The books build; sources, links and anchors verified. |

## Pending

Nothing of Apply. Integration is pending; see `integration.json`.

## History

- 2026-12-13: Planned after a review of the tour's 123 Slides; the user chose the accent `#1b5f7a` and started Apply on the same day.
- 2026-12-14: The Demo graph's check found three reduced tour Slides; the paddings were reduced, the receipt sealed again, the screenshots of the Presentation taken again, and every check repeated.
