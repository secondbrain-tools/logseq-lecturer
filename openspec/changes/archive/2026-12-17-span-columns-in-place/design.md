# Design: span-columns-in-place

## Approach and decisions

- **Regions.** The renderer already passes the number of text columns of the surrounding part to every node (`region_columns`). An element across the columns becomes a *span*: its content is set with one column and is marked as a span. An element with the **Columns** value 2 inside a one-column part becomes a *column region* at its place.
- **One page column when a PDF needs spans.** Typst 0.15 offers no in-place span across page columns: `place(scope: "parent")` requires `float: true`, which moves the content to the top or the bottom of the page. A PDF that contains an element with **Span columns**, **Across document columns** or a **Columns** value of its own is therefore set with `page(columns: 1)`. Its two-column parts are column containers (`columns(2)`), and spans and page breaks stand between the containers at page level.
- **No change for other PDFs.** A PDF without such an element is emitted exactly as today, with `page(columns: 2)` when the Publication sets two columns.
- **Balance by measuring.** Typst does not balance columns. The part above a span is laid out in an unbreakable block whose height is the smallest tested height at which a measured two-column layout stays inside that height.
- **A bounded decision on "fits on the rest of the page".** Typst gives a script no access to the space that is left on the page during layout. The position of a part is known only from the previous layout pass, and Typst runs five passes at most. Each decision moves all parts below it, so a decision that follows the positions without a bound does not settle in a PDF with many spans (planning evidence in `verification.md`, finding 2 of Apply). The first pass therefore assumes that every part fits, the next two passes correct the decision from the observed position, and then the decision stays. The layout settles after four passes in every case. The price is the tolerance that the second requirement states.
- **Short blocks no longer float.** A block with **Span columns** without children was a float at the top of its page. It is now a span like every other, which keeps the reading order.

## Hexagonal realization

All work is inside the document renderer, an adapter of Publishing. No port changes.

### Markers and flat emission (`typst_renderer.py`)

The renderer builds the Typst source as nested text. A span deep in the outline has to end the column container that surrounds its ancestors, which nested function calls cannot express. Three markers, each delimited by a NUL character that `string()` never emits, carry the boundaries up to the place that resolves them:

| Marker | Emitted by | Meaning |
| --- | --- | --- |
| span start, span end | `finish` for an element with `document.allColumns`, and `node` for a **Columns** value 1, when `region_columns` is 2 | The enclosed content stands at page level across the body |
| page break | `node`, in place of `#pagebreak(weak:true)`, when `region_columns` is 2 | A page break cannot stand inside a container |
| gap | `children`, between two children when one of them carries a marker | The spacing that `pub-flow` would insert |

- `self.regions` is true when the plan contains an element with `document.allColumns` or a **Columns** value of its own (publication excluded). Markers exist only then; without them every method returns today's text.
- `children` emits its children as a marked sequence instead of a `pub-flow(...)` call when a child carries a marker. `pub-flow` without bullets is exactly this sequence with `v(gap)` between the children. A bulleted flow that has to be flattened loses its bullets and reports `DOCUMENT_LAYOUT_LINEARIZED`.
- The children and notes of a span are rendered with `region_columns` 1. A span therefore contains no marker of its own level; a page break inside it is a real page break at page level. A span ignores its own **Column break before** and reports `DOCUMENT_COLUMN_BREAK_SINGLE_COLUMN`, as a one-column part does today.
- Containers that cannot hold page-level content already print their content as plain flow when a descendant has a pagination setting (`pagination_control`: surfaces, layout tracks, notes). Two containers lacked that rule and failed to compile with a page break inside them, also in a PDF without spans:
  - a list with bullets (`pub-flow(..., bullets: true)`): it is printed without bullets and reports `DOCUMENT_LAYOUT_LINEARIZED`;
  - the block around a figure (`figure_content`): the block is left out; the figure keeps its anchor and caption, so no notice is reported.
  With these two, a marker can only travel through plain sequences up to the place that resolves it.
- `columns_region(content, balance_last)` resolves the markers of one two-column part: it wraps each run of flow content in `#pub-columns(...)[...]`, puts spans, page breaks and the gaps next to them between the containers, and asks for balancing for a run that a span follows and that contains no column break. Each balanced run gets a number (`id`) that is unique in the document. `render` calls it for the root when the Publication has two columns; `node` calls it for an element with the **Columns** value 2 inside a one-column part, with balancing for the last run, because full-width text follows.
- `render` emits `#set page(columns:1)` and the title block in the flow (not as a float) when `self.regions` is true, and imports the two new functions of `native.typ` only then.
- A marker that reaches the end of `render` unresolved is a defect; `render` raises `NativeDataError('RENDERER_DOCUMENT_REGION_UNRESOLVED')` instead of writing a broken source. The code belongs to the family that the app describes as an internal problem.

### Column container (`native.typ`)

- `pub-columns(body, balance: false, id: 0)`: without balancing it is `columns(2, body)`, which fills the columns in order and continues over pages.
- With balancing it first places a block without height, labelled with the part's number. Its position is where the text above ends; the position of the part itself would move with the part to the next page and make "fits on the rest of the page" true by construction (planning evidence).
- Inside `layout` it measures the height `total` of the body in one column and tests heights from `total / 2` upwards in steps of 1.5 % of `total` (at least 3 pt, at most 40 tests, never more than the page body): a height is accepted when `measure(width, height, columns(2, body))` is lower than the tested height. An overflowing layout measures exactly the tested height, so an accepted height holds the body. The accepted height is then halved down to one point within the last step, so that the columns differ by about one line at most.
- The decision is kept in a `metadata` element with the part's number: the pass count (0 to 3) and whether the part is divided. Pass 0 divides every part that has an accepted height. Passes 1 and 2 divide it when the accepted height is not higher than the space below the start block in the previous pass. From pass 3 on the part repeats its last decision and queries no position.
- A divided part is `block(height: accepted, breakable: false, columns(2, body))`. When it does not fit where it lands, Typst moves it to the next page as a whole; it is never printed over other content. An undivided part is `columns(2, body)`.
- `pub-body-height()`: the page height minus the top and bottom margins, read from `page.margin` in its three forms (one value, a dictionary, `auto`).

### Media limits

`media_size` takes the page's body height from the surrounding region (`layout(size => … size.height …)`). Inside a column container that height is the rest of the page or the balanced height, so a percentage would shrink the picture. When `self.regions` is true, `media_size` emits `pub-body-height()` as the basis instead. `media-sizing` stays as specified.

## Delivery slices and risks

| Slice | Content | Risk and mitigation |
| --- | --- | --- |
| 1 | `pub-columns` and `pub-body-height` in `native.typ`, with tests that compile Typst | A balanced part printed over the element below: the block is unbreakable, has the measured height, and tests compare the positions of the text and the element in the PDF. |
| 2 | Markers, flat emission and `columns_region` in the renderer, with tests for every scenario | A marker inside a container breaks the source: the two container rules, the unresolved-marker error and tests with a figure and a bulleted list. Existing PDFs change: a test compares the source of a PDF without spans with today's source. A layout that does not settle: three stress cases compile with warnings reported. |
| 3 | User guide, `todo.md`, Demo graph | The cheat sheet's pages move: it is generated and its pages are read again. |

## Publication and reconciliation mapping

None outside the requirement merge.

## Verification strategy

| Concern | Test | Real dependency |
| --- | --- | --- |
| Spans in place, page count, order, width | `test_document_columns.py`: each scenario of "Print an element across the text columns where it stands" as a rendered plan, compiled, with word positions from `pdftotext -bbox` | Real `DocumentRenderer`, real Typst compiler |
| Balancing, long parts, no overlap | Same module: the scenarios of "Divide the text above an element across the columns" | Same |
| Media limit | Same module: a tall picture above a span, measured in the PDF with `pdfimages -list`, against the same plan without a span | Same |
| Unchanged output | Same module: the source of a two-column plan without spans equals the source that the baseline revision emits, kept as an expected text in the test | Real renderer |
| Containers | Same module: a figure that contains a span with a page break, a figure with a page break in a one-column PDF, a bulleted list with a span and a page break in one and two columns | Real renderer and compiler |
| Settling | Same module: 16, 30 and 40 texts with a span each compile with `typst.compile_with_warnings`; no warning, order kept, no line below the page body | Real renderer and compiler |
| Notice texts | `test_diagnostic_text.py`: every code that the renderer raises has a description | Real catalog |
| Template receipts | `proof_templates.py --template suite-default`, sealed with `vendor_qualifications.py`; `test_neutral_theme.py` checks the receipt against the changed files | Real template, renderer and compiler |
| Demo graph | `npm run demo:check`; the pages of the cheat sheet are read | Real Logseq, plugin and app |

## arc42 views

No view changes.

## User documentation plan

| Reader and need | Basis | Action and target | Check |
| --- | --- | --- | --- |
| Author of a two-column PDF who needs a wide table, figure or layout | Both requirements | `user-doc/themes.md`: new section "Set text columns and wide elements in a PDF" after "Number headings in a PDF": where **Columns**, **Span columns**, **Across document columns**, **Column break before** and **Page break before** are, what each does, and the two limits (a long part is not divided; an element inside a track, a table or a surface stays there) | Read against the tests; the labels against the plugin's ribbon model; `docs-check.py` |
| Reader of the Demo graph pages | Both requirements | `user-doc/demo.md` and `demo/README.md`: remove the statement that such an element starts a page | Whole-unit read |

## Notice texts

The app showed the notices of this area with the generic text "Lecturer reported CODE." (`todo.md`, A10 and A4). `app/authoring/diagnostic_text.py` gets a description for the four codes that a reader of a two-column PDF meets: `DOCUMENT_COLUMN_BREAK_SINGLE_COLUMN`, `DOCUMENT_LAYOUT_LINEARIZED`, `DOCUMENT_PAGINATION_SURFACE_LINEARIZED` and `DOCUMENT_REGION_LINEARIZED`. Each was checked against the places that report it.

## Template receipts

`native.typ`, `typst_renderer.py` and `diagnostic_text.py` are inputs of the sealed Suite Default receipt. The template proof is run again and a new receipt is sealed first in `app/qualifications/`, as the earlier changes did; earlier receipts stay.

## Demo graph

`todo.md`, entry A10, gets a status line that names this change. The cheat sheet (`demo/graph/handouts.yaml`) shows the new behaviour: a text, a figure and a layout of two callouts across both text columns on its first page, and the Slide with one text column in place on its second page. Its first page is shortened so that the sheet keeps three pages. The sheet is generated and its pages are read.

## History

- **2026-12-13, Apply.** Four points of the planned design changed after tests and measurements:
  - *Bounded decision.* The plan decided "fits on the rest of the page" from the position of the previous pass without a bound. A stress case with 30 short texts did not settle within Typst's five passes and left gaps and overflowing columns. The decision is now bounded as stated above.
  - *Finer search.* The plan accepted the first tested height. The columns then differed by up to three lines; the height is now halved down within the last step.
  - *Containers.* The plan removed markers inside a figure (`contained`). A page break inside a figure or a bulleted list failed to compile even without markers, so both containers now follow the rule of the other containers, and `contained` is not needed.
  - *Notice texts and receipts.* Both were not in the plan; the test of the catalog and the receipt test of the neutral template required them.
