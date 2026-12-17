# Proposal: ship-fonts-with-themes

## Why and outcome

A Publication can name a font with **Theme font**, but only two families work: DejaVu Sans and DejaVu Sans Mono, which the Lecturer app bundles. Any other name falls back to DejaVu Sans in both outputs with a notice. The Slides of Suite Default use Source Sans Pro from the Template's own files, and the PDF cannot use that family at all, so the two outputs of one Publication never share a font unless it is DejaVu. A heading font does not exist.

`todo.md`, entry A16 (2026-12-13), lists "a font for the PDF other than DejaVu" and "a heading font of its own". On 2026-12-14 the lecturer stated that fonts belong to the Theme and asked how anyone knows which fonts are available.

Outcome: a Template or a Theme ships font files and declares their family in its manifest. **Theme font** then accepts every family that the selected Template and Theme chain declare, in the Presentation and in the PDF. The files travel with each output, so the result does not depend on the fonts of any machine. Suite Default declares its Source Sans Pro files, which makes that family available to the PDF without a new file, and offers a heading font for Slides as a Theme token. `catalog show` lists the families an artifact ships, and the notice for an unknown family lists the families that are available.

## Scope and acceptance

In scope:
- the declaration of font families and their files in a Template manifest and a Theme manifest;
- the check that each declared file is a font of the declared family;
- the use of an available family by **Theme font** in both outputs, with DejaVu Sans for characters the family lacks;
- the Theme token type `font`, and the token `font-heading` of Suite Default for the Presentation;
- the declaration of Source Sans Pro by Suite Default;
- a readable notice for an unavailable family that lists the available ones;
- `catalog show` for the font families of a Template and a Theme;
- the user guide's Themes and command-line pages, the Template's README and `apps/lecturer-app/MODULAR_TEMPLATES.md`.

Acceptance examples are the scenarios in `specs/neutral-default-theme/spec.md` and `specs/command-line-automation/spec.md` of this change.

Not in scope:
- **Fonts of the machine.** A family that is installed on the author's computer but not shipped stays unavailable. The baseline requires that a generation carries everything it needs ("Ship a captured and compatible resource closure").
- **A changed default.** Without a **Theme font** the Slides keep Source Sans Pro and the PDF keeps DejaVu Sans in this change. On 2026-12-14 the lecturer compared four sample pages (`output/pdf-font-samples/`, not tracked) and preferred Source Sans at 11 pt with wider margins (variant B) and in two columns (variant C), for the font and for the overall spacing. That change of the PDF's look — default family, text size, margins and spacing — is the separate change `improve-pdf-readability`, which builds on this one, because it repaginates every existing PDF and needs a review of the whole page, not only the font.
- **A heading font in the PDF of Suite Default.** The look of the PDF was not reviewed, and its title block and headings are drawn by the renderer. A Theme can already style PDF headings with its heading module, which can now name a shipped family.
- **The code font.** Code keeps DejaVu Sans Mono in both outputs.
- **New font files in the public catalog.** No file is added; Suite Default declares the four files it already ships.
- **Fields in Logseq and the Lecturer plugin.** **Theme font** stays a free text field. The plugin cannot know the app's catalog; the available families are listed by the app.
- **Font collections and variable fonts.** A declared file must hold exactly one static face.
- **Local Themes outside this repository.** None is converted.

Compatibility:
- A Publication without **Theme font**, and one that names DejaVu Sans or DejaVu Sans Mono, renders as before.
- A Publication that names Source Sans Pro today gets DejaVu Sans with a notice in both outputs. After this change it gets Source Sans Pro in both, and its PDF is repaginated.
- A Publication that names any other unavailable family keeps the fallback. The notice keeps its code and gets a text of its own.
- The manifests of existing Templates and Themes stay valid; the key `fonts` is new and optional.

## Owning contexts and architecture

The change belongs to Publishing. Template composition reads the declarations; the existing boundary to the Typst compiler (`apps/lecturer-app/app/compiler.py`, `compiler_process.py`) reads the faces of a font file and receives the font directories of a generation; the two renderers write the family into the outputs. The work follows the bindings of the implementation map, section "Template composition and neutral design". No port is added. Authoring is not affected.

The change builds on `declare-theme-tokens`: the heading font is a Theme token (ADR-suite-018), and `catalog show` already reports tokens there.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `neutral-default-theme`: two added requirements, "Use the font families that a Template or Theme ships" and "Offer Source Sans Pro and a heading font in Suite Default".
- `command-line-automation`: the requirement "Query the composition catalog" additionally reports font families with `catalog show`. The delta carries the text of `declare-theme-tokens` for the same requirement.

## Decisions and risks

- **Shipped fonts only (accepted by the lecturer in the review of 2026-12-14).** A family is available when a file of the selected Template or Theme chain provides it, or when the app bundles it. This keeps an output reproducible on another machine. It applies the existing closure requirement; no new decision record is needed (`architectural-decisions.md`).
- **The PDF compiler decides what a font file is (accepted by the lecturer in the review of 2026-12-14).** Family, weight and style of each file are read with the font reader of the Typst binding (`typst.Fonts`, tried on 2026-12-14 with the Template's four files). The Slides get their `@font-face` rules from the same reading, so both outputs agree on a file's family and weight, and no weight has to be written into a manifest.
- **An unavailable family stays a notice, not a failure (accepted by the lecturer in the review of 2026-12-14).** A font name is typed by hand in Logseq. A misspelling should not stop a lecture's export. A wrong declaration in a manifest does stop it, like a missing Theme resource.
- **Heading font as a token for Slides only (accepted by the lecturer in the review of 2026-12-14).** See "Not in scope". The PDF's headings are part of the separate PDF readability change.
- **Risk: licences.** A shipped font is copied into every generated Presentation and embedded in every PDF. Whether a font's licence allows that is the Theme author's responsibility; the user guide says so where the manifest key is explained. Source Sans Pro is under the SIL Open Font License, and its licence file is already part of the Template.
- **Risk: reading untrusted font files.** A broken file could stall the font reader. The reading runs in the existing bounded compiler process, with its time limit.
- **Risk: a family with few faces.** Source Sans Pro ships regular and semibold, each upright and italic. Bold text then uses the semibold face. The PDF compiler and the browser both choose the nearest weight.
- **Sequencing.** Apply starts after `declare-theme-tokens` is applied. At integration `declare-theme-tokens` is merged first, because this change replaces the same command-line requirement with a text that includes its additions.
