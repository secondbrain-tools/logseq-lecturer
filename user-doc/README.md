# User guide

**Logseq Lecturer** combines the **Lecturer** plugin in Logseq and the **Logseq Lecturer** desktop application. Native DB graphs are required. The migration release is not yet qualified for publication.

## Install and connect

**Upgrading from Publication** — Back up the graph first. In Setup, keep the current prefix and choose **Review and update** (or **Review and install** on a new computer). Check that `ll.Publication` becomes `ll.Lecture` and `ll.PublicationGroup` becomes `ll.LectureGroup` before confirming. The prefix may differ in your graph. Leave **Reset custom tag names** off. If another tag already uses a target name, resolve that conflict in Logseq and review again. Setup renames the tags in place. Existing pages keep their titles, properties and references.

**Before upgrading an existing graph**, back it up and update the plugin and app together. Setup leaves old values in place. Stored Tip and Question Tones now appear in the output. Check retired inputs in the editor. For an old Block.Callout, choose an ordinary text Block with View **Callout** and set its Tone explicitly. Replace Block.Question and Block.Exercise with ordinary Blocks using **Question** and **Exercise**. A retired Question View does not set a Tone.

Build with `npm run build`, extract `dist/logseq-lecturer-plugin.zip`, enable Logseq developer mode and load the extracted folder containing package.json. Preserve plugin ID logseq-lecturer when upgrading. Then open **Lecturer** from the toolbar. Setup shows the status of the current graph and one recommended action. Choose **Review and install**, check the short list of changes and confirm with **Install now**. Reviewing writes nothing, and reloading the plugin alone does not migrate content.

Install the generated wheel into Python 3.13, or use the AppImage once qualified. Open a native DB graph in Logseq 2.x (2.0.0 up to, but excluding, 3.0.0). Enable the Logseq HTTP API and enter its endpoint and token in the Lecturer app under **File › Settings… › Connection**. **Help › Set up the Logseq HTTP API…** shows these steps in the app. While the app is not connected, the Lecture list says so, names the address in use and offers **How to connect…** and **Settings › Connection**. The app connects automatically once the API server runs; **Logseq › Refresh** (F5) checks at once and reports the result in the status line. Keep the graph open. If the Lecturer app reports `NATIVE_HOST_INCOMPATIBLE`, check the version of the Logseq instance serving that endpoint and confirm it supports DB graphs. The Lecturer app also checks that the open graph has an identity and that the API provides the required reads.

**File › Settings… › Appearance** sets the colour scheme of the Lecturer app's windows: **Match system**, **Light** or **Dark**. With **Match system**, the default, the windows follow the light or dark setting of your Linux desktop, also when you change it while the app runs; the choice shows which one the desktop reports. If the desktop reports no such setting, the windows are light. A saved change applies to the open windows at once. The colour scheme does not change slides, documents, Preview or the presentation window: they keep the Lecture's Theme.

Earlier versions of the Lecturer app copied `DejaVuSans.ttf` into `~/.local/share/fonts`. The app now brings its own fonts and no longer needs that copy; you may delete it.

## First export

Create a Lecture using plugin controls, add explicit Chapter/Slide structure and choose output targets. In the Lecturer app, choose the **Lecture type**, check the Lecture in the list and set the **Output folder**. A folder typed into the field takes effect when you press Return or leave the field, and **Change…** chooses one directly; until then the previous folder stays in use. If the folder does not exist, the app asks before creating it. Choose the outputs under **Outputs**: **Slides + PDF**, **Slides only** or **PDF only**. Then click **Generate** (Ctrl+Enter) to export them. While it runs, the bar below the status line fills step by step, and the line under it names the current step, for example "Preparing the slides… · step 3 of 8 · 4 s"; with several Lectures it also says which one is exported. During a long step, such as compiling the PDF, the bar keeps moving slowly but fills only when the run is done. The **Log** lists every step with its duration.

For a complete example, see [Demo graph](demo.md): a graph whose Lectures explain Logseq Lecturer and use nearly every setting.

**Preview** (Ctrl+P) opens the Presentation in the browser and follows your edits while you check it. **Present** (Ctrl+Shift+P) shows the generated slides in the presentation window, as for class; it is available once the Presentation has slides. If its slides are out of date, the status line says so and offers **Generate and Present**. **Generate and Present** (Ctrl+Shift+Enter) generates the slides of the selected Presentation if it changed and then presents them; when nothing changed, the Log says "Lecture unchanged" and the slides open at once. **Open PDF** (Ctrl+O, in the **Publish** menu) and the **Artifacts** tab open the generated PDF.

Each row of the Lecture list shows the recorded state of its latest generation in the output folder: **up to date**, **out of date** or **not generated**. After a run, the row also shows the number of problems that run reported for it, for example "up to date · 1 problem". The state reflects the last generation, not later edits in Logseq. Click one row and Shift-click another to check every row between them; **Select all** and **Select none** act on the rows shown.

The status line below the configuration says why an action is unavailable and how the last run ended, with a link to its problems or the Log. The header shows the Logseq connection, the preview server and the presentation window, for example **Logseq: connected**, **Preview server: idle** (it starts with the first Preview) or **Presenting: Lecture 3**; click a status to see its actions. The **Publish** menu offers the actions with their shortcuts, and **Help › Keyboard shortcuts** lists every shortcut. Rest the pointer on a control, or move keyboard focus to it, for a short explanation; on an unavailable action the explanation says why it is unavailable. To do the same without a window, in a script or on a server, see [Command line](command-line.md). Graph and lecture UUIDs identify outputs independently of titles.

In **Presentation** mode, turn on **Group by parent page** to browse the hierarchy from Logseq. Groups start closed: expand a group such as **Courses › Software Design**, or use the two buttons beside **Group by parent page** to open or close all groups. A search opens the groups of the matching presentations until you clear it. The Lecturer app remembers **Group by parent page** and the groups you opened for the next start, as it remembers **Outputs** and **Auto-generate on change**. Presentations authored as blocks appear under their containing page. Find top-level presentations under **Ungrouped**. If you move a presentation in Logseq, click **Refresh** to see its new location. Your selection carries over to the new location and to the flat list.

By default, **Generate** creates or updates the files under `builds/`. The Log names the build location inside the output folder, for example `builds/course-notes/intro-to-graphs/`. **File › Settings… › Output** holds the **Default output folder**, which the main window uses until you choose a folder there; saving Settings keeps the folder you chose. On the same page, use **Include graph name in output folders** and **Parent folders** to control new allocations. The default includes the graph name and uses zero parent folders. Turn off the graph name and set the depth to 2 to get paths such as `builds/engineering/tools/command-line-agents/`. The depth counts the nearest named parent pages and blocks.

When a name is taken, Lecturer tries `_2`, `_3` and so on. It stores ownership in metadata and reuses the folder on subsequent exports, including after a rename or move in Logseq. To apply a different layout to an already assigned Lecture, choose a new output folder. Earlier build folders remain available on disk. Enable **Keep generation history** in the same settings to retain versions under `artifacts/`. Existing pins continue to open saved versions after you turn the setting off, subject to artifact retention.

Open `presentation/index.html` for HTML or find the PDF under `document/` using the Logseq title, such as `document/Intro to Graphs.pdf`. The Lecturer app removes characters that are unsafe in filenames. After a title change, Generate writes the new PDF filename in the same folder and removes the previous generated PDF after its replacement is installed. The **Artifacts** tab lists generated Lectures by name, type, update time and status; select one to **Present** it, **Open PDF**, **Show in folder** or **Remove from list**. Removing an entry keeps its files. Keep your edits in the Logseq graph or source templates.

With fresh settings, an unset template selection uses the neutral `suite-default` for presentations and documents. Existing explicit selections and saved defaults remain effective. See [Themes](themes.md) for palette changes and template customization.

### Keys while you present

A Presentation with the Template Suite Default contains Plugins that react to these keys:

| Key | Effect |
| --- | --- |
| `q` | Switches the laser pointer on and off. |
| `r` | Switches rectangle drawing on and off: drag to draw a rectangle around what you want to point out. |
| `c` | Clears the rectangles of the current Slide. |
| `^` | Opens the menu that scales the presentation horizontally and vertically; `^` or Escape closes it. |

The keys have no effect while a text field has the focus or with Ctrl, Alt or Cmd held. The arrow keys, the space bar and Escape work as in every reveal.js presentation.

## Edit lecture settings

Open the selected element's Lecturer editor. Slide type or Block type is beside the heading, together with output visibility. A Slide has the tabs **Slide**, **Design**, **Animation** and **More**. The Slide tab arranges the Slide's children with **Layout** in its first row, shows or hides the title, header, footer and decoration with **Show** in its second row, and has **Align** beside both. A Group or Block has **Layout**, **Design**, the tabs of its content such as **Image** or **Table**, **Animation** and **More**. **Design** holds View, Tone, a Slide's **Background and frame**, the block surface, text settings including Bullets, and spacing. **More** holds settings that are rarely needed: **Include in contents**, Sources and font size, then document columns and page breaks. Each group's title stands in front of its controls. An open editor ends with a line across the block, followed by a gap before the block's own text.

A Lecture has the tabs **Lecture**, **Design**, **Document**, **Contents**, **Sources** and **Composition**. **Lecture** holds **Outputs**, **Structure** and **Date**, and the title page with **Author** and **Subtitle**. **Outputs** is two toggles, presentation and document; one of them always stays on. **Date** offers **Auto**, **Date**, **Text** and **None**; for **Date** or **Text**, enter the date or the text in the field beside it. **Date format** beside them sets how an automatic or entered date is written on the Slides and in the PDF; its list shows today's date in each of the six forms, for example `14.12.2026`, `2026-12-14`, `14. Dezember 2026`, `14 December 2026`, `Dezember 2026` and `December 2026`. Without a choice it follows the Design profile, then the template (Suite Default: `14.12.2026`). A text entered with **Text** is shown as typed. **Design** holds the **Design profile**, **Font scale**, **Transition** and the defaults for new content. Lecture uses Outputs and has no ordinary visibility selector. If the tabs do not fit, the remaining ones are under **…** at the end of the tab bar.

Settings show their choices directly. A yes/no setting is a toggle: Title, Header, Footer, Decoration, page and column breaks use pictograms, other settings a short text button whose small box is filled with a check when the setting is on. A setting with a few choices is a row of segments, the layout of children is a row of pictograms, and Tone has two rows of coloured symbols. The name beside the control shows the current choice. **Align** is one grid of nine positions: one click on a position sets horizontal and vertical placement together, and the buttons beside the grid stretch the width or height. Without a value of its own a control shows its normal default with a dashed outline and stores nothing. Click another choice to store it; click the stored choice again to remove it and follow the default again. A toggle without a value of its own stores the opposite of its default when you click it. To store the default value itself, open the toggle's menu with a right click, the context menu key or Shift+F10 and choose it; the same menu offers **Reset to default**. In the outline a click saves at once; in the inspector it prepares the change, and **Save** or **Save changes** stores it.

For a discussion prompt, select **Card** and the circled question mark under **Design**. The first row contains Neutral, Info, Success, Warning, Danger, Important and Tip. The second row contains Question, Exercise, Solution, Definition, Example and Summary. Hover over a symbol to read its name. Use the arrow keys to move between symbols and Space to select one. Tab leaves the group. The open circle sets Neutral.

Layout, View, Tone, Caption and Bullets usually apply to both outputs and appear as one control. Choose **Set per output** beside the group title to set the presentation and the document separately; this alone stores nothing. Once the outputs differ, a presentation and a document control appear, each with its output mark, and **Join** brings them back together. Join names the value that both outputs will use, which is the presentation's value. A small presentation or document pictogram marks a group or control that applies to one output only; controls without a mark apply to both. Beside a shared layout, **Linear in document** keeps the document as plain text flow while the presentation uses the layout. The layouts **Rows**, **Top and bottom** and **Centered stack** are stored for the presentation only, even from the shared control, because the document cannot reproduce them and prints the children one after another; their pictograms carry a small corner mark. The Layout stays one control: it shows the chosen layout, and **Linear in document** appears switched on and dimmed because the document is always linear for these layouts. Choosing another layout replaces it for both outputs.

Visibility is a row of four pictogram segments for both outputs, the presentation only, the document only and hidden. The current choice is written beside them and normally reads **Always** by default; resting the pointer on a segment shows its name. A Title Slide instead defaults to **Presentation only**, so its branch is omitted from the document; choose **Always** explicitly to include it in both enabled outputs. The choices also include **Presentation only**, **Document only** and **Hidden** as alternatives. A local-value marker distinguishes an explicit selection from the normal fallback. Click the selected segment again to remove that local value. Always does not restore an excluded ancestor or enable a disabled output; this is a local setting, not an effective export preview. If an existing Lecture has restrictive visibility, follow its notice to inspect/reset the native property deliberately. Opening that recovery view never changes the stored value.

If an element still stores a value of a setting that is no longer offered, a notice such as **1 retired value stored** appears below the header. Expand it to see the setting and its value. The value stays in the graph and is ignored on export; remove it in Logseq's own property editor if you no longer need it.

Related settings share compact groups. Table has Structure, Dimensions and Images; in Design, **Spacing** holds Margin and Padding. Open **Margin sides** or **Padding sides** to edit individual edges. A detail entry indicates existing overrides or unsaved edits, so collapsing it does not conceal authored differences. Search with the plus action to reach a setting and open its details. Escape closes a detail without discarding a draft.

In the outline or inspector, change a text field and press Tab or click another control to save. You can continue editing while the first change is being saved. The outline also supports Enter for single-line text and Control/Command+Enter for multiline text. Apps, Plugins and Runtimes in Composition use explicit Save. Preset previews also require confirmation.

If a save fails, keep the draft while you check the stored property in Logseq. If another edit changed the stored value, copy any text you want to keep, discard the stale draft, refresh the editor and re-enter the intended change.

Each authored Slide shows its **Slide reference** (S1, S2, …) beside its type in the outline. The sequence follows outline order and includes authored Slides hidden from an output. A Chapter with an established automatic opening shows **Chapter-start slide** with its own number. If Methods follows S5 and its automatic opening qualifies, the Chapter shows S6 and its first authored Slide shows S7.

Moving a Slide or changing what opens a Chapter can renumber the Slides that follow. Problem reports in the Lecturer app use the same graph-derived sequence. The footer placeholders `{slide}` and `{slides}` count the Slides of the generated deck, which can differ when an export hides an authored Slide, adds other generated steps or uses Lecturer-only settings. Turn off **Show slide references** in the extension settings to hide the Slide badges and Chapter annotations. The toggle affects display only.

For the sources and priority of defaults, Start values, and a complete profile setup example, see [Defaults and DesignProfiles](defaults.md).

To orient the audience at Chapter starts or add lists to an authored Slide, see [Presentation roadmap and Chapter contents](presentation-contents.md).

### Fill the footer of the Slides

The **Design** tab of a Lecture has the group **Footer** with **Left**, **Center** and **Right**. Each field holds the text shown on that side of the footer of every Slide. Type plain text, placeholders or both:

| Placeholder | Shows |
| --- | --- |
| `{title}` | The title of the Lecture |
| `{subtitle}` | The subtitle |
| `{author}` | The author |
| `{date}` | The date, written in the **Date format** |
| `{chapter}` | The number and title of the Chapter that holds the Slide; nothing on a Slide before the first Chapter |
| `{slide}` | The number of the Slide in the generated deck |
| `{slides}` | The number of Slides in the generated deck |

For example, with the author "Dr. Ada Brandt", **Left** set to `{author}` and **Center** set to `{chapter}`, a Slide of the Chapter "2 Fourier series" shows "Dr. Ada Brandt" on the left and "2 Fourier series" in the center; the right side keeps the template's text. Type `{none}` alone to leave a side empty.

An empty field shows **Template default**: it uses the text of the Design profile, set in the profile's **Design** tab, and otherwise the template's. Suite Default shows `{date}`, `{title}` and `{slide} / {slides}`. A misspelled placeholder such as `{autor}` is shown as typed, and the Lecturer app reports it once with the list of placeholders. The texts apply to the Presentation only. To hide the footer of one Slide, turn off **Footer** in that Slide's **Slide** tab.

### Set the background of a Slide

For a colour, open the Slide's **Design** tab and enter it as **Background color** under **Background and frame**, for example `#e9c46a`. **Opacity** beside it makes the colour lighter.

An image or video is a block of its own:

1. Add a block with the image inside the Slide.
2. Give that block the type **Slide background**.
3. Set its fit, position and opacity in that block.

Use one of the two: a Slide with both a colour and such a block is not generated.

The field once took the address of an image as well. Such a Slide is now shown without that image. The editor lists the stored address under "1 retired value stored", and the Lecturer app shows a warning that leads to the Slide. Follow the steps above, then remove the address in Logseq's property editor or enter a colour instead. To find all affected Slides before you generate, run `logseq-lecturer check` on the [command line](command-line.md).

### Show a Slide in inverse colours

To make one Slide stand out, open its **Design** tab and set **Variant** to **Inverse** under **Background and frame**. The Theme's text colour becomes the background of the Slide and its background colour the text. Titles, links, callouts, tables, formulas, the footer and the area around the Slide follow. Images, diagrams and code blocks keep their own colours: give a diagram with dark lines a light **Block surface**.

Use Inverse for light text on a dark photo. For a Slide "Field measurements" with a dark photograph in a block tagged `ll.Slide.Background`, the photo covers the Slide and the title is light.

To use Inverse for more than one Slide:

- **All Slides:** set **Variant** in the **Design** tab of the Lecture or of its Design profile. Set **Standard** on a Slide that should stay as it is.
- **The Slides that open a Chapter:** set **Variant** under **Contents → Presentation chapter-start slide** on the Lecture, the Design profile or one Chapter. Without a value they follow the Lecture's Variant.

Variant changes only the colours of the Presentation; the PDF stays the same. It is independent of the Slide type, of **Title slide style**, and of **View** and **Tone**. If the selected template has no inverse Slides, the Slide is shown in the standard colours and the Lecturer app reports it.

### Know the look of the PDF

With Suite Default, the PDF is set for reading: Source Sans 3 at 11 pt with margins of 25 mm. Paragraphs, also those of notes, are justified; bullet lists, numbered lists, tables and headings are left-aligned. Blocks below another block are paragraphs unless you show them as bullets. A PDF generated with an earlier version had smaller text and narrower margins, so the new one can have more pages and other page numbers.

Two text columns suit long text and save pages. Set **Columns** to 2 on the **Document** tab of the Lecture. Code, tables and pictures then have only half the width; let a single wide block run across both columns where it needs the space.

A Theme can change the font, the text size and the margin; see "Set Theme tokens" in the chapter on Themes.

## Format content inside a Slide

A code, image, video, diagram or Markdown table block inside a Slide can use Lecturer formatting without an `ll.Block` tag. Ordinary nested containers are allowed. Plain text, headings and list items have no new formatting entry, even beneath a Table. The formatting applies to matching content in the **whole Logseq block**, including multiple code fences or media items; it does not select one item within that block.

Select or focus the block to reveal **Code formatting** (or the corresponding media entry) above it. Inactive blocks with no local overrides occupy no formatting row; inactive stored summaries remain readable, and their edit actions appear when you activate the block. Choose the formatting entry to open its options. You can focus this button with the keyboard and press Enter. For code, **Line numbers** and **Highlighted lines** are available even before you set a value. Turn **Line numbers** on or off with its toggle; enter `1,3-5` for one highlight step or `1-3|5-8` for successive presentation steps, and press Tab to save. **Size and presentation** and **Document options** expose less common controls. Output labels distinguish presentation settings from document settings. In mixed-content blocks, use the Code/Image/Video/Diagram tabs to reach each group.

Images, videos, diagrams and tables offer **Caption** in their own tab: Image, Video, Diagram or Table. Code captions are in the Code tab, and other content keeps its caption under More. Save the caption first, then open **References** for its reference label/text. Captions describe the whole Logseq block and use the existing Figure numbering in HTML and PDF. An explicit `ll.Block.Table` keeps these fields in its existing table editor; it gets no second contextual entry. Other explicit Lecturer types also keep one existing editor.

To number a picture only in the handout, keep one image block visible in both outputs. In **Caption**, choose **Set Caption per output**. Enter the text in **Document figure caption** and leave **Presentation figure caption** empty. If you already saved a shared caption, both fields start with that text. Clear the Presentation field and press Enter in the outline. The slide keeps the image, and only the PDF assigns it a Figure number. The same steps work for diagrams and tables. Each output numbers its own figures in order.

**Join** uses the Presentation text for both outputs. If the Presentation field is empty, joining removes the Document caption too. To keep the Document text, copy it into the Presentation field and save before joining.

Logseq keeps a file that you drop or paste into a block only once per graph, as an asset block. To show the same picture, video or diagram on another Slide, add a block whose text links the asset block, for example `[A grid of squares]([[asset block]])`. The link is shown as the medium, with the link text as its alternative text, and the linking block has its own **Image**, **Video** or **Diagram** tab with size, cropping, border and caption. If the asset block has a caption in either output, a link points to the block. It uses the figure reference text in outputs with a caption and an ordinary block reference elsewhere.

General layout, spacing, appearance, visibility and Block animation stay in the explicit Lecturer-tag editor. Code highlight steps and diagram layer/viewport steps are content-specific options. Separate code Listings are not part of this feature.

The outline saves choices immediately. Text fields use the [same save and recovery controls as other ribbon fields](#edit-lecture-settings). The compact view summarizes local overrides. Reopen formatting to edit them; clear a selector or text value to remove its local override and follow the existing defaults. An explicit No remains a local override. If inline controls are disabled, open the block's Lecturer panel through its context menu and edit the same fields there.

If the block moves outside its Slide, its content changes, or the graph changes while editing, refresh and reopen before saving. Stored values are preserved. Excluded general settings and settings left after removing content remain inspectable through native properties or the existing explicit tagged editor; do not add a tag merely to remove a preserved value. A reference to a Slide does not make a block part of that Slide. Untagged content outside Slides remains excluded from presentation output; Chapter/Lecture containment alone does not enable these contextual controls.

### Size images and other media

Images, videos and diagrams inside a Slide have one size choice for the Presentation and one for the PDF Document. Open the block's **Image**, **Video** or **Diagram** tab. The **Size** group shows the presentation row above the document row, each marked with its output pictogram and each with its size as segments: **Fit**, **Fill**, **Fixed** and **Original** for the presentation, **Text width**, **Original** and **Fixed** for the document. Each row shows only the fields that apply to the chosen size. **Align** and **Effects** stand beside the Size group, and the **Caption** below them.

A length entered without a unit uses `em`: type `18` into a width and leave the field, and `18em` is stored and shown. `0`, `auto`, values with a unit such as `300px` or `30%`, and expressions are stored as you enter them.

Presentation **Size** (the help of each segment gives these descriptions):

- **Fit** (Fit to slide, default) starts at the preferred height and gives up height before the text on a full Slide is made smaller. **Preferred height** sets that starting height, for example `300px` or `12em`; without a value the template decides (500 px in Suite Default). **Minimum height** sets the smallest height, for example `6em` or `30%`; a percentage refers to the available content height of the Slide or of the medium's column or row, and without a value the minimum is 25 %.
- **Fill** (Fill free space) also lets the medium grow into free height on the Slide, until it reaches the width of its column.
- **Fixed** (Fixed size) uses exactly the **Width** and **Height** you set. With only one of them, the other follows the picture's proportions. If the Slide is too full, its whole content is reduced, text and media together.
- **Original** (Original size) uses the size of the file.

Every size stays within its column and keeps the picture's proportions, so **Alignment** can place a narrow picture left, centered or right. If a Slide is still too full after the media have given up height, the presentation reduces the remaining content, and Preview reports *Slide content reduced to N %*.

Document **Size**:

- **Text width** (default) fills the text column, but never exceeds the **Maximum height**, so one medium does not need more than one page. Enter a length such as `80mm` or a percentage of the page body height; without a value the template decides (50 % in Suite Default).
- **Original** uses the size of the file, at most the column width.
- **Fixed** uses the **Width** and **Height** you set.

The **Crop to fill** toggle appears beside a Fixed size that has both width and height. Turned on, it fills the frame and cuts off what extends beyond it (**Fill frame and crop edges**); turned off, it keeps the picture complete inside the frame (**Show whole image**). Both values can also be stored explicitly from the toggle's menu.

## Preview and troubleshooting

The first **Preview** of a Lecture after you start the Lecturer app generates its Presentation and opens the browser when the export succeeds, so the preview never shows output older than the session. A later Preview of the same Lecture opens the existing Presentation, unless it has yet to be produced in the chosen output folder. Enable Presentation in the Lecture's **Outputs** field in Logseq for this action. **Preview** requests Presentation HTML only, even when both outputs are enabled.

The Preview action and the Artifacts tab open the Lecture's live address (`/preview/…`). The address stays the same across Lecture renames. The address ends in the slide number, for example `#/7`, with a fragment index when a step on that slide is visible. Reloading or following a successful commit keeps the same slide number. If you delete slide 7, the next slide takes its place. If the deck becomes shorter than the requested position, Preview opens the last slide. You can bookmark the address for as long as the preview service runs on the same port.

The preview shows when the Presentation is out of date or unavailable. While no such problem is shown, it reports *Slide content reduced to N %* for a displayed Slide reduced below 95 %; see [Size images and other media](#size-images-and-other-media). A pinned Preview link opens the saved version it refers to while that version is retained. If rendering or compilation fails, the previous build remains available. If an update is interrupted, Lecturer restores the last completed direct build before serving Preview. If the Lecturer app reports an incomplete build, correct the destination error and run **Generate** again before opening or copying the generated files. Reconnect after graph changes. Choose **Logseq › Reload schema** after changing installed definitions. The Lecturer app remembers the switch **Auto-generate on change**, next to **Outputs**, and turns it on again at the next start once Generate is ready. Each automatic generation adds an **Auto-generate** section to the Log and updates the **Problems** tab. The section starts with the reason for the run, for example *Auto-generate was turned on*, *1 block changed in “Intro”*, *Templates changed* or *The selection changed*. Turning the switch on generates once; after that, only a change to the content of a selected lecture, of a page or block it uses, of its files or of a template starts a generation. When Logseq only records a new edit time for a page, nothing is generated. When one fails, the switch reads "Last update failed at" and the time, with **Show Log**, until a later automatic generation succeeds or you turn the switch off. With the switch on, Lecturer checks selected lectures every 200 ms and publishes an edit burst 100 ms after the last change; configure explicit values for both intervals in settings to override the defaults. Video conversion requires FFmpeg, Draw.io diagrams require Draw.io Desktop, and SVG HTML-label PDF conversion requires Chromium; see [Set up Draw.io, FFmpeg and Chromium](#set-up-drawio-ffmpeg-and-chromium). Keep tokens in local settings or the environment.

If existing Preview HTML or a Slide resource is missing or damaged, run **Generate** for the selected Presentation, then reopen or reload Preview. Later resources are checked as the browser requests them.

The Lecturer app recreates an empty media conversion cache entry during export. Recreating a video or diagram can take longer than reusing a complete entry.

In the plugin panel, **Help** contains the tag catalogue and **Open diagnostics**; the panel footer also links to Diagnostics. Editor display settings are under **Appearance**. The **Lecturer: diagnostics** command opens Diagnostics directly.

### Set up Draw.io, FFmpeg and Chromium

The Lecturer app converts videos, Draw.io diagrams and some SVG pictures with programs of your computer. It names them under `tools` in its settings file; `logseq-lecturer paths` shows where that file is.

| Setting | Needed for | Value |
| --- | --- | --- |
| `tools.ffmpeg` | Videos | The FFmpeg program. Without the setting, the app uses `ffmpeg` from the program path. |
| `tools.drawio.executable` | Draw.io diagrams | The program of Draw.io Desktop, in its unpacked installation: the folder `resources` with the file `app.asar` must lie beside it. |
| `tools.drawio.version` | Draw.io diagrams | `32.6.1`. The app converts diagrams only with this version of Draw.io Desktop, the one it was tested with. |
| `tools.chromium` | SVG pictures whose labels are HTML, in the PDF | Chrome or Chromium. Without the setting, the app looks for an installed one. |

Set them on the command line, for example:

```sh
logseq-lecturer settings set tools.drawio.executable /opt/drawio/drawio
logseq-lecturer settings set tools.drawio.version 32.6.1
logseq-lecturer settings set tools.ffmpeg /usr/bin/ffmpeg
```

A missing or other program shows as a problem of the run: `DRAWIO_TOOL_UNQUALIFIED` when the Draw.io program or its version setting is missing or the version is not 32.6.1, `DRAWIO_BUNDLE_UNAVAILABLE` when `resources/app.asar` is not beside the program, and `MEDIA_TOOL_UNAVAILABLE` when FFmpeg is not found. A Lecture without videos or Draw.io diagrams needs none of these settings.

### Watch the app from the tray

While the Lecturer app runs, its icon in the system tray shows the state that needs your attention first: a grey icon with a crossed circle when Logseq is not connected, a turning badge while a generation runs, a red diamond when the latest run failed or reported an error, an amber triangle when it reported warnings, and a circular arrow while **Auto-generate on change** is on. Without a badge, there is nothing to report. The tooltip names the connection, the auto-generate status and the latest run's problems.

Click the icon to hide or show the main window. Right-click it for **Generate**, **Auto-generate on change**, **Show the window when an automatic update has problems**, **Settings…** and **Quit**. In **File › Settings… › Appearance**, **Show an icon in the system tray** turns the icon off, and **Minimize to the tray** makes a minimized window leave the task bar until you click the icon. If Settings reads "No system tray was found on this desktop.", the app has no icon and minimizes as usual; on GNOME, the AppIndicator extension provides the tray.

With **Show the window when an automatic update has problems** on, the default, a hidden or minimized window comes back when an automatic generation fails, with the Log, or reports an error, with **Problems**. Warnings, and generations you start yourself, only change the icon. The option is also in **File › Settings… › Auto-generate**.

### Read and resolve export problems

When Generate or first-preview generation finds problems in the Lecture, the Lecturer app opens the **Problems** tab; its label shows the number of problems, for example **Problems (2)**. Before the first run the tab shows "No run yet" with **Go to Publish**, and after a run without problems it names the time of that run. After a run that failed before it reported problems, the tab says so and refers to the Log. A summary states which outputs were not generated, for example "2 errors prevented the Presentation." Errors stop that output and keep its previous build; warnings mean the output was generated with a fallback. All problems that Lecturer can find in one pass are listed together, up to 50 errors per output.

Error rows start with a diamond and warning rows with a triangle. Select a problem to see where it is, why it matters and what to do. The location names the Chapter, the Slide by its Slide reference and title, a short excerpt of the block and, where relevant, the field, for example `Chapter 2 "Architecture" › after Slide S6 "Components" › "The interface between client and server is versioned."`. "after Slide S6" means the block is not inside any Slide and follows S6 in the outline. The location describes the captured outline. After moving content or changing a Chapter opening, generate again to refresh the report. Compare the report with the [Slide references in the outline](#edit-lecture-settings).

- **Open in Logseq** copies the block reference and asks Logseq to show the block. If Logseq does not jump to it, paste the reference into Logseq search.
- **Copy location** copies the problem and its location, including titles and the excerpt.
- **Copy for support** copies codes, outputs, Slide references, block identifiers and the Lecturer app version only. It contains no titles, text or field values. Review it before sharing.
- **Technical details** shows the problem code and identifiers of the selected entry.

If a run fails for another reason, for example a renderer error, the status line names the cause, such as "Typst could not compile the PDF.", and offers **Show Log**. The **Log** tab keeps each run of the session under a heading with its date and time and ends it with its outcome. Click **Show technical details** below a failure, or turn on **Technical details** in the Log toolbar for every run, to see the technical report. **Copy** copies the whole Log, including hidden details. **Clear** empties it; **Undo clear** brings it back until the next entry. The Log is not kept after you quit the app.

The headless exporter adds the same descriptions to its JSON report under `problems`.

## Updates

Back up the graph, replace the plugin folder contents and reload. Install matching Lecturer app and plugin versions. Existing authored values and identities must remain unchanged. Since schema version 18, earlier media settings (shared **Media width** and **Media height**, **Autoscale**, and the fit **Natural**) are kept in the graph but ignored; Lecturer reports them as retired inputs. Choose a Media size again where you need one; see [Size images and other media](#size-images-and-other-media).

Open Setup. When it shows **Update available**, choose **Review and update**. Setup reads the graph and lists the changes in a few lines, for example new tags and new fields. Nothing is written yet. If a conflict blocks the update, Setup names the affected tag or field and suggests what to do. Confirm with **Update now** to start the update. If you change the tag prefix or another option after reviewing, review again before updating.

Setup derives its status from a record that this plugin installation keeps for each graph. It does not read the graph for that. **Not checked on this device** therefore means only that this installation has no record yet; the graph may already contain Lecturer tags from another device. **Check needed** appears for installations made with an earlier plugin version; choose **Check installation** once.

During the update, Setup shows the current phase and fills the progress bar as phases finish. If Setup says it is still working, let the current step finish. Logseq can answer slowly on large graphs. If a review cannot be completed, Setup says so and offers **Review again**; nothing has been written. If an update stops, Setup shows **Installation stopped** with the last step. Earlier changes may already be stored. Choose **Review changes** in the same graph to see what remains, then confirm again.

## Maintain the installation

Changes under **Options** take effect through **Review and apply** in Options, also when Setup shows **Up to date**.

Open **Maintenance** in Setup for less common tasks:

- **Check installation** reads the stored Lecturer tags and fields and changes nothing. If it finds problems, Setup offers **Review changes** to repair them.
- **Rename tag prefix** shows the current prefix, for example `ll.`. Enter a new prefix such as `pub.` and choose **Review rename**. The review lists how many tags are renamed, with an example such as `ll.Slide → pub.Slide`, and nothing is written until you choose **Rename now**. Each tag keeps its identity, so tags already assigned to blocks and pages, links to the tag and Logseq Lecturer exports keep working and show the new name. Text that only mentions an old tag name, for example in a code block or a note, is not changed. Tags you renamed yourself keep their name unless you select **Restore renamed tags to their default names** under Options. If another tag already uses a new name, the review names it and the rename does not start.
- **Apply hide-empty setting only** configures Logseq to hide empty Lecturer fields without reinstalling tags or choices. Reload Logseq afterwards to refresh its property display.
- **Convert legacy visibility values** finds old Presentation/Document visibility values and converts only unambiguous ones. **Apply exact conversions** becomes available after **Preview conversion** in the current graph and once you confirm that you have a graph backup. When a preview finds legacy values, Setup shows a notice with their count.
- **Remove Lecturer from this graph** deletes only unused Lecturer tags and fields. Back up your graph first. **Check what blocks removal** shows next to the button whether content still uses them. Removal refuses while content still uses them, and its button is enabled only after you type `UNINSTALL`. Disabling the plugin always leaves your content intact.

Each maintenance action shows its result next to its button. The **Operation report** at the bottom of the panel keeps the full history. It starts collapsed and shows its latest entry; it opens by itself when an operation fails. **Copy report** and **Save report** stay available while it is collapsed, and **Clear history** is inside the expanded report.

### Find third-party licenses

In the desktop app, choose **Help › Third-party licenses**. Search for a component
such as `reveal.js` or a license such as `MIT`. Select a result to read its notice
offline. **Open project in browser** follows the selected project's link. The
AppImage also lists its embedded runtime. A wheel installation lists bundled
resources separately from dependencies supplied by your Python environment.

If the notices cannot be read, reinstall the same version or open
`THIRD-PARTY-NOTICES.html` from its release. The [release files](releases.md#publish-manually)
include the matching application and launcher source archives.

## Configuration recovery

The desktop window opens even when saved YAML, connection settings or template catalog paths are invalid. A banner above the tabs names each configuration issue with the value this session uses, for example "The default output folder “5” is not a folder name; this session uses “output”.", and links each issue to its Settings page, for example **Open Output settings**. Correct the setting there and choose **Save**: the app checks the saved settings again and removes the banner, or names what is still wrong. **Show in Log** shows the technical report. **Dismiss** hides the banner until the next start; the Log keeps the issues. Startup does not overwrite the original settings file. An unavailable old relative template-modules default resolves to the bundled catalog. Explicit invalid custom catalogs still fail in strict programmatic/export paths; GUI recovery is limited to its session settings.
