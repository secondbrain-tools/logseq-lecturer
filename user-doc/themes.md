# Themes

## Choose a starting design

`suite-default` is the neutral starting template for presentations and documents.
It uses a plain light background, dark text, a deep teal-blue accent and
ordinary list markers. On Slides the title is the largest text and keeps the
capitalization you wrote; the chapter heading above it is a small accent line in
capitals. Cards and callouts have rounded corners, and a coloured symbol sits beside the first line of content in Slides and PDFs.
Neutral leaves the line unmarked. The accessible name identifies the Tone. Any heading you write remains visible. The template provides shared layouts, table styles, semantic
tones and chapter headings.

You can leave the template selection unset with fresh Lecturer settings.
The Lecturer app resolves a template before generating output. An explicit output
request, lecture selection, Design profile or preset can supply that template;
otherwise Lecturer uses its configured `templates.default-template`.
Existing explicit selections retain their precedence.

Upgrading does not rewrite saved explicit defaults. If your configuration still
sets `standard-vscode`, select `suite-default` explicitly or change
`templates.default-template` in the Lecturer app's configuration. The
built-in catalog or one of your template folders must contain the selected template
and its dependencies; an unknown ID is an error. For configuration problems, use the Configuration recovery section in the
User guide, available from the book navigation.

## Choose a Theme in the Lecturer app

In the Lecturer app, choose a Reveal Theme as the **Slides theme** and a
Typst PDF Theme as the **PDF theme** under **Look** on the Publish tab. Each
list shows Themes that support its output. Use **App preset** to choose a
bundle of apps, plugins and runtimes. Enable the local catalog to see its entries.
The `esslingen-presentation` Theme supplies Banner styling in Reveal.
The local LLM Explainer and ANN Demonstrator presets make their demos
available to [App Component blocks](app-components.md).

Choose `legacy-typst-headings` as the **PDF theme** for the former
Standard Vscode heading style. The PDF uses larger chapter headings with a thick
red rule and section headings with a thin blue-gray rule.

For a combined export, select `esslingen-presentation` as the Slides theme and
`hs-esslingen` as the PDF theme. When the chosen Slides theme also supports the
PDF, turn on **Use the same theme for the PDF** to apply it to both outputs; the
PDF theme list is then locked to that Theme. Turning the option off returns the
PDF theme to the Logseq selection.

Choose **From Logseq (default)** in any list to use the native value for that
field. **Reset to Logseq** clears both Theme overrides and the App preset
override. These choices also apply to **Auto-generate on change**. Open
**Advanced** to choose a different Slides or PDF template for an output.
If the inherited Logseq Theme only supports one target, choose a compatible
desktop override for the other target before exporting both together.

### Choose a Zukunftsspender presentation design

Enable the app-local catalog at `apps/lecturer-app/template-modules/` alongside
the catalog that supplies `suite-default`. As the **Slides theme** under
**Look**, choose one of these Theme IDs.

| Theme ID | Appearance |
| --- | --- |
| `zukunftsspender-presentation` | A pale background and deep teal headings inspired by the website palette. |
| `zukunftsspender-presentation-seal` | Cream background, burgundy headings and the round seal in the top-right corner. |
| `zukunftsspender-presentation-toucan` | Ivory background, olive headings and the toucan artwork in the top-right corner. |

The two branded designs show their artwork on Title Slides and on slides
with decoration enabled. For a combined export, choose `zukunftsspender`
as the **PDF theme** to use the separate Typst PDF design.

## Number headings in a PDF

In the Logseq lecture ribbon, open **Document → Headings** and set
**Numbering**. Choose **Chapters only** for `1`, `2`, or **Chapters + sections**
for `1`, `1.1`, `2`, `2.1`. Choose **None** to turn numbering off. An unset
lecture value follows the Design profile when set, and otherwise defaults
to no numbering.

Under **Contents → Document table of contents**, set **Depth** to `1` for a chapter-only
table of contents or `2` to also list sections under chapters. The PDF contents
uses the same numbers as the headings. The separate **Chapter numbering**
control under **Contents** applies to presentations.

## Set text columns and wide elements in a PDF

A PDF prints its text in one column, or in two columns that the reader follows
from the left to the right. In the Logseq lecture ribbon, open
**Document → Page and columns** and set **Columns** to `2` for two text columns.
The title of the lecture stands above both. These columns are the text
columns of the page. The tracks of a layout are set separately, with
**Layout**.

A wide table, a layout with several tracks or a large figure often needs the
whole width of the page. Select the element, open its **More** tab and use
**Page flow**:

- **Span columns** prints the element across both text columns. For a figure
  with a caption, **Across document columns** in the caption settings does the
  same.
- **Columns** with the value `1` on a Slide or a Group prints that element and
  everything inside it in one column across the page. The value `2` does the
  opposite in a PDF with one text column: only this element is printed in two
  columns.
- **Column break before** starts the next text column with the element.
- **Page break before** starts a new page with the element.

An element across the columns stands where the outline has it. The text columns
end above it and continue below it on the same page; it starts no new page. The
text directly above it is divided between both columns, so that both end at
about the same height.

Three limits apply:

- The text above the element is divided only when it fits on the rest of its
  page. A longer text fills the left column first, continues in the right
  column and on the next page, and the element follows where the text ends. The
  right column can then stay partly empty above the element. Set **Page break
  before** on the first element of that text if it fits on one page: it is then
  divided on the new page.
- In a PDF with several elements across the columns, the app decides from an
  earlier layout of the pages whether a text fits on the rest of its page, and
  it corrects that decision twice at most. A text that would fit can therefore
  stay undivided, or a divided text can start on the next page and leave the
  rest of its page empty. This happens more often the more such elements follow
  each other. The order of the content is not affected. **Page break before** on
  the first element of a text gives that text a fixed starting point.
- Inside a table cell an element keeps the width of its cell. A layout with
  tracks, a list with bullets and a framed element such as a card are printed
  as plain flow when an element inside them has **Span columns**, a **Columns**
  value, a page break or a column break: the children then follow one below the
  other. The app reports this as a notice that names the element.

A text that contains a **Column break before** is not divided: its columns end
where you set the break.

## Change colors through a Design profile

Use the existing Design profile referenced by the lecture. Its theme fields
can override the template palette without changing template files. For example,
set Theme accent to `#245b78`, Theme text to `#20252b` and Theme background to
`#fafafa`, then generate a new output. The presentation and document use the
resolved palette in their applicable headings, text, surfaces and table styles.

Theme font, spacing, radius and semantic-tone fields use the existing supported
values. Without a **Theme spacing**, the distances on a Slide follow its text
size: a block with a smaller **Font scale** also gets smaller gaps and padding.
A spacing or radius that you set is used as it is, on Slides and in the PDF. Semantic tones such as information, warning and danger remain distinct
from the main accent. In a Design profile, change the individual Tone colours to match your palette. A Theme without a value for a Tone uses its default colour. The shape stays the same even when two colours match. For example, Warning uses a triangle and Danger uses an octagon. The editor uses its own light and dark colours so that you can recognise the same symbols while editing both outputs.

**Theme font** accepts a family that is shipped with the output: the bundled
`DejaVu Sans` and `DejaVu Sans Mono`, Suite Default's `Source Sans Pro` and
`Source Sans 3`, and any
family that the selected Theme ships. For example, `Source Sans Pro` sets the
PDF in the same family as the Slides. A family that is only installed on your
computer is not used, because the Slides and the PDF must look the same
elsewhere; the output then uses DejaVu Sans, and a notice names the family and
lists the available ones. `logseq-lecturer catalog show` on the
[command line](command-line.md) lists the families that a Template or Theme
ships. Without **Theme font**, the Slides use Source Sans Pro and the PDF uses
Source Sans 3, its successor with a real bold.

**Theme extensions** can also replace a Theme token of the selected Template
for the Lectures of one Design profile. For example, the value
`{"slide-text-size": "30px"}` sets the body text of Suite Default's Slides to
30 px. A value of the wrong type stops generation with a message that names the
token and the field; a key that is not a token stays available as data for a
Theme's own files.

Removing a profile override follows the existing defaults again. Theme changes
appear in a newly generated output; they do not restyle a previously committed
generation. Explicit content backgrounds and target-specific bullet visibility
settings remain effective.

## Select an independent theme

Suite Default supplies the layout for Reveal and Typst. The bundled `default`
Theme supplies the neutral colors. A local theme can inherit from it and set
its own values and cover assets. Add the folder of your catalog in
**Settings › Templates**; Lecturer searches it together with its built-in catalog.

Turn on **Use only custom directories** there to leave the built-in catalog out.
The box is available once your folders together contain at least one template and
one theme, because each output needs both. The built-in templates, themes, apps
and plugins are then missing from the lists under **Look**. A Lecture that
still needs one of them is not generated, and the problem names it, for example
`The template "suite-default" was not found.`

An ID may exist only once. If your folder holds a copy that kept a built-in ID,
give the copy another ID, or use only custom directories.

For example, save this as `themes/campus/manifest.yaml` under your custom catalog
root. Place `cover.svg` next to the manifest.

```yaml
id: campus
type: theme
extends: default
appearance-interface: suite-appearance-v1
authoring-defaults:
  theme_accent: '#245b78'
  theme_font: DejaVu Sans Mono
include-paths: [cover.svg]
resources:
  presentation-cover: cover.svg
  document-cover: cover.svg
tokens:
  slide-text-size: 34px
  accent-secondary: '#c8102e'
```

Set **Theme ID** to `campus` on a Lecture or its Design profile in Logseq.
For a one-off run, use `logseq-lecturer generate Intro --theme campus` on the [command line](command-line.md). Shared appearance values
inherit from `default`. The presentation uses its cover on title slides with
no authored background. The document places its cover in the title block.

### Set Theme tokens

Under `tokens`, a Theme sets the Theme tokens that the selected Template
declares. Suite Default declares these. The three `document-` tokens apply to the
PDF, all others to the Presentation:

| Token | Type | Default | Effect |
| --- | --- | --- | --- |
| `font-heading` | font | none | Family of Slide titles, chapter headings and content headings. Without a value they use the family of body text. |
| `slide-text-size` | length | `36px` | Body text on the 1600 × 900 Slide; titles, distances and Card padding follow it. |
| `slide-inset` | length | `56px` | Distance between the left and right edge of a Slide and its content; top and bottom keep their proportion, and the footer starts at the same place. |
| `accent-secondary` | color | none | The short rule of a Plain Title Slide, the highlighted current entry of a contents list and the optional heading marker. Without a value they use the accent. |
| `inverse-background` | color | none | Background of an inverse Slide. Without a value it is the Theme's text colour. |
| `inverse-text` | color | none | Text colour of an inverse Slide. Without a value it is the Theme's background colour. |
| `inverse-accent` | color | none | Accent, links and second accent of an inverse Slide. Without a value they are the standard accents, mixed with the inverse text colour. |
| `logo-title`, `logo-title-dark` | image | none | Logo of a Title Slide, and of a dark one. See [Ship a logo with a Theme](#ship-a-logo-with-a-theme). |
| `logo-corner`, `logo-corner-dark` | image | none | Logo at the top right of every other Slide, and of a dark one. |
| `logo-corner-height` | length | `40px` | Height of the corner logo; its width follows the proportions of the image. |
| `document-font` | font | `Source Sans 3` | Family of the PDF's text and headings. The field **Theme font** is used instead when it is set. Code stays in DejaVu Sans Mono. |
| `document-text-size` | length | `11pt` | Body text of the PDF; headings, line distance and paragraph distance follow it. The title block keeps its sizes. |
| `document-page-margin` | length | `25mm` | Distance between the four edges of a PDF page and its text. |

For example, a Theme whose handouts need more text on a page sets smaller text
and narrower margins:

```yaml
tokens:
  document-text-size: 10pt
  document-page-margin: 20mm
```

The bundled `default` Theme sets `accent-secondary` to `#b5541c`, a burnt
orange beside its blue accent. A Theme that extends `default` and changes
**Theme accent** should set `accent-secondary` as well, so that the two colours
fit together.

Every Theme has inverse Slides without setting anything. A Theme with the colours
of an institution can set its own, for example dark blue with yellow links:

```yaml
tokens:
  inverse-background: '#00305e'
  inverse-accent: '#ffd200'
```

A Theme that sets colours in a stylesheet of its own addresses an inverse Slide
with `[data-slide-variant="inverse"]`. Formulas turn light by the Theme's colour
fields and tokens only, so set colours there where you can.

A name that the Template does not declare is ignored, and the Lecturer app shows a
warning that names the Theme, the token and the Template. A value of the wrong
type stops generation with a message that names the Theme and the token. Run
`logseq-lecturer catalog show suite-default` on the [command line](command-line.md)
to list the tokens of a Template, and `logseq-lecturer catalog show campus` to
list the tokens a Theme sets itself.

### Ship a logo with a Theme

Copy the logo files into the folder of the Theme, list them in `include-paths`, and
name them under `tokens`. Added to the example above:

```yaml
include-paths: [cover.svg, logos/mark.svg, logos/mark-white.svg]
tokens:
  slide-text-size: 34px
  accent-secondary: '#c8102e'
  logo-corner: logos/mark.svg
  logo-corner-dark: logos/mark-white.svg
```

Every Slide except the Title Slide then shows the mark at the top right beside its
title. Dark Slides, such as inverse ones, show the white mark; without
`logo-corner-dark` they show the same mark. A logo is an SVG, PNG or JPEG file.
Generation stops with a message that names the Theme, the token and the file if the
file is missing from `include-paths`, does not exist or is no such image.

The resources `presentation-logo` and `document-logo` keep working: the first is the
logo of the Title Slide while `logo-title` is unset, the second the logo of the PDF.
A [Logo block of the Design profile](defaults.md#put-a-logo-on-the-slides) replaces
all of them. A logo cannot be set in **Theme extensions**.

### Ship a font family with a Theme

A Theme can ship a font family. Copy the font files next to the manifest,
list them in `include-paths`, and declare the family under `fonts`. Added to
the example above:

```yaml
include-paths: [cover.svg, fonts/CampusSans-Regular.ttf, fonts/CampusSans-Bold.ttf, fonts/OFL.txt]
fonts:
  Campus Sans: [fonts/CampusSans-Regular.ttf, fonts/CampusSans-Bold.ttf]
```

Ship a font only if its licence allows you to pass it on with your slides and
PDFs; open-source licences such as the SIL Open Font License do, and they ask
you to include the licence file. Each file must be a `.ttf` or `.otf` file with
exactly one face; its weight and style are read from the file. The family name
must be the one stored in the files, otherwise generation stops with a message
that names both. A Theme's family replaces a family of the same name from its
Base theme or the Template. Set **Theme font** to `Campus Sans` for body text,
or add `font-heading: Campus Sans` under `tokens` for the titles and headings of
Slides only.

## Migrate a local PDF design

Add the app-local catalog at `apps/lecturer-app/template-modules/` alongside
the public catalog. In the Design profile, set **Template ID** to
`suite-default` and **Theme ID** to the matching local design. The existing
PDF designs are `hs-esslingen`, `standard`, `zukunftsspender`, and
`standard-vscode`. They share Suite Default's Typst entrypoint and are
document-only Themes. Select **Document** for the lecture's outputs when
using one of these Themes.

Check for a direct template or Theme override on the lecture. Update
or clear it so the Design profile takes effect. If the lecture uses a
preset, keep it if you still need its apps or plugins. An explicit Template ID
in the Design profile takes priority over the preset's Template.

Select `standard-vscode` as the Theme for the dotted notes area. Set
**Document columns** to two on the lecture for a two-column body with
the lecture title above both columns. The running header starts on page
two. Export the document and check the title, body columns and notes area.

Remove old Template IDs from lectures, Design profiles, and the Lecturer app
defaults. A removed ID produces an unknown-artifact diagnostic. The project
App Presets continue to supply their declared apps, plugins and runtimes.
Select the Theme separately in the Design profile or under **Look** in the
Lecturer app.

## Style Title Slides and presentation edges

With Suite Default, set **Title slide style** to **Plain** or **Banner** in
the appearance controls of a Title Slide. Clear the local value to inherit
the Design profile choice, the selected Theme's default, or Plain in that
order. Both variants show the same slide content and metadata: the title as
the largest text, the subtitle below it in regular weight, and the date and
author as the smallest lines. Plain places them on the slide background under a
short accent line. Banner places them on an accent-coloured band at the lower
left. An authored background takes priority over a Theme cover.

The local `esslingen-presentation` Theme provides a title photo, Banner
by default, and right and bottom rails. Standard slides use red main
headings, vertical-stroke bullets and dashes for nested bullets. Add the
app-local catalog alongside the public catalog, then select its Theme ID in a
Design profile. Use the
existing **Hide decoration** field to suppress the edges on an individual
slide. Title and bare slides also leave the edges hidden. Footer visibility
can be changed independently on a standard slide.

Use **Slide layout** and **Table view** for the arrangement and semantics of
the content. The local Theme demonstrates how an existing column layout and
Band table can keep their established behavior while using Theme styling.

## Customize a template copy

This section is for maintainers editing template files. Marker shape and heading
decoration are template settings; graph bullet fields control whether bullets
are visible.

In the Lecturer app Settings, choose **Copy template…**, enter `suite-default`,
choose a destination catalog, and enter an unused ID such as `my-template`.
Confirm that the directory is added and save Settings. Select the
new ID for a lecture. Lecturer app upgrades can change the bundled version.
Your copy remains editable, and its referenced Themes and plugins are resolved
from the selected catalog on the next export. Declare added runtime files in
the manifest's `include-paths`.

The customization entry points are:

| File | Purpose |
| --- | --- |
| `manifest.yaml`, `theme-tokens` | The Theme tokens that a Theme may set, each with its type, outputs and default. |
| `manifest.yaml`, `fonts` | The font families that the Template ships, each with its files from `include-paths`. |
| `manifest.yaml`, `authoring-defaults` | Template fallback fields for both outputs, among them the footer texts `footer_left`, `footer_center` and `footer_right`. The selected Theme can provide: `theme_accent`, `theme_text`, `theme_background`, and other supported theme defaults. |
| `template/theme.css` | Presentation color roles, first/nested marker styles, optional heading decoration and optional title background. Body text size of a Slide (`--r-main-font-size`, read from the token `slide-text-size`), the second accent (`--suite-accent-secondary`, read from `accent-secondary`), Slide title size (`--suite-title-size`), and the defaults for Theme spacing and radius (`--pub-spacing`, `--pub-radius`). |
| `template/layout.css` | Inset of a Slide's content (`--pad` for the sides, read from the token `slide-inset`; `--pad-top` and `--pad-bottom` derived from it) and the footer text size (`--footer-font-size`). The footer's left text starts at the side inset, its right text ends at the other one, and the footer scales with the Slide. |
| `theme.typ` | Document margins, first/nested list markers and optional heading prefix. |

For example, set `--suite-list-style: square` in `theme.css` to change first-level
presentation bullets. Set `--suite-nested-list-style: circle` for nested bullets.
Numbered lists retain their numbers; explicitly bullet-disabled blocks remain
unmarked. To use square document markers, set
`suite-list-marker = ([▪], [▫])` in `theme.typ`.

Headings start without a prefix. To add one in presentations, set
`--suite-heading-marker: "—"` and `--suite-heading-marker-gap: .5em`.
The document's separate `suite-heading-prefix` can be adjusted in `theme.typ`.

For an optional presentation title background, place `cover.jpg` inside the
template's `template` directory, add `template/cover.jpg` to manifest
`include-paths`, and set `--suite-title-background: url("cover.jpg")` in
`template/theme.css`. Check text contrast against your chosen image. An authored
slide background takes priority over this template decoration.

A copy made from an earlier version keeps its look; copy the template again to
start from the current one. A copy made before Theme tokens existed declares
none, so it ignores every token of a Theme and the Lecturer app shows a warning.
The bundled Theme `default` sets the token `accent-secondary`: to remove that
warning, add the entry `accent-secondary` of the current Suite Default's `theme-tokens` to the
copy's `manifest.yaml`. In such a copy `--pad-left` and `--footer-dist` still
work, because they belong to its own files.

A template offers logo slots by declaring the tokens `logo-title`, `logo-corner`
and their `-dark` forms with the type `image` under `theme-tokens`, as Suite Default
does. Its `presentation.html` receives the corner logo of a Slide as `slide.logo`, or
nothing, and prints it. A copy made before these tokens existed shows a logo on the
Title Slide only.

A template lists the variants of its Slides in `manifest.yaml` as
`slide-variants: [standard, inverse]`. A copy made before this entry existed has
none: it shows every Slide in the standard colours, and the Lecturer app reports a
Slide that asks for **Inverse**. Each Slide element carries its variant as
`data-slide-variant` (`standard` or `inverse`) and `data-slide-scheme`, which is
`dark` when the text is lighter than the background.

Publishing writes the date in the Lecture's **Date format** before a
template sees it, so `presentation.html` prints `{{ presentation.metadata.date }}`
as given; `presentation.metadata.dateIso` holds the ISO form for a template's own
use. A copy made before **Date format** existed still reformats the date with its
macro `display_date`. It shows the numeric and ISO forms as `14.12.2026` and the
other forms unchanged; to follow every format, replace `{{ display_date() }}` with
`{{ presentation.metadata.date }}`.

Publishing also fills the three footer texts of each Slide from the
Lecture's **Footer** fields, the Design profile, the template's
`authoring-defaults` (`footer_left`, `footer_center`, `footer_right`) and the
Lecturer app's defaults `{author}`, `{date}` and `{slide}`, in this order. A
template receives them three ways: `slide.footer` is the app's footer with the
three texts; `slide.footer_texts` holds them as `left`, `center` and `right`; and
each Slide element carries them as `data-footer-left`, `data-footer-center` and
`data-footer-right`, for a template that keeps one footer for the whole deck. A
copy made before the **Footer** fields existed keeps its own footer and ignores
them. To adopt them in such a copy:

1. Add the three defaults of the current Suite Default to `authoring-defaults`
   in `manifest.yaml`. Add `date_format: numeric` as well if it is missing;
   otherwise `{date}` shows the ISO form, such as `2026-12-14`.
2. Replace the copy's deck footer and its slide number element in
   `presentation.html` by the footer of the current Suite Default, which has one
   element each for left, center and right.
3. Replace `template/layout.js` and the footer rules of
   `template/native-adapter.css` by those of the current Suite Default. If
   `template/layout.css` does not define `--pad-bottom`, add
   `--pad-bottom: 72px;` beside `--pad`; without it the footer appears at the top
   of the Slide.

The Lecturer app does not test a customized template in advance.
Generate both output types after customization. Check title and dense content
slides, nested lists, tables and the document pages at their actual reading sizes.
A missing captured asset must be fixed in the catalog before regenerating;
referencing a sibling template or a source checkout is not a portable resource.
