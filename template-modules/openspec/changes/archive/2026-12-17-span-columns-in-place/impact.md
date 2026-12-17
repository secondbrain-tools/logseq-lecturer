# Impact: span-columns-in-place

## Reviewed baseline

- Revision `f261977` on branch `add-demo-graph`.
- `openspec/specs/**`: no requirement mentions text columns, **Span columns** or a column break. `media-sizing` ("Choose and render a Document media size") defines the maximum height of a picture as a share of the page's body height.
- Code:
  - `apps/lecturer-app/app/renderer/typst_renderer.py`: `DocumentRenderer.node`, `finish`, `children`, `figure_content`, `media_size`, `pagination_control`, `render`;
  - `apps/lecturer-app/app/renderer/resources/native.typ`: `pub-flow`, `pub-independent-cells`;
  - `apps/lecturer-app/app/authoring/figures.py`: turns `figure.allColumns` into `document.allColumns`;
  - `apps/lecturer-app/tests/native/test_document_renderer.py`: two tests fix today's output (`#set page(columns:2)`, the float, `#page(columns:1)`).
- `apps/lecturer-plugin/docs/authoring-contract.json`: the fields `all_columns` ("Span columns"), `figure_all_columns` ("Across document columns"), `document_columns` ("Columns"), `column_break` and `page_break`.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `document-text-columns` | New capability of Publishing | Contract delta | Adds "Print an element across the text columns where it stands" and "Divide the text above an element across the columns". |
| `media-sizing` | Owner of picture sizes in the PDF | Unchanged | The renderer keeps the page's body height as the basis of a percentage; a test proves it inside a column container. |
| `authoring-ribbons`, `authoring-setup` | Owners of the settings in Logseq | Unchanged | No field, label or stored value changes. |
| `demo-graph` (unsynced delta of `add-demo-graph`) | Consumer | Unchanged | Its requirements name no page count and no column behaviour. |

## Boundary assessment

- **Document renderer.** The emission of a PDF's Typst source changes for a Publication that contains a spanning element or an element with a **Columns** value of its own. The renderer's inputs (target plan, media, citations, theme) and its result type are unchanged.
- **Typst module `native.typ`.** Gains two functions. It is a resource of the app and of generated build folders; no template refers to the new functions.
- **Diagnostics.** The warnings `DOCUMENT_SPAN_PAGE_REGION` and `DOCUMENT_REGION_PAGE_BOUNDARY` are no longer reported, because the fallback they announce no longer exists. No consumer reads these codes by name (`grep` over `apps`, `contracts`, `template-modules`, `docs`, `user-doc`, `scripts`). Four other codes of this area get a description in `app/authoring/diagnostic_text.py`; a code is the stable identity and its text is presentation.
- **Template receipts.** The changed renderer files are inputs of the sealed Suite Default receipt in `app/qualifications/`; a new receipt is sealed.

No cross-context contract, port of another context or shared kernel changes.

## Model, architecture, and documentation effects

- Domain model, glossary and process definitions: not affected; see `domain-model-changes.md`.
- `openspec/specs/document-text-columns/spec.md`: new, merged during integration.

## arc42 impact

No view changes. The document renderer is an adapter inside the building block that the handbook already shows.

## User documentation impact

`user-doc/themes.md`: a new section on text columns and wide elements in a PDF. `user-doc/demo.md`, `demo/README.md` and `todo.md` state today's behaviour and are corrected (design, "User documentation plan" and "Demo graph").
