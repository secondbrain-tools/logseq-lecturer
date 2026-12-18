# Suite Default

A neutral native presentation and document template derived from standard-vscode.
It retains the layout system without institutional decoration. Both output types
are supported. The suite's user book contains the theme selection/customization
procedure in its Themes chapter.

## Reusing this template

The original Suite Default template files use the MIT License. Keep
[the template license and third-party notices](template/LICENSE) with copies.
The fonts, Reveal theme and Tabler icons retain their own terms. Your lesson
content is outside the template license.

## Customization entry points

- The bundled `default` Theme owns the shared neutral palette. A derived Theme
  can set `theme_accent`, `theme_text`, `theme_background` and other supported
  theme fields in its own manifest. Explicit Design profile values take priority.
- `manifest.yaml`, `authoring-defaults`: `date_format: numeric` writes the date as
  `14.12.2026` on Slides and in the PDF unless a Publication or Design profile
  chooses another **Date format**; `presentation.html` prints `metadata.date` as given.
- `manifest.yaml`, `authoring-defaults`: `footer_left`, `footer_center` and
  `footer_right` set the footer to `{date}`, `{title}` and `{slide} / {slides}`
  unless a Publication or Design profile sets its own **Footer** texts;
  `template/layout.js` shows the texts of the current Slide in the deck footer.
- `manifest.yaml`, `theme-tokens`: the Theme tokens a Theme may set under `tokens`
  in its manifest, for the Presentation: `slide-text-size` (length, default 36px),
  `slide-inset` (length, default 56px) and `accent-secondary` (colour, no default;
  the accent is used while it is unset). The bundled `default` Theme sets
  `accent-secondary` to `#b5541c`. A Design profile's Theme extensions can replace
  a token. The stylesheets read them as `--pub-token-<name>`. The token
  `font-heading` (font, no default) sets the family of Slide titles and headings
  (`--suite-heading-font` in `template/theme.css`); without it they use the family
  of body text.
- `manifest.yaml`, `theme-tokens`: `logo-title`, `logo-title-dark`, `logo-corner` and
  `logo-corner-dark` (images, no default) are the logo slots; `logo-corner-height`
  (length, default 40px) is the height of the corner logo. `presentation.html` prints
  `slide.logo` beside the Slide title in `.suite-title-row`;
  `template/native-adapter.css` places it.
- `manifest.yaml`, `slide-variants`: the Template shows `standard` and `inverse`
  Slides. The tokens `inverse-background`, `inverse-text` and `inverse-accent`
  (colours, no default) set the colours of an inverse Slide; while they are unset,
  `template/theme.css` derives them from the Theme's text, background and accent.
  Use the colour roles `--suite-*` in further rules, because only they follow the
  variant. `template/layout.js` gives the footer, the edge decoration and the area
  around the Slide the variant of the current Slide.
- `manifest.yaml`, `fonts`: the family `Source Sans Pro` with its four `.ttf` files,
  so that **Theme font** can name it for the PDF as well, and `Source Sans 3`, the
  family of the PDF.
- `template/theme.css`: presentation roles, first/nested list styles, optional
  heading marker and optional title background; the body text size of a Slide
  (`--r-main-font-size`, read from the token `slide-text-size`), the second accent
  (`--suite-accent-secondary`, read from `accent-secondary`), the Slide title size
  relative to it (`--suite-title-size`), and the defaults for the Theme's spacing
  and radius (`--pub-spacing`, `--pub-radius`). Those two defaults are in `em`, so
  they follow the size of the text they apply to; a Theme or Design profile value
  replaces them.
- `template/layout.css`: the inset of a Slide's content on the canvas (`--pad` for
  the sides, read from the token `slide-inset`; `--pad-top` and `--pad-bottom`
  keep their proportion to it) and the footer text size
  (`--footer-font-size`). The footer and the slide number scale with the displayed
  Slide and start at the side inset; `--pad-left` and `--footer-dist` of earlier
  versions have no effect.
- `manifest.yaml`, `theme-tokens`: `document-font` (font, default Source Sans 3),
  `document-text-size` (length, default 11pt) and `document-page-margin` (length,
  default 25mm) set the text of the PDF. The app applies them after the shell
  `presentation.typ`; **Theme font** replaces `document-font`. The files of Source
  Sans 3 (release 3.052R, SIL Open Font License 1.1) lie in
  `template/fonts/source-sans-3` with their licence `OFL.txt`.
- `theme.typ`: list markers, optional heading prefix, and the distances between
  lines, paragraphs, headings and text columns of the PDF; `suite-page-margin`
  applies only where the token `document-page-margin` is not declared.
- `presentation.typ`: the running header and the alignment: paragraphs are
  justified; lists, tables and headings are left-aligned.

For square presentation bullets set `--suite-list-style: square`. For a document
variant use `suite-list-marker = ([▪], [▫])`. These are template-file options;
existing graph bullet fields still control visibility rather than marker shape.

To add a title background, copy an asset to `template/cover.jpg`, add that exact
path to manifest `include-paths`, and set `--suite-title-background:
url("cover.jpg")`. Authored slide backgrounds take priority. Adjust text colors
for contrast against your chosen image.

Customize a copy under a new exact ID in your configured custom catalog. Keep all
runtime files in include-paths. Do not edit installed/generated builtin copies:
regeneration or upgrades replace them. A captured generation retains its original
bytes; regenerate the publication to see a changed theme. Runtime resources must
not reference the source worktree or a sibling template.
