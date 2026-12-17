# Proposal: improve-pdf-readability

## Why and outcome

The PDF of Suite Default sets its text in DejaVu Sans at 10 pt, on A4 with margins of 18 mm, justified. On 2026-12-14 the lecturer compared four sample pages of the same handout text (`output/pdf-font-samples/`, not tracked):
- A: today's setting;
- B: Source Sans Pro at 11 pt with margins of 25 mm;
- C: Source Sans Pro at 11 pt in two columns;
- D: DejaVu Sans in two columns.

The lecturer preferred B and C "for the overall effect, spacing and margins", and also found the font better. The change `ship-fonts-with-themes` deliberately kept DejaVu Sans as the PDF's default and named this change as the place for the new look.

Outcome:
- The PDF of Suite Default is set in Source Sans 3 at 11 pt, with margins of 25 mm and the spacing of variant B. Source Sans 3 is the successor of Source Sans Pro and has a real bold, which the Source Sans Pro files in the repository lack.
- Two columns stay an author's choice through the existing Document columns setting, and look like variant C.
- The font, the text size and the page margin become the first Document tokens of Suite Default, so that a Theme can adjust them without a stylesheet.

## Scope and acceptance

In scope:
- three Document tokens of Suite Default: `document-font`, `document-text-size`, `document-page-margin`;
- the font files of Source Sans 3 in Suite Default, declared as a family;
- the paragraph and heading spacing of Suite Default's Document, fixed after a sample review;
- the user guide and the Template's README.

Acceptance examples are the scenarios in `specs/neutral-default-theme/spec.md` of this change.

Not in scope:
- **The Slides.** They keep Source Sans Pro. The two families look almost alike on a screen; moving the Slides is a separate decision because it changes their fitting.
- **The PDF without a Template.** The app's own Document setting, used when no Template is selected, stays DejaVu Sans at 10 pt.
- **The title block, the running header and code.** The title block keeps its sizes; code keeps DejaVu Sans Mono.
- **Two columns as the default.** Code, tables, images and formulas need the page width; the lecturer's sample C is reached with the existing setting.
- **Local Template copies.** They keep their look until their owner adopts the new shell.

Compatibility:
- Every PDF made with Suite Default looks different and is longer: 11 pt text and wider margins put fewer words on a page. Page references in printed material change.
- A Theme that sets the field **Theme font** keeps its font in the PDF, because the field wins over the token.
- A Theme that changes the margin through a page module (`page-module`) keeps it, because the module is applied after the Template's setting.

## Owning contexts and architecture

Publishing owns the Template, its Document shell and its tokens. No authoring field, contract revision or port is added: the values are Theme tokens (ADR-suite-018), not settings an author chooses per Publication. The work follows the implementation map, section "Template composition and neutral design".

The change builds on `declare-theme-tokens` (Document tokens) and on `ship-fonts-with-themes` (font declarations and the token type `font`). It is applied after both.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `neutral-default-theme`: one added requirement, "Set the Document of Suite Default for reading", and one modified requirement, "Offer Source Sans Pro and a heading font in Suite Default" of `ship-fonts-with-themes`, whose default for the PDF this change replaces.

## Decisions and risks

- **Source Sans 3 at 11 pt with margins of 25 mm (decided by the lecturer on 2026-12-14, from variant B).**
- **Two columns stay optional (proposed).** See "Not in scope".
- **Font, size and margin as tokens, spacing as a Template value (proposed).** A Theme needs the three values to fit its own house style. Spacing follows the text size and is not a separate token.
- **Margin of 25 mm (decided by the lecturer on 2026-12-15).** At 11 pt on a 160 mm text width Source Sans 3 sets about 98 characters per line (computed on 2026-12-14 from the average character width of Source Sans Pro). Typographic guidance names 45 to 75. Margins of 35 mm give about 86. The lecturer compared B with a variant with 30 mm side margins and chose 25 mm.
- **Justified paragraphs, left-aligned lists (decided by the lecturer on 2026-12-15).** "It depends on the text": paragraphs, such as notes, are justified; bullet lists are left-aligned. Numbered lists, tables and headings follow the lists, because narrow or short lines leave wide gaps when they are justified.
- **Downloading the font (approved by the lecturer on 2026-12-15).** Source Sans 3 is published by Adobe under the SIL Open Font License 1.1. Source, file names and SHA-256 digests are recorded in `verification.md`.
- **Risk: bundle size.** Four TTF files add 1.5 MB to the Template and the app's bundle, and to every generation that uses it.
- **Risk: tests that measure the PDF.** Page counts and positions in existing Document tests change with Suite Default; those expectations are updated, and the change names each.
- **Sequencing.** Apply starts after `declare-theme-tokens` and `ship-fonts-with-themes` are applied and the work of `refresh-suite-default-slides` is committed.
