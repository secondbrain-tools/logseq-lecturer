# Impact: improve-pdf-readability

## Reviewed baseline

- Revision `83ecac6` on branch `fix-demo-graph-findings`, with the uncommitted work of `refresh-suite-default-slides` in the checkout, and the planning artifacts of `declare-theme-tokens` and `ship-fonts-with-themes`.
- Code read on 2026-12-15:
  - `apps/lecturer-app/app/renderer/typst_renderer.py`: the Document source sets `page(paper: "a4", margin: 18mm, numbering: "1")` and `text(font: "DejaVu Sans", size: 10pt, lang: ...)`; a Theme's **Theme font** is used only when it is DejaVu Sans or DejaVu Sans Mono, otherwise the notice `DOCUMENT_THEME_FONT_FALLBACK`; the title block has fixed sizes 20, 17, 15 and 11 pt; `page-module` and `heading-module` of a Theme are applied after the page setting.
  - `apps/lecturer-app/app/renderer/template_shell.py`: a Template's Document shell owns the page margin; the renderer's page line is removed before the body is inserted.
  - `template-modules/templates/suite-default/presentation.typ`: the shell sets the page with `suite-page-margin`, a running header from page 2, list markers, a heading prefix and `par(justify: true)`.
  - `template-modules/templates/suite-default/theme.typ`: `suite-page-margin = 18mm`.
  - `template-modules/templates/suite-default/template/reveal-theme/fonts/source-sans-pro/`: regular, italic, semibold and semibold italic; no bold.
- Evidence from 2026-12-14: four sample pages compiled with the app's Typst binding and the repository's fonts, without font warnings; the lecturer's judgement of them; measured average character widths (DejaVu Sans 0.509 em, Source Sans Pro 0.419 em) and x-heights (0.547 em, 0.486 em).
- Evidence gaps:
  - Source Sans 3 is not in the repository; its widths are assumed to equal Source Sans Pro's.
  - The samples did not use Suite Default's shell (no justification, no running header).

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `neutral-default-theme` | Owner of the look of Suite Default | Contract delta | One added and one modified requirement. |
| `suite-foundation` | Owner of Plan output and of the implementation map | Unchanged requirement; companion publication | One sentence in the map. |
| `suite-distribution` | Owner of the packaged catalog | Unchanged | The bundled copy follows the sources; the new font files are part of the Template's resource closure. |
| `document-heading-numbering`, `media-sizing` | Neighbours in the Document | Unchanged | Their rules hold at any text size; their tests run again. |
| `command-line-automation` | Consumer of the catalog | Unchanged | `catalog show suite-default` lists the three tokens through the mechanism of `declare-theme-tokens`. |

## Boundary assessment

- **Publish generation (Publishing).** `DocumentRenderer` writes the resolved Document font, text size and the page margin. Created: none beyond the tokens' values.
- **Template artifact `suite-default` and bundled catalog.** Manifest (token declarations, font family), `presentation.typ`, `theme.typ`, the font files; bundled copy, inventory and receipt.
- No authoring field, contract revision, port or adapter changes.

## Model, architecture, and documentation effects

- Domain model and glossary: not affected (`domain-model-changes.md`).
- `openspec/specs/suite-foundation/architecture/implementation-map.md`: one sentence.
- ADRs: none added (`architectural-decisions.md`).
- `template-modules/templates/suite-default/README.md`: the Document's look and its tokens; the font licence.

## arc42 impact

No view changes.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Author who prints a handout | `user-doc/README.md`, the Document passage | Say that the PDF is longer than before and how to choose two columns. |
| Maintainer who writes a Theme | `user-doc/themes.md`, the token table of `declare-theme-tokens` | Add the three Document tokens. |
