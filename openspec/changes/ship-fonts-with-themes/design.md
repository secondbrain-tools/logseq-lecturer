# Design: ship-fonts-with-themes

## Approach and decisions

A Template or Theme manifest lists font families and their files. Template composition collects the declarations of the Template and the Theme chain. When a generation is prepared, the font reader of the PDF compiler tells for each declared file which family, weight and style it holds. From that one reading the Presentation gets its `@font-face` rules and the PDF compile gets its font directory. **Theme font** and tokens of the type `font` are checked against the resulting list of available families.

### Manifests

A Template or a Theme declares families under the new key `fonts`:

```yaml
id: campus
type: theme
extends: default
appearance-interface: suite-appearance-v1
authoring-defaults:
  theme_font: Source Serif 4
tokens:
  font-heading: Source Serif 4
include-paths:
  - fonts/SourceSerif4-Regular.ttf
  - fonts/SourceSerif4-Bold.ttf
  - fonts/OFL.txt
fonts:
  Source Serif 4:
    - fonts/SourceSerif4-Regular.ttf
    - fonts/SourceSerif4-Bold.ttf
```

- A family name follows the rule of **Theme font** (`THEME_FONT_INVALID` in `styling.theme_values`): a non-empty text on one line.
- Each file is one of the artifact's `include-paths` and ends in `.ttf` or `.otf`.
- Weight and style are not written; they are read from the file.
- `DejaVu Sans` and `DejaVu Sans Mono` cannot be declared.

Suite Default declares:

```yaml
fonts:
  Source Sans Pro:
    - template/reveal-theme/fonts/source-sans-pro/source-sans-pro-regular.ttf
    - template/reveal-theme/fonts/source-sans-pro/source-sans-pro-italic.ttf
    - template/reveal-theme/fonts/source-sans-pro/source-sans-pro-semibold.ttf
    - template/reveal-theme/fonts/source-sans-pro/source-sans-pro-semibolditalic.ttf
theme-tokens:
  font-heading:
    type: font
    outputs: [presentation]
    description: Family of Slide titles and headings. Body text's family is used when it is unset.
```

### Reading a font file

`app/compiler.py` gains `font_faces(paths)`. It calls `typst.Fonts(include_system_fonts=False, include_embedded_fonts=False, font_paths=[...])` and returns, for each file, the faces that the binding reports: family, weight, style. A declared file is accepted when it yields exactly one face and that face's family equals the declared name. The call runs in the bounded compiler process: `compiler_worker.py` accepts a second kind of request, and `compiler_process.py` gains `read_font_faces(paths, cancel=None, timeout=...)` beside `compile_bounded`.

The reading is cached by the SHA-256 of each file, so an unchanged Theme is read once per run of the app.

### Availability and use

`app/authoring/styling.py` gains the rule as pure functions over data:

- `available_families(bundled, declared)` returns the families with their faces; the last declaration in the order Template, Base theme, …, selected Theme wins.
- `font_stack(family)` returns the family followed by `DejaVu Sans`.
- `theme_values` receives the available families. A **Theme font** or a `font` token that names an unavailable family keeps today's behaviour for the field (DejaVu Sans) or leaves the token unset, and adds the fallback notice with the requested family and the available ones as detail.

The Presentation:
- `PresentationRenderer.render` writes one `@font-face` rule per face of every declared available family into the `<style>` element that carries the Theme values. The `src` is the captured path of the file inside the generation: the include path for a Template file, `themes/<theme id>/<path>` for a Theme file.
- `--pub-font` gets the font stack. The present special case that replaces every family except the two bundled ones is removed.
- A `font` token is written as its font stack: `--pub-token-font-heading: "Source Serif 4","DejaVu Sans"`.

The Document:
- `DocumentRenderer.render` writes `#set text(font: ("<family>", "DejaVu Sans"))` for an available **Theme font**.
- `NativeProcessor._payload` adds the files of the available declared families to the Document's workspace under `resources/theme-fonts/`, one directory per family, and passes those directories to `compile_bounded(..., font_directories=...)`. The worker adds them to `font_paths` after `resources/fonts`. Copying the winning files into directories of their own keeps a replaced parent file out of the compiler's sight.
- `ignore_system_fonts=True` stays.

Suite Default:

| File | Change |
| --- | --- |
| `manifest.yaml` | The two declarations shown above. |
| `template/theme.css` | New role `--suite-heading-font: var(--pub-token-font-heading, var(--pub-font, var(--r-heading-font)))`. |
| `template/native-adapter.css`, `template/headings_lists.css` | Slide title, chapter heading, the title of a Title Slide and the content headings use `--suite-heading-font` instead of `var(--pub-font,var(--r-heading-font))`. |

The Template's own loading of Source Sans Pro in `reveal-theme/white.css` stays; the generated rules for the same four files name the same family and files.

### Failures and notices

| Condition | Error and code |
| --- | --- |
| A declaration is not a list of include paths with a supported ending, has an invalid family name, or names a bundled family | `TemplateValidationError`, `FONT_DECLARATION_INVALID: <artifact> / <family>` |
| A declared file is not in the captured resources | `NativeDataError`, `FONT_FILE_MISSING`, with artifact, family and file |
| A declared file yields no face, or more than one | `NativeDataError`, `FONT_FILE_UNSUPPORTED`, with artifact, family and file |
| A declared file's face belongs to another family | `NativeDataError`, `FONT_FAMILY_MISMATCH`, with artifact, declared family, file and found family |
| The font reader exceeds its time limit | `CompilerError`, as for a compile that exceeds its limit |
| **Theme font** or a `font` token names an unavailable family | Notice with the existing codes `HTML_THEME_FONT_FALLBACK` and `DOCUMENT_THEME_FONT_FALLBACK`; generation continues |

The two notices and the four failures get readable texts in `app/authoring/diagnostic_text.py`; the notice text lists the available families.

### Catalog query

`app.application.catalog.describe` adds the member `fonts`: a list of `{family, files}` from the manifest. It does not read the files, so the command stays fast and works for a broken font.

### Remaining choices

- Whether the copies under `resources/theme-fonts/` are needed, or whether passing the captured directories is enough, depends on how the binding searches a directory. Slice 1 tries it; the observable behaviour (the scenario "Replace a family in a derived Theme") is the same either way.
- Where the captured files are on disk when `_payload` needs them read (the materializer's cache or a temporary directory) is established in slice 1.

## Hexagonal realization

### Plan output and Publish generation (Publishing)

- Driving adapter and application entry point: unchanged (`NativeProcessor` behind desktop Generate, the command line and the watcher).
- Domain rules and application implementation:
  - `app/authoring/styling.py`: `available_families`, `font_stack`; `theme_values(settings, tokens=(), families=None)`; the token type `font` in `token_value`.
  - `app/template_architecture/resolver.py`: `TemplateCompositionResolver.resolve` validates the shape of each declaration and returns `ResolvedComposition.font_declarations` in winning order.
  - `app/native_processor.py` (`_payload`): binds declarations to captured files, obtains the faces, builds the available families, and hands them to `prepared.resolver.theme(...)` and to the compile.
- Outbound ports and contract references: none added. The compiler boundary `app/compiler_process.py` is an existing port to the Typst binding and gains the operation `read_font_faces`.
- Driven adapters and external mappings: `app/compiler.py` (`font_faces`), `app/compiler_worker.py`, `app/template_architecture/catalog.py` (reads `fonts` into `ArtifactManifest.fonts`), `app/renderer/presentation.py`, `app/renderer/typst_renderer.py`, the Template files.
- Composition location and concrete bindings: `NativeProcessor` already owns the calls to `compile_bounded` and to both renderers; it passes the font data there. `app/logseq/target_snapshot.py`, which builds the `SettingsResolver`, is checked in slice 2: `SettingsResolver.theme` needs the available families, which exist only after the files were read.
- Source dependency direction: `app.native_processor` imports `app.compiler_process` and `app.authoring.styling` already. `app.authoring.styling` must not import the compiler; it receives faces as data. `npm run test:architecture` proves that no edge was added.
- Representative runtime and failure flow: Generate resolves the composition with the Theme `campus`. `_payload` finds both declared files in the captured resources and has them read in the worker. One file reports the family `Source Serif 4` under the declared name `Campus Sans`; `_payload` raises `FONT_FAMILY_MISMATCH` before a renderer runs, and the committed generation stays.
- Verification locations and commands: see "Verification strategy".

### Query the composition catalog (Publishing)

- Driving adapter and entry point: `app/cli/commands/catalog.py` (`show`) calls `app.application.catalog.describe`.
- Implementation: `describe` returns the manifest's `fonts`. No outbound port, no file reading.
- Verification: `tests/native/test_cli_catalog.py`.

## Delivery slices and risks

1. **Read font files.** `font_faces`, the worker request, `read_font_faces`, the cache; establish the two open facts named above and how a test reads the family that a PDF uses. Result: the four Source Sans Pro files are reported with family, weight and style through the bounded process.
2. **Declare and validate.** Manifest member, composition, binding to captured files, the four failures. Result: a wrong declaration stops generation with a readable message.
3. **Use in both outputs.** Availability, font stack, `@font-face` rules, Typst font, workspace directories, the two notices with their texts. Result: the scenarios of the first requirement hold.
4. **Suite Default.** Declarations, the heading font role, bundled copy, inventory and receipt. Result: the scenarios of the second requirement hold.
5. **Catalog query and documentation.**

Risks:
- **Repagination.** Only a Publication whose **Theme font** names Source Sans Pro changes, and it changes because the author asked for that family (`proposal.md`, "Compatibility").
- **Font loading and fitting on Slides.** A shipped family loads asynchronously like Source Sans Pro does today; `slide-content-fitting` repeats the fit when fonts finish loading. The content-fit tests are re-run, and one new browser test waits for `document.fonts.ready` before it measures.
- **Cost of reading.** Reading runs once per file content and app run. A Publication without declared fonts beyond Suite Default's four files adds one worker call to the first generation.
- **Rollback.** Removing the key `fonts` from the manifests restores today's behaviour, including the fallback for Source Sans Pro in the PDF.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/neutral-default-theme/spec.md` of this change | Merge two added requirements | `openspec/specs/neutral-default-theme/spec.md` | `openspec validate --all --strict` after the merge; integration only |
| `specs/command-line-automation/spec.md` of this change | Replace "Query the composition catalog", after `declare-theme-tokens` is merged | `openspec/specs/command-line-automation/spec.md` | Compare with the merged text of `declare-theme-tokens` first; integration only |
| Implementation map, "Template composition and neutral design" | Append: "A Template or Theme declares font families in its manifest; `NativeProcessor` has their files read through the compiler boundary and passes the available families to both renderers and to the compile." | `openspec/specs/suite-foundation/architecture/implementation-map.md` | Symbols exist as named; integration only |
| `apps/lecturer-app/MODULAR_TEMPLATES.md`, "Manifest fields" | Add `fonts` with one line | The same file | Apply; read the section |
| `template-modules/templates/suite-default/README.md`, "Customization entry points" | Add the declared family and `font-heading` | The same file | Apply; `scripts/builtin_inventory.py` |
| `user-doc/themes.md`, `user-doc/command-line.md` | See "User documentation plan" | The same files | Apply; `docs-check.py` |
| `todo.md`, entry A16 | Note the two wishes this change covers | The same file | Apply |

No model, glossary, ADR or contract file is mapped (`domain-model-changes.md`, `architectural-decisions.md`).

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Font reading through the bounded process; time limit | Native test, new `apps/lecturer-app/tests/native/test_theme_fonts.py`: the four Source Sans Pro files report one face each with the weights 400 and 600; a text file under a `.ttf` name reports none | Real Typst binding in the real worker process |
| Declaration failures and the scenario "Reject a file of another family" | The same file: Themes in a temporary catalog that declare the Template's own files under another name, a missing file, a bundled family's name | Real catalog, composition and `_payload`. The mismatch fixture needs no new font file. |
| Scenarios "Use a Theme's family in both outputs" and "Replace a family in a derived Theme", Document side | The same file: a temporary Template copy without font declarations and a Theme that ships the Source Sans Pro files in its own directory; assert the `#set text` line in `main.typ`, the files under `resources/theme-fonts/`, and that the compiled PDF uses the family | Real renderer and compiler. How the family of a PDF is read is established in slice 1; candidates are the warnings of `typst.compile_with_warnings` for an unknown family and the font names in the PDF. No new font file is added to the repository, so the tests use Source Sans Pro as the shipped family. |
| Scenarios "Name a family that is not shipped" and "Name a heading font that is not shipped" | The same file: both notices with the requested family and the list of available ones; `test_diagnostic_text.py` for their texts | Real settings resolution and renderers |
| Presentation side of both requirements, and "Present on a machine without the font" | Browser test, new `tests/e2e/production-specs/theme-fonts.spec.mjs`, against decks from a new fixture script `scripts/theme_fonts_fixture.py`: after `document.fonts.ready`, the computed family of a paragraph and of a Slide title, `document.fonts.check` for the family, and that every `@font-face` source resolves inside the deck's folder | Real Template, renderer and runtime in Chromium. The test host may have Source Sans Pro installed, so the computed family alone proves nothing; the test asserts the source URL of the loaded face. |
| "Show a character that the family lacks" | Native: the font stack in the HTML and in `main.typ` ends with DejaVu Sans. Browser: the arrow's glyph has a non-zero width and is not the missing-glyph box of the family | The PDF side is asserted in the Typst source only |
| Scenario "Keep both defaults" and existing look | `suite-default-look.spec.mjs`, `neutral-theme.spec.mjs`, `content-fit.spec.mjs`, `test_neutral_theme.py`, `test_document_renderer.py` | Must pass without a change to their expectations |
| `catalog show` | `tests/native/test_cli_catalog.py` | Real command-line adapter |
| Bundled copy equals the source | `python3 scripts/builtin_inventory.py`; `test_neutral_theme.py` after `proof_templates.py --template suite-default` and `vendor_qualifications.py` | Real Template, renderer and compiler |
| Source dependencies | `npm run test:architecture`, including its negative controls | `app.authoring` must stay free of the compiler |
| Documentation | `./scripts/book.sh build`, `docs-check.py --source-only`, `docs-check.py`; the manifest example of the Themes page is the Theme of one native test | Links and rendering; whole-page reading |

Not covered: a real second font family. Every test uses Source Sans Pro as the shipped family, because the repository holds no other licensed font file. The lecturer tries one branded Theme outside the repository before the change is closed.

## arc42 views

No view changes (`impact.md`, "arc42 impact").

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Author who sets **Theme font**; knows the ribbon, not the catalog | `user-doc/themes.md`, "Change colors through a Design profile", the paragraph on supported font families | Replace the paragraph: which families are available, that Source Sans Pro works in both outputs, that the notice for an unknown family lists the available ones, and `catalog show` as the way to look them up | Read against a generated notice |
| Maintainer who ships fonts with a Theme | The same page, "Select an independent theme" | Extend the example by `fonts`, the files in `include-paths` and `font-heading`; state `.ttf` and `.otf`, one face per file; put the licence warning directly at the key | The example is the fixture of a native test |
| Maintainer of a template copy | The same page, "Customize a template copy" | Manifest row: `fonts` | Whole-section reading |
| Maintainer who looks up fonts | `user-doc/command-line.md`, the `catalog show` passage | One sentence: the command lists font families | Run the command once |
| Any reader of the Themes page | The whole page and the title of the Design profile section | Review title, length and order; keep the old anchor reachable if the title changes | Review signal, no gate |
