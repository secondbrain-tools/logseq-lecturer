# Design: improve-pdf-readability

## Approach and decisions

Suite Default ships Source Sans 3 and declares three Document tokens. The Document renderer takes the body font, the text size and the page margin from the resolved tokens of the selected Template instead of its fixed `DejaVu Sans`, `10pt` and `18mm`. Suite Default's Document shell sets the distances and the alignment.

### Manifest of Suite Default

```yaml
fonts:
  Source Sans 3:
    - template/fonts/source-sans-3/SourceSans3-Regular.ttf
    - template/fonts/source-sans-3/SourceSans3-It.ttf
    - template/fonts/source-sans-3/SourceSans3-Bold.ttf
    - template/fonts/source-sans-3/SourceSans3-BoldIt.ttf
theme-tokens:
  document-font:
    type: font
    outputs: [document]
    default: Source Sans 3
    description: Family of the Document's text.
  document-text-size:
    type: length
    outputs: [document]
    default: 11pt
    description: Size of the Document's body text.
  document-page-margin:
    type: length
    outputs: [document]
    default: 25mm
    description: Distance between the page edges and the text area.
```

- The key `fonts` and the token type `font` come from `ship-fonts-with-themes`; `theme-tokens` and the delivery of Document tokens in `pub-theme.tokens` from `declare-theme-tokens`. The file names are those of the Source Sans 3 release and are confirmed when the files are added.
- The licence file `OFL.txt` lies beside the fonts and is listed in the Template's resource closure.

### Document renderer

`DocumentRenderer.render` in `app/renderer/typst_renderer.py`:
1. The body family is, in this order: the **Theme font** if it names an available family; the resolved token `document-font` if the Template declares it; `DejaVu Sans`. The font stack is that family followed by `DejaVu Sans` (`font_stack` of `ship-fonts-with-themes`).
2. After its fixed `#set text(font: "DejaVu Sans", size: 10pt, ...)`, the source sets the family of 1, the text size `document-text-size` and the page margin `document-page-margin`, each only if it is declared. The content follows the Template's shell, so these values win over the shell's margin, and a Theme's `page-module`, which is applied later, wins over them.
3. `document_font` in `app/authoring/styling.py` owns the choice of 1. `NativeProcessor` uses it as well, to deliver the files of that family only.
4. The notice `DOCUMENT_THEME_FONT_FALLBACK` is also reported for a `document-font` that is not available.
5. `#show raw: set text(font: "DejaVu Sans Mono")` stays as today.

A Template without the declarations, and the Document without a Template, get exactly today's line.

### Suite Default's Document shell

| File | Change |
| --- | --- |
| `theme.typ` | `suite-page-margin` is 25 mm for a Template copy without the token. New values: `suite-leading` (0.68 em), `suite-paragraph-spacing` (1.1 em), `suite-heading-above` (1.6 em), `suite-heading-below` (0.8 em) and `suite-column-gutter` (8 mm). |
| `presentation.typ` | Uses the new values. Paragraphs are justified; a `show` rule sets `par(justify: false)` inside lists, numbered lists, tables and headings. |

The margin is set by the renderer and not read by the shell, so that the shell needs no access to tokens.

### Sample review

On 2026-12-15 the lecturer compared the complete Demo handout and a page of running text in today's look and five new ones: justified with 25 mm and with 30 mm side margins, left-aligned, and two columns in both alignments (`output/pdf-look-samples/`, not tracked). The lecturer chose 25 mm, justified paragraphs and left-aligned lists, and had no objection to the distances. The samples were made by a script outside the repository, because they serve only this choice.

## Hexagonal realization

### Publish generation (Publishing)

- Driving adapter and application entry point: unchanged (`NativeProcessor`).
- Domain rule: none new. The precedence of **Theme font** over `document-font` is a rule of the renderer's font choice, beside the fallback of `ship-fonts-with-themes`.
- Application implementation: `DocumentRenderer.render`.
- Outbound ports and contract references: none added.
- Driven adapters: the Template files of Suite Default; the Typst compiler with the declared font directories.
- Composition location and concrete bindings: unchanged; `TemplateCompositionResolver` resolves the tokens.
- Source dependency direction: unchanged; `npm run test:architecture` runs again.
- Representative runtime flow: Generate selects Suite Default with the Theme `default`. The tokens resolve to `Source Sans 3`, `11pt` and `25mm`; the renderer writes the font stack, the size and the margin; the shell sets distances and alignment; the compiler loads the four declared files.
- Verification locations and commands: see "Verification strategy".

## Delivery slices and risks

1. **Fonts and samples.** With the lecturer's approval, add the Source Sans 3 files with their licence and digests; hold the sample review; record the choices.
2. **Renderer.** Font and size from tokens, with the fallback for Templates without declarations.
3. **Suite Default.** Manifest, shell, theme values; bundled copy, inventory and receipt; updated Document expectations.
4. **Documentation.**

Risks:
- **Changed page counts in tests.** Tests that count pages or measure positions of a Suite Default PDF are listed in slice 3 and changed together, each with the new value from the real compiler.
- **A heading module of a Theme.** It sets its own sizes and keeps them; the scenario of a Theme module in `test_document_renderer.py` runs again.
- **Font files from outside.** Downloaded files are untrusted data until checked: they are placed in an empty directory, read only by the font reader of `ship-fonts-with-themes`, and their digests recorded.
- **Rollback.** Removing the three token declarations returns the renderer to DejaVu Sans at 10 pt; restoring `suite-page-margin = 18mm` in `theme.typ` returns the margin.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/neutral-default-theme/spec.md` of this change | Merge one added and one modified requirement, after `ship-fonts-with-themes` | `openspec/specs/neutral-default-theme/spec.md` | `openspec validate --all --strict`; integration only |
| Implementation map, "Template composition and neutral design" | Append: "`DocumentRenderer` takes the body font, the text size and the page margin from the Template's Document tokens when it declares them." | `openspec/specs/suite-foundation/architecture/implementation-map.md` | Integration only |
| `template-modules/templates/suite-default/README.md` | The Document's look, its tokens and the font licence | The same file | Apply; `scripts/builtin_inventory.py` |
| `user-doc/README.md`, `user-doc/themes.md` | See "User documentation plan" | The same files | Apply; `docs-check.py` |
| `todo.md`, entry A16 | Note the PDF look this change covers | The same file | Apply |

No model, glossary or ADR file is mapped.

## User documentation plan

| Audience / need | Basis | Action / target | Check |
| --- | --- | --- | --- |
| Author who prints a handout | The requirement of this change | `user-doc/README.md`, Document passage: the new look, the longer PDF, two columns as an option | Whole-section reading |
| Maintainer who writes a Theme | The manifest declarations | `user-doc/themes.md`, token table: the three Document tokens with defaults and effect; **Theme font** wins | The table is compared with `catalog show suite-default` |

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Font and size choice, fallback without declarations | Native tests, new `apps/lecturer-app/tests/native/test_document_look.py`: the `text` line of `main.typ` for Suite Default, for a Template copy without declarations and for a Theme with **Theme font** | Real renderer |
| Scenarios "Print an existing handout", "Keep a Theme's own font", "Adjust size and margin in a Theme" | The same file: compile with `compile_bounded`; read the embedded fonts with `pdffonts` and the position and size of the first line and of a bold word with `pdftotext -bbox`, as `test_document_columns.py` already does | Real compiler and fonts; positions with a tolerance of 0.5 mm |
| "Align paragraphs and lists", "Print in two columns", "Show code" | The same file: right edges of the lines; two text columns within the margins; the code's font | Real compiler |
| Unchanged Document without a Template | `test_document_renderer.py` | Must pass unchanged |
| Existing Suite Default Document tests | `test_neutral_theme.py` and the Document tests of `document-heading-numbering` and `media-sizing` | Expectations change only where they depend on size, margin or page count; each change is listed in `verification.md` |
| Bundled copy and resource closure | `python3 scripts/builtin_inventory.py`; `test_neutral_theme.py` after `proof_templates.py --template suite-default` and `vendor_qualifications.py` | Real Template |
| Documentation | `./scripts/book.sh build`, `docs-check.py --source-only`, `docs-check.py` | Links and rendering |

## arc42 views

No view changes (`impact.md`, "arc42 impact").
