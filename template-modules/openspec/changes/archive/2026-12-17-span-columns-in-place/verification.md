# Verification: span-columns-in-place

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `document-text-columns` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `docs/migration/destination-changes.json`
- `openspec/catalog.json`

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply finished on 2026-12-13 on branch `add-demo-graph`, on top of `f261977`.

- **Delivered:** tasks 1.1 to 5.1. Every scenario of both requirements is proved by an automated test that renders a plan with the real document renderer, compiles it with the real Typst compiler and reads word positions from the PDF.
- **Changed in Apply:** the decision whether a divided text fits on the rest of its page is bounded to two corrections; the search for the divided height is finer; a figure and a bulleted list that contain a page setting are printed as plain flow; four notices have a description; a new Suite Default receipt is sealed. `design.md`, "History", states each point with its reason.
- **Limits:**
  - A text that does not fit on the rest of its page is not divided on its last page: it fills the left column first, and the right column can stay partly empty above the wide element. Typst 0.15 offers no way to prove a divided last page by measurement (planning evidence).
  - In a PDF with many wide elements a text can stay undivided although it would fit, or start on the next page and leave the rest of its page empty. The test with 40 texts of about 60 lines shows the worst case that was observed: the PDF has 40 pages, and most pages end 16 to 18 lines early, because the texts are kept together. Order, absence of overlap and a settled layout are proved for these cases; the quality of the division is not.
  - No test judges a page as a whole. The three pages of the Demo graph's cheat sheet and one mixed sample were read after generation.
  - The tests run with the built-in page setup (A4, margins of 18 mm) and with five forms of page margin for the body height. A project template with its own page setup was not compiled with a wide element; the Suite Default template proof compiles its fixture, which has no wide element.
  - Two defects were seen and not fixed, because they exist without this change: a page break inside a table cell fails to compile, and numbered code with break lines prints its lines too close together (`todo.md`, A14).
- **Protected paths:** unchanged, 56 of 56 entries match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Planning evidence

| Question | Check | Result |
| --- | --- | --- |
| Can Typst print an element across page columns where it stands? | Typst 0.15 documentation of `place`; experiment with `place(scope: "parent")` | Only with `float: true`, at the top or the bottom of the page. |
| Does Typst balance columns? | Typst 0.15 documentation of `columns`; experiment | No: "It will currently not balance the height of the columns." The left column is filled first. |
| Can a column container stand in the page flow, followed by a full-width block? | Experiment `columns(2)[…]` followed by `block(width: 100%)` | Yes. The block follows below the used height; a long container continues on the next pages. |
| Can a measurement prove that a body fits two columns of a given height? | Experiment with `measure(width, height, columns(2, body))` | Yes: a result lower than the tested height means that the body fits; a result equal to it means overflow. A fixed-height block that is too low prints the rest over the following content, so only a proved height may be used. |
| Where does a part start? | Experiment with `here().position()` inside an unbreakable block | The block reports the page it was moved to. A block without height before the part reports where the text above ends. |
| Can a script read the space left on the page during layout? | Experiment with `layout(size => …)` in the page flow and inside 19 kinds of container (blocks, grids, a table, a stack, columns, a list and others), 300 pt below the top of a page body of 740 pt | No: none reports the 428 pt that are left; 17 report the 740 pt of the body. The position is known only from the previous layout pass. |
| Can the last page of a part that crosses a page boundary be divided safely? | Analysis of what `measure` can prove | Not with Typst 0.15: `measure` proves a fit for columns of one height only, and the body cannot be cut at the page boundary. |
| Which code reads the two warnings that disappear? | `grep -rn "DOCUMENT_SPAN_PAGE_REGION\|DOCUMENT_REGION_PAGE_BOUNDARY"` over the repository | Only the renderer and one test. |
| Names of the settings | `apps/lecturer-plugin/src/ribbon-model.js` (`FIELD_LABELS`, placement), `apps/lecturer-plugin/docs/RIBBON.md`, `openspec/specs/authoring-ribbons/spec.md` | **Columns** (Publication: Document → Page and columns; element: More → Page flow), **Span columns**, **Across document columns**, **Page break before**, **Column break before**. |

## Apply results

| Task | Check | Result |
| --- | --- | --- |
| 1.1 Snapshot | `sha256sum` of every file under `openspec/specs`, `openspec/system-architecture` and of `openspec/catalog.json`, before the first edit | 56 entries in `evidence/protected-snapshot-before.sha256`. |
| Tests first | `pytest tests/native/test_document_columns.py` on the unchanged renderer | 14 of 17 failed: wide elements on pages of their own or floated, no column container, no body height. The three that passed did not depend on the change. |
| 2.1 Column container | `test_the_body_height_follows_every_form_of_page_margin` (5 cases), `test_a_part_near_the_foot_of_the_page_is_not_printed_over_what_follows` | Pass. The body height is right for one margin value, three dictionary forms and the default margin; a part that does not fit on the last five lines of a page starts there, undivided, and the element follows on the next page below all of its words. |
| 3.1 Spans in place | `test_a_wide_element_stands_between_two_texts_on_one_page`, `…slide_with_children_in_tracks…`, `…one_column_runs_across_a_two_column_pdf`, `…two_columns_stands_in_place_in_a_one_column_pdf`, `test_page_and_column_breaks_work_beside_a_wide_element` | Pass: one page each, the reading order of the outline, full width of the wide element, no warning; a page break and a column break work in the same PDF. |
| 3.1 Unchanged output | `test_a_pdf_without_a_wide_element_keeps_its_source` against `tests/fixtures/document_columns/two-columns-without-span.typ`, which the renderer of `f261977` emitted | Pass: the source is identical. |
| 3.2 Division | `test_a_short_text_above_a_wide_element_is_divided_between_the_columns`, `test_a_long_text_above_a_wide_element_fills_the_columns_in_order` | Pass: the columns of the short text end within three lines of each other; the long text fills the first page to its foot in both columns and the element follows on the second page. |
| 3.2 Pictures | `test_a_picture_keeps_its_share_of_the_page_height_above_a_wide_element`, `test_a_picture_in_the_text_above_a_wide_element_does_not_disturb_the_division` | Pass: the printed height (`pdfimages -list`) is half of the body height with and without a wide element, and 20 % when set; the columns around the picture end within two lines of each other. |
| 3.3 Containers | `test_figures_take_part_in_the_text_columns`, `test_a_page_break_inside_a_figure_compiles_without_text_columns`, `test_a_bulleted_list_with_a_page_setting_inside_is_printed_as_plain_flow` (one and two columns), `test_an_unresolved_boundary_is_an_internal_error_instead_of_a_broken_source` | Pass. Before the change the figure case and the bulleted case failed with the Typst error "pagebreaks are not allowed inside of containers". |
| 3.3 Earlier tests | `tests/native/test_document_renderer.py`: the two tests that fixed `#place(top, float:true…)` and `#page(columns:1)` | Rewritten to the positions in the PDF; 19 of 19 pass. |
| 3.4 Settling | `test_many_wide_elements_keep_order_and_typst_settles` with 16, 30 and 40 texts (the module has 24 tests), compiled with `typst.compile_with_warnings` | Pass: no warning, order kept, no line below the page body. With the unbounded decision the case with 30 texts reported "document did not converge within five attempts". |
| 3.5 Notice texts | `tests/native/test_diagnostic_text.py` | Pass, 7 tests; the four codes have explicit descriptions, and `RENDERER_DOCUMENT_REGION_UNRESOLVED` belongs to the family "internal problem". |
| 3.5 Receipt | `scripts/migration/proof_templates.py --template suite-default`; `scripts/migration/vendor_qualifications.py --name span-columns --report …/templates.json`; `tests/native/test_neutral_theme.py` | 12 of 12 cases passed on input fingerprint `fb51446e04f99de6…`; sealed first as `app/qualifications/span-columns-3923cdb739c2b6ae.json`; 15 tests pass. Without the new receipt two of them failed on the changed file hashes. |
| 4.1 User guide | `user-doc/themes.md`, "Set text columns and wide elements in a PDF"; `user-doc/demo.md`; `demo/README.md`; labels and places against the ribbon model | Written and read as whole units. |
| 4.2 Demo graph | `node demo/tools/generate.mjs`; the pages of `output/demo/builds/cheat-sheet/document/Cheat sheet.pdf` | Exit 0 with the final code; the known notices of `todo.md` A1 are tolerated as before. The cheat sheet has three pages, which were read: on page 1 a text, a figure and a layout of two callouts stand across both columns in the order of the outline, and the tables above the figure are divided between both columns; on page 2 the Slide with one text column starts below the two text columns; page 3 holds the layouts. The PDF of the tour has 59 pages. |
| 5.1 Test suites | `npm test` | Exit 0: 581 plugin tests, 64 tests of the demo tools, 1096 app tests with 136 subtests, 72 script tests. |
| 5.1 Demo graph check | `npm run demo:check` | 7 of 7 tests passed in 6.8 minutes (real Logseq, plugin and app). |
| 5.1 Repository checks | `npm run check`; `npm run migration:check`; `npm run test:architecture` | All exit 0. Migration: "3872 files verified, 374 reviewed changes"; the changed imported files `typst_renderer.py`, `native.typ`, `test_document_renderer.py` and `qualifications/manifest.json` are declared in `docs/migration/destination-changes.json`. |
| 5.1 Documentation | `python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py --source-only`; `./scripts/book.sh build`; `docs-check.py` | Sources verified; the books build; the links and anchors of the built HTML are verified. |
| 5.1 OpenSpec | `npx openspec validate --all --strict` | 33 passed, 0 failed. |
| 5.1 Linter | `ruff check` per changed file against `f261977` | `typst_renderer.py` 90 findings before and after, `diagnostic_text.py` 21 and 21, `test_document_renderer.py` 29 and 29; the new test module has none. |
| 5.1 Protected snapshot | `sha256sum -c evidence/protected-snapshot-before.sha256`; `git status` on the protected paths | 56 of 56 entries identical; `git status` shows no change under the protected paths. |

## Findings during Apply

1. **A balanced part moved to the next page reported that page as its start.** The first helper took the position of the part itself. It then always "fitted". A block without height before the part gives the position where the text above ends.
2. **The decision did not settle.** With the decision taken from the previous pass without a bound, a PDF with 30 short texts and wide elements did not converge within Typst's five passes: Typst reported five warnings, the position of one part alternated between two values, and a text that fitted on its page was left with columns that differed by 38 lines. The cause is the chain of dependencies: each decision moves every part below it. The bounded decision settles after four passes. A variant in which a part that was once undivided stays undivided was measured as well: it left 37 of 40 texts undivided in the worst case and was dropped.
3. **A page break inside a figure and inside a bulleted list failed to compile**, in every PDF, also without a wide element. Both are fixed as part of the container rule.
4. **A picture changed the measured height of a part.** Inside a measurement without an end the percentage limit of a picture did not apply, so the search started too high and left the columns uneven. The limit now takes the page's body height, and the search range reaches down when the first tested height fits.
5. **The notices of this area had no text.** The catalog test covers only codes that are raised as errors; codes that the renderer reports as notices were shown as "Lecturer reported CODE.". Four of them are described now. The other notices of the document renderer still have the generic text (`todo.md`, A4).

## History

- 2026-12-13: Planned and applied on the same day, after the lecturer chose to fix `todo.md` A10.
