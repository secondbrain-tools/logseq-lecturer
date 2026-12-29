# A clearer, illustrated guide to Logseq Lecturer

**Start with a lesson a reader can finish.** Ask which sum comes up most often with two dice. Put the question on a slide and the explanation in a PDF handout. Let the reader check both, then make one change and see where it appears.

[Installation](#install-lecturer-and-prepare-a-graph) · [Ribbons](#find-your-way-around-the-ribbons) · [First lesson](#make-your-first-slides-and-handout) · [Page plan](#page-plan) · [Screenshot list](#screenshot-list) · [Reader checks](#verification-strategy) · [Implementation checklist](tasks.md)

This is the editorial design for the English book. The [initial review](impact.md) records the findings that motivated it. The draft examples describe the intended reader journey. The [guide](../../../../user-doc/README.md) contains the final wording checked against the running product. See [verification](verification.md) for capture differences and remaining checks.

## How readers enter the guide

Give the landing page a short introduction and four direct links. Use the same destinations in the book navigation. A reader arriving from the repository can follow them without the book sidebar.

> Write your lesson in Logseq with the **Lecturer** plugin. Use the **Logseq Lecturer** desktop app to make slides and a PDF handout from the same outline.
>
> - **Install and connect** if you are setting up Lecturer for the first time.
> - **Make your first slides and handout** if the app already shows your graph.
> - **Update an existing graph** if you used an earlier version. Back up the graph before you start.
> - **Find and fix a problem** if you cannot connect, generate files or see the content you expected.

Offer the optional example and the complete topic index below these choices. Leave release checks, folder allocation, configuration keys and lists of settings out of this introduction.

## Sample pages

### Install Lecturer and prepare a graph

*Give installation its own complete walkthrough in `install.md`. Start by naming the parts. Someone who has received both files should be able to skip all build commands. Separate the three checkpoints in the headings so readers can resume halfway through.*

> **What you need**
>
> - A native DB graph in Logseq 2.x. For your first try, create a practice graph. File-based Markdown graphs do not work with Lecturer.
> - The **Lecturer** plugin for editing in Logseq and the matching **Logseq Lecturer** desktop app for generating files.
>
> If you already use Lecturer in this graph, back it up and follow **Update an existing graph** before making changes.

**Obtain both parts.** Tell readers how to identify the plugin ZIP and the desktop wheel, a package for installing the app with Python. Include the verified source route for Linux. Readers who already have the matching packages can skip to loading the plugin. Readers with a working desktop installation can skip the Python steps too. Keep development tools out of the list of everyday requirements. Check package availability before adding a release download link.

The source route should give the working directory, Git checkout step and prerequisites in [the installation source](../../../../website/content/installation.md) and [development guide](../../../../DEVELOPMENT.md). Use a clean checkout, Node.js 24.15.0, npm, uv and Python 3.13 for the rehearsal. From the repository root show `npm run setup` and `npm run build` in order. Explain that success leaves `dist/logseq-lecturer-plugin.zip` and a matching wheel in `dist/`. Show how to select a single wheel if there are older builds. Test the commands before publishing them.

> **1. Load the plugin in Logseq**
>
> 1. Extract `logseq-lecturer-plugin.zip`. Find the folder that contains `package.json`.
> 2. In Logseq, enable developer mode. Choose **Load unpacked plugin** and select that folder.
> 3. Choose **Lecturer** in the toolbar. Check that **Setup** opens for the intended graph.
>
> **If the button is missing**, check that the plugin is enabled and that the folder you loaded contains `package.json`.
>
> **2. Set up the graph**
>
> 1. In **Setup**, choose **Review and install**. Review the tags and fields Lecturer will add. You can still cancel without changing the graph.
> 2. If the graph contains work you want to keep, back it up before continuing. Check the graph name again, then choose **Install now**.
> 3. Keep Logseq open while the progress bar advances. When **Setup** shows **Up to date**, the graph is ready for this lesson.

**If Setup shows something else**, give one next step for each state. Explain that the status is recorded on this device. A graph may already contain tags installed on another computer.

| What the reader sees | What the guide should say |
| --- | --- |
| **Not checked on this device** | Review the proposed changes before deciding whether to install. |
| **Check needed** | Choose **Check installation** and read the result. |
| **Update available** | Back up the graph and follow **Review and update** in the update guide. |
| A conflict during review | Read the name of the affected tag or field. Resolve the conflict and review again before confirming. |
| **Installation stopped** | Earlier changes may already be saved. Stay in the same graph and choose **Review changes** to see what remains. |
| **Up to date** | Continue to the desktop app. If a separate check found problems, review the reported changes first. |

**Install the desktop app from the wheel** is an optional section for a fresh Linux environment. Explain each command in ordinary language. From the root of a clean build with one matching wheel, rehearse these commands before including them.

```sh
uv venv --python 3.13 .venv
uv pip install --python .venv/bin/python dist/logseq_lecturer-*.whl
```

Use a new environment directory if one already exists. Keep the startup command separate so readers can find it again. Check the real navigation to developer mode and plugin loading in Logseq 2.0.2 and include the exact path with the picture. Do the same for starting the API server. Avoid guessing menu labels from a different Logseq version.

> **3. Start the desktop app**
>
> Open **Logseq Lecturer**. If you installed the wheel as shown above, run `.venv/bin/logseq-lecturer` from the repository root. Keep the graph open in Logseq. The app may say it is disconnected until you complete the connection steps below.

### Connect the desktop app to Logseq

*Proposed excerpt for the end of installation. The existing image illustrates the placement and caption. Check it against the current app before reuse.*

> Open your DB graph in Logseq and leave it open. Start the Logseq HTTP API server and create a token. The desktop app uses this token to read the graph. Keep it private.
>
> 1. In the desktop app, open **File › Settings… › Connection**.
> 2. Enter the address of your Logseq server in **Logseq URL**. Paste your token into **Token**.
> 3. Choose **Save**.
>
> ![Connection settings with Logseq URL above the masked Token field and Save at the bottom right.](../../../../demo/graph/assets/screenshots/app-settings-connection.png)
>
> *Use the address shown by your own Logseq server. The port number may differ from the one pictured.*
>
> 4. Choose **Logseq › Refresh** or press **F5**.
>
> **Check the connection.** The header shows **Logseq: connected** and the name of your graph. A new graph may have an empty Lecture list.
>
> **If the app still says disconnected**, check that the server is running and that the address and token belong to the same Logseq instance. Open **Help › Set up the Logseq HTTP API…** to review the steps.

Place the picture of the running server before the connection form. Keep any token creation screen containing a secret out of the guide.

### Find your way around the ribbons

*Give `ribbons.md` a separate chapter with its own illustrated introduction and task index. Link to it from the first edit and from the starting page. Keep the introductory exercise optional so readers can complete their first export without a full tour.*

> A **ribbon** is the strip of settings that opens above the item you are editing in Logseq. Its tabs change with the item. Open the Lecture to choose which files you can make. Open a Slide to arrange its content. Open a Block to change how that part of the lesson appears.
>
> In the outline, choose the pencil **Edit properties** beside a Slide. Look at the heading first. It tells you which item you are about to change.

![A Slide ribbon with Standard and Visibility at the top, the Slide tab selected and Layout options open for Columns.](../../../../demo/graph/assets/screenshots/plugin-ribbon-slide.png)

*Example of the framing for the Slide ribbon. Recapture it with the current labels. The expanded options obscure part of the second row, so use a separate unobstructed view for orientation.*

> **Read the ribbon from top to bottom**
>
> 1. **Heading.** Check the item, its type and **Visibility**. On a Lecture, look for **Outputs** in the **Lecture** tab instead.
> 2. **Tabs.** Choose the task you want. **More** holds additional settings. The **…** button called **More tabs** shows tabs that do not fit in the window.
> 3. **Groups.** In the **Slide** tab, **Layout** arranges the blocks, **Show** controls elements such as the footer, and **Align** positions the content.
> 4. **Details.** Open **Layout options** for settings such as the gap between columns. Press **Escape** to close the details.
>
> **Can't find a setting?** Choose the plus button **Find a field…** and search for the field name. If the setting has a prerequisite, check the explanation before changing anything. When inline controls are off, right-click the bullet beside the block and choose **Lecturer: type and properties** to use the inspector.

#### Which ribbon do I need?

Use the following as the chapter's task index. Link each row to a worked example at the named destination. Teach one change per example, then let readers inspect the result and restore the previous setting.

| I want to… | Select in Logseq | What to show and check |
| --- | --- | --- |
| Make slides and a handout | Lecture → **Lecture** | Identify **Outputs**, **Structure**, date, author and subtitle. Compare the enabled outputs with the desktop **Publish** choices in `first-lecture.md`. |
| Change the look of the whole lesson | Lecture → **Design** | Choose a Design profile, point out defaults, transition and footer. Compare with a local exception in `defaults.md`. |
| Set columns or add a contents page | Lecture → **Document** or **Contents** | Show what changes in the PDF, then link to `handout.md` and `presentation-contents.md`. |
| Change how a Chapter opens | Chapter → **Contents** | Compare one Chapter opening with the Lecture setting. Check the first Slide shown for that Chapter. |
| Hide the footer on one Slide | Slide → **Slide** | Use **Show** to switch **Footer** off on one Slide. Compare its neighbour and reset. |
| Arrange two items side by side | Slide or Group → **Slide** or **Layout** respectively | Choose **Columns**, change **Gap**, then try **Linear in document**. Compare the layout in the slides and PDF in `edit.md`. |
| Make a question stand out | Tagged text Block → **Design** | Compare **View** with **Tone** using the exercise below. Show spacing separately. |
| Reveal a hint when presenting | Tagged hint Block → **Animation** | Try **Reveal effect** → **Fade in**. Advance once in Preview. Compare this with the transition of an entire Slide and the printed hint. |
| Add a caption or highlight code | Image, video, diagram, table or code inside a Slide | Focus the content and open its formatting entry. Use `media.md` for each applicable tab. Ordinary text has no content-formatting button. |
| Choose a page break | Eligible Block → **More** | Locate **Page flow**, confirm the result in the PDF and show how to remove the override. |
| Reuse colours, cite material or add a live activity | Design profile → **Theme**, Lecture → **Sources** or **Composition** | Show where the settings live. Link to `themes.md`, the sources example in `edit.md` and `app-components.md`. Identify explicit saves for Apps, Plugins and Runtimes. |

#### Try a change and undo it

> Add a text block tagged `ll.Block` inside a practice Slide. Write **What do you predict?** Open its ribbon and choose **Design**.
>
> 1. Under **View**, choose **Card**. This changes how the block is framed.
> 2. Under **Tone**, choose **Question**. Check the name beside the symbol. You can move between symbols with the arrow keys and select one with **Space**.
> 3. Generate both versions. With Suite Default, look for the question symbol beside the text.
> 4. In the outline, select the stored **Question** again. The local choice is cleared. Generate again to see which tone the lesson now uses.

Follow this exercise with a small visual key showing one control in three real states. Explain the dashed outline when there is no local choice, the stored choice and an explicit off state on a toggle. Include each state's text or accessible name. Demonstrate **Reset to default** from a toggle's menu using right-click or **Shift+F10**. Explain that a reset lets the applicable default take effect. Refer to `defaults.md` for the full precedence rules.

#### Save a change and check where it applies

- Compare identical edits in the outline and inspector. An outline choice saves on selection. For a choice in the inspector, use **Save** or **Save changes**. Demonstrate **Apply type** separately. Explain that changing the Block type changes its tag.
- Test an ordinary text field by pressing **Tab** to move to the next control in each editor. Show when a save completes. Distinguish text from list editors and preset confirmations. Show how to keep a draft after a failed save and check the stored value before retrying.
- Show a shared control, one marked for slides and one marked for the document. Use **Set per output** to reveal two choices, then change one. Explain that opening the controls alone leaves saved values unchanged. Show the value **Join** will keep and put the caption warning before the action.
- End with “Why is this missing?” Check the Lecture's enabled outputs, the item's visibility, the containing Slide and Chapter, and the desktop output request. Explain each of **Always**, **Presentation only**, **Document only** and **Hidden** with one outcome. Confirm by generating the files.


### Make your first slides and handout

*Replace the opening instruction “Create a Lecture using plugin controls, add explicit Chapter/Slide structure and choose output targets” with a worked example. Use a disposable graph with the default prefix, fresh settings and no custom profile. Verify the page-tag action in the real host and show it in the first authoring image.*

> **In Logseq**
>
> 1. Create a page called **Two dice**. Give the page the `ll.Lecture` tag. If you chose a different tag prefix during setup, use that prefix in place of `ll.` throughout this example.
> 2. In the Lecture settings, check that **Outputs** includes both the presentation and the document. Set **Structure** to **Chapters and slides**.
> 3. Add a block called **Predictions** and give it the `ll.Chapter` tag.
> 4. Under **Predictions**, add a block called **Which sum is most likely?** and give it the `ll.Slide` tag. Check **Slide type**. If it says **Title**, choose **Standard** so the question can appear in the handout.
> 5. Under the Slide, write **Roll two dice. Would you choose 6, 7 or 8?** Leave this line as ordinary text.
> 6. Add a second block at the same level as the question text. Write **Seven has six possible pairs. Six and eight each have five.** Give this block the `ll.Block` tag. Choose the pencil **Edit properties** beside the answer. In the ribbon that opens, choose **Document only** under **Visibility**.
>
> **Check the outline.** Both lines belong inside the Slide. Only the answer has **Document only** selected.

```text
Two dice                                      ll.Lecture
    Predictions                               ll.Chapter
        Which sum is most likely?             ll.Slide · Standard
            Roll two dice. Would you choose 6, 7 or 8?
            Seven has six possible pairs…     ll.Block · Document only
```

> **In the desktop app**
>
> 1. On **Publish**, choose **Presentation** under **Lecture type**. Check the box beside **Two dice**. If the title is missing, choose **Refresh**.
> 2. Under **Outputs**, choose **Slides + PDF**.
> 3. Beside **Output folder**, choose **Change…** and select a folder for this lesson.
> 4. Choose **Generate**. Wait for the status line to report the result.
> 5. Choose **Preview** and find the question. Then choose **Publish › Open PDF** in the desktop app.
>
> **Check both versions.** The slide asks the question without revealing the answer. The PDF includes the question and the explanation.
>
> **If the question is missing from the PDF**, check the Slide type and its **Visibility** in Logseq. A Title Slide normally appears only in the presentation. Check the Chapter too. A hidden Chapter hides the Slides inside it. Generate both outputs again after making a change.

Finish with one small exercise. Change “Roll two dice” to “Roll two fair dice”, generate again and reopen the handout. Check that the question changes in both places while the answer stays in the handout. Avoid relying on fixed slide or page numbers. The [short tour](../../../../user-doc/demo.md#try-the-short-tour) is an optional next step for readers who want to add interactive dice.

### Preview is unavailable

> On **Publish**, check the connection status and choose **Presentation** under **Lecture type**. Select one Lecture. If several are checked, choose **Select none**, then check the one you want to open.
>
> Choose **Preview**. The first time you preview this Lecture in the current app session, the app generates its slides. If the browser does not open, read the status line. Select the reported problem in **Problems**, or choose **Show Log** if the run stopped before it could list a problem.

This pattern gives a symptom, a reversible check, a visible result and a next step. Apply it separately to “My PDF is missing”, “My changes aren't showing” and “The app reports a problem”. Keep the error code searchable alongside the explanation.

## Writing and review

- Write headings a reader might search for. Replace “Know the look of the PDF” with “Change the text size and margins in the PDF” where those settings are explained. Use “Choose what appears in the handout” for the visibility example.
- Name the program when it changes. Use short instructions addressed to “you”. Start each numbered step with an action. Group steps by what the reader will see next. Give a shortcut after the menu action, with an accessible way to reach icon controls.
- Use ordinary words for the result and bold type for the exact label. Introduce jargon only when a reader needs it. For example, “Open **Artifacts** to find files you generated earlier.” Use code formatting for typed values, paths and commands. Follow the [language assessment](domain-model-changes.md).
- Explain choices through their consequences. For example, “**Preview** opens the slides in your browser. To update the handout too, select **Slides + PDF** and choose **Generate**.” Avoid assurances such as “simply”, “obviously”, “easy” or “you forgot”.
- Put warnings immediately before consequential actions. For captions, say “Before you choose **Join**, copy any PDF caption you want to keep. **Join** uses the presentation caption for both versions. An empty presentation caption clears the PDF caption too.” Give the safe alternative at that point.
- Use a short comparison table for mutually exclusive choices and a numbered list for a sequence. Move exceptions below the usual path unless they affect safety or the outcome. Keep essential instructions in text. Captions describe what to notice in the image.
- Flag a paragraph above 90 words, more than six uninterrupted steps, a table that requires horizontal scrolling or a repeated procedure for editorial review. Split at a natural checkpoint, link the owner or record why keeping it together helps. These are review signals. Preserve useful reference tables, code samples and local safety warnings.

## Page plan

The following is the publication map and proposed reading order. File names refer to [user-doc/](../../../../user-doc/). Use the group names as navigation sections in `SUMMARY.md`. Keep the existing paths for all eight current chapters. Begin the topic index with **Find your way around the ribbons** so readers can go straight to the controls. Each row says where the detailed procedure lives. Link to it wherever the reader reaches the same decision again.

| Reader and starting point | Current material | Proposed page and action | Check |
| --- | --- | --- | --- |
| New or returning reader | `README.md` and `SUMMARY.md` | Shorten **User guide** to the four routes, an optional example and a topic index. Link each new page in the summary and give each procedure a useful next step. | Start once at the repository directory and once in the built book. Reach setup, first export, updates and help in one choice. |
| **Get started** · First installation on Linux | Install and connect, website installation, Setup and desktop Help | Create `install.md` following the [installation walkthrough](#install-lecturer-and-prepare-a-graph). Separate obtaining a matching pair from loading the plugin, reviewing changes, confirming installation, starting the app and connecting. Give the verified source route with prerequisites and working directory. Allow readers with both parts installed to skip ahead. | Check the backup reminder before confirmation, what review writes, the actual API controls and the connected graph name. Make no unsupported download or platform claim. |
| Author with a topic of their own | First export, Lecture and Slide editors, reader feedback on the comparison | In `first-lecture.md`, let the author choose titles, a prompt and a handout explanation. Use Two dice as an optional worked example. Carry the author's selection through Preview, PDF, revision and a second Slide. Align the home page, navigation, installation exit, demo, ribbon and CLI introductions. | Trace a second topic through both programs without relying on any example title. Keep all four tags and the visible labels distinct from example content. |
| Reader comparing a white slide with the surrounding page | Reader screenshot of Compare the two versions | Load `user-doc/screenshots.css` through `book.user-doc.toml` for the HTML user book. Frame the inline screenshots while leaving their original pixels and the zoom view alone. | Check all 27 screenshots, light and dark themes, narrow viewports, print, zoom, the website copy and the unaffected architecture book. |
| Reader exploring a prepared example | `demo.md` and the short tour | Lead with what readers can try if they already have the example. Separate the 18-slide tour from the long reference and repository build route. Keep the HTTP, reload, profile and typed-block navigation warnings beside the actions. | Check slide numbers, **Roll 100**, shared samples and prepared PDF data. Use the printed output path when it has a suffix. Avoid directing readers to delete existing output just to match an example. |
| **Write and design** · Reader learning the interface | Edit lecture settings, [ribbon controls](../../../../apps/lecturer-plugin/config/ribbon.js) and [editor guide](../../../../apps/lecturer-plugin/docs/RIBBON.md) | Create `ribbons.md` following [the ribbon walkthrough](#find-your-way-around-the-ribbons). Introduce the editor at the first pencil action in `first-lecture.md` and link back to the exercise. | Locate a field in a narrow window, change and reset a value and compare saved state in both editors. |
| Author changing content | Edit lecture settings and its footer, background and inverse sections | Create `edit.md`. Link to the ribbon introduction. Cover layout, animation, date, sources, footer, backgrounds, inverse colours, Slide references, draft recovery and retired values in worked tasks. | Compare outline and inspector saves. Check hidden parents, Title Slide exceptions, reset, and outline references versus exported numbering. |
| Author working with an image, table or code | Format content inside a Slide and Size images and other media | Create `media.md`. Show an image in a Slide, then sizing for each output, cropping, captions, references, asset reuse, code and table formatting. Link to optional conversion tools. | Compare **Fit** and **Text width**. Test a PDF-only caption and the warning before **Join**. Check the limits of untagged formatting. |
| Author reusing a design | `defaults.md` and the editor's default states | Lead with the existing two-block profile exercise. Keep the logo section, property-specific priority table, native initialization, Start values and ribbon interpretation together. Link to the owning guidance for details. | Confirm no local value, an override and clearing it in generated output. Distinguish the saved value from the final result. |
| Author adding navigation | `presentation-contents.md` | Start with three choices covering automatic Chapter openings, a placed list and the PDF contents. Keep headings, transitions, scope, images and curation with the relevant choice. Link to updates and inverse colours directly. | Follow an actual Chapter link and check the printed contents for duplication. |
| Author choosing a look | `themes.md` sections on choosing, changing colours and styling Title Slides | Put the desktop **Look** choices, reset and profile choices first. Route readers to PDF layout and the advanced catalog section. Explain the difference between window appearance and the exported Theme. | Choose and reset a theme. Compare both outputs and check references to local catalogs. |
| Author preparing a printed handout | Know the look of the PDF and the numbering and columns sections in `themes.md` | Create `handout.md`. Bring together page appearance, heading numbers, columns, wide items and breaks. Link back to Theme tokens for custom sizes and margins. | Inspect a two-column example with a wide figure, heading and page break in the PDF. |
| Author adding interaction | `app-components.md` | Start with the built-in dice example and its PDF alternative. Then explain keyboard focus, IDs, saved selections and external catalog prerequisites. | Verify navigation after a roll and the printed alternative. Distinguish an empty list from inheritance. |
| **Generate and present** · Returning presenter | First export, Keys while you present and Preview | Create `present.md`. Compare **Generate**, **Preview**, **Present**, **Generate and Present** and **Open PDF** by result and prerequisite. Cover grouping, selection, automatic updates, live and pinned links, keys and the tray. | Try one and multiple checked rows. Check a later edit with automatic updates off and on. |
| Reader looking for a file | First export, Artifacts and output settings | Create `files.md`. Begin with **Show in folder** and **Open PDF**. Follow with folder confirmation, allocated names, renames, history, retained versions and removal from the list. | Find the actual PDF and HTML entry. Confirm that removing the list entry preserves files in a disposable output folder. |
| **Help and maintenance** · Reader with a symptom | Preview and troubleshooting, configuration recovery, media prerequisites | Create `troubleshooting.md`. Index by symptom. Include connection and selection, missing or stale output, scaling, interrupted builds, conversion tools, **Problems**, **Log**, plugin diagnostics and the settings banner. | Verify warning versus error, the affected output, **Open in Logseq**, retry and what a support copy contains. Keep privacy advice beside copying. |
| Existing installation | Upgrade paragraphs, Updates and Maintain the installation | Create `updates.md`. Start with backup, paired versions and review. Cover tag rename conflicts, custom prefixes, old values, interrupted updates, options, maintenance, removal and offline licenses. Keep desktop appearance and earlier font cleanup in a separate settings section. | Walk through review and cancel on a copy. Distinguish a missing device record from an empty graph. Preserve the typed confirmation and link to release files. |
| **Reference** · Script and template authors | `command-line.md` and advanced `themes.md` | Keep CLI examples copyable, with lookup, check, generate, destinations, settings, cleanup and exit codes. Link directly to **Select an independent theme** in `themes.md` for catalog authors. Keep manifest, tokens, logo, fonts, migration and template copy examples there. | Run the printed-example tests. Check literal `publications` commands, safe token handling, destination ownership and cleanup warnings. |
| Maintainer | `releases.md` | Label the navigation entry **Release procedure for maintainers**. Retain ownership, qualification, license review, public catalog and manual publication details. Separate any machine-specific observation from general guidance. | Review against release scripts and existing evidence. Do not execute publication steps. |

## Screenshot list

Use screenshots where a reader must recognize a control, interpret a state or compare outputs. Images 1–10 cover the connection and lesson. Include the [additional installation and ribbon images](#additional-installation-and-ribbon-images) where the reader first needs them. Treat the two output images as a pair. Images 11–15 serve common editing and recovery tasks. No image is needed for a command that the reader should be able to copy.

The target names below belong under `user-doc/images/`. Source names refer to the [existing Demo scenes](../../../../demo/graph/assets/screenshots/manifest.json). “New” means capture the described state in an isolated practice graph. Use the same **Two dice** lesson throughout the walkthrough.

| File and placement | Capture decision | Proposed caption |
| --- | --- | --- |
| 1. `setup-review.png` · install, before confirmation | Recapture the current Setup review. Include the graph name, changes, backup reminder and buttons. Do not copy the schema 19 image. | “Check the graph name and proposed changes. Choose Install now when you are ready to apply them.” |
| 2. `api-server.png` · install, before copying the address | New. Show the real Logseq server controls with no token, after verifying the route. Keep the port and server status visible. | “Use the address of the running server for this graph.” |
| 3. `connection.png` · install, beside the URL and token fields | Check `app-settings-connection.png` against the current window. Reuse if accurate and safe. Keep the field names legible. | “Your port number may differ. Leave the token hidden.” |
| 4. `lecture-tag.png` · first lecture, step 1 | New. Show the page title and the actual Logseq action for selecting the installed Lecture tag. | “Apply the Lecture tag to the page that holds the lesson.” |
| 5. `lecture-outputs.png` · first lecture, step 2 | New. Include **Lecture**, **Outputs** and **Structure**. Reject the old Publication ribbon image. | “This Lecture can produce both slides and a document.” |
| 6. `question-outline.png` · first lecture, after nesting the question | New. Show the Chapter, Standard Slide, indented question and answer, with the pencil visible. Use `dice-outline.png` only as a framing reference. | “The question and answer are both inside the same Slide.” |
| 7. `answer-visibility.png` · first lecture, after setting the answer | New. Include the answer text, editor heading and selected **Document only** label. | “The answer will appear in the handout. The question stays visible in both versions.” |
| 8. `generate.png` · first lecture, at the program switch | New. Show one checked Lecture, **Slides + PDF**, a safe output path and **Generate**. Use a compact real window. If labels are too small, split selection and generation into adjacent crops. | “Check Two dice and choose Slides + PDF before you generate the files.” |
| 9. `question-slide.png` · first lecture, result | New. Capture the generated question in Preview. Show the full content area so readers can see where the slide ends. | “The audience sees the question and the three choices.” |
| 10. `answer-handout.png` · first lecture, next to the slide result | New. Use the corresponding excerpt of the PDF from the same run. | “The handout also explains why seven is the most likely sum.” |
| 11. `artifacts-pdf.png` · files, after selecting a result | New. Select the generated row before capturing **Open PDF** and **Show in folder**. | “Select the lesson to open its PDF or find the files on disk.” |
| 12. `problem-location.png` · troubleshooting, at a selected problem | New. Use a reproducible example such as a Slide with conflicting background sources in a test copy. Show the affected output, location and corrective action. Confirm the actual message before writing the caption. | “Use the Slide reference to find the block in Logseq.” |
| 13. `caption-by-output.png` · media, before joining captions | New. Show both caption fields, with the text only in the Document field. | “The picture appears in both versions. Only the handout has a caption.” |
| 14. `design-profile.png` · defaults, after assignment | New. Show the selected profile name in the Lecture editor. A profile's Theme tab alone cannot show assignment. | “The Lecture now uses Reusable card profile. Generate again to check the result.” |
| 15. `theme-choices.png` · themes, beside the output comparison | Recapture the **Look** group with the applicable Theme choices and reset action visible. | “Choose a theme for each output or return to the settings in Logseq.” |

### Additional installation and ribbon images

Include the following images alongside the original 15. Use the same image folder and capture rules. Show the real controls and a short caption. For a state comparison, stack the individual captures with a single shared explanation. Keep the written instructions usable without the images.

| Placement and file | What to capture | Proposed caption |
| --- | --- | --- |
| Before Setup · `load-plugin.png` | The verified **Load unpacked plugin** action in Logseq developer mode, before opening a file picker. | “Select the extracted folder containing package.json.” |
| Before Setup · `open-lecturer.png` | The installed toolbar button with the **Lecturer** tooltip. The existing `plugin-toolbar.png` has no visible label. | “Open Lecturer to set up the graph you are working in.” |
| After Setup · `setup-ready.png` | A current successful installation in the practice graph. Include the graph name and **Up to date**. | “Setup has finished for this graph on this device.” |
| Connection check · `connected-graph.png` | The desktop header for the same graph with no Lecture yet. | “The graph is connected. Your first Lecture will appear here after you create it.” |
| Ribbon introduction · `slide-ribbon.png` | The expanded Slide ribbon with details closed. Show its heading, tabs, all three groups and the associated Slide text. | “The heading identifies the Slide. The selected tab shows its layout and visible elements.” |
| Ribbon navigation · `find-field.png` | A narrow window with the overflow action and the field search results for Footer. Verify the actual search scope. | “Search for Footer to find the control on this Slide.” |
| Block exercise · `block-question.png` | The current **Design** tab, **Card** and **Question**, both rows of Tone symbols and the example question. The old six-colour image is obsolete. | “View changes the frame. Tone adds the question symbol.” |
| Saving · `inspector-save.png` | A staged choice and its save action in the inspector, with the selected item visible. | “Save the choice before you check the result in the desktop app.” |
| Local choices · `footer-default.png`, `footer-on.png`, `footer-off.png` | Three matching crops of the same toggle after reset, explicitly enabled and explicitly disabled. Include accessible labels in surrounding text. | “The Slide can follow the default, show the footer or hide it.” |
| Output differences · `layout-by-output.png` | Slide layout controls showing Columns for slides and linear flow in the handout. | “The slides use columns. The handout places the items one below the other.” |

### Capture, accessibility and maintenance

1. Use the matching plugin and app from the same revision, an isolated Logseq DB profile, temporary app settings, an English interface and synthetic content. Record the revision, plugin build, schema, Logseq version, display scale and theme. Use consistent light-mode framing unless the setting being explained is appearance.
2. Check candidate files with `node demo/tools/check.mjs --screenshots-only` and inspect the actual pixels. The [capture command](../../../../demo/tools/capture.mjs) can rewrite Demo assets and the manifest even when `--keep` is supplied. Run it only in a disposable checkout if refreshing a matching scene. For new scenes use the real host, app, browser and PDF viewer in the practice environment. Never change Demo inputs to stage guide images.
3. Save only reviewed PNGs in the book. Use relative Markdown paths. Crop away unrelated areas while retaining the immediate context of the control. Avoid painted labels, fabricated controls, unrelated windows, personal paths, real tokens and graph identifiers. Inspect image metadata too. Retake unsafe images with clean data.
4. Put each image immediately after the action or before a decision it explains. Provide a short alt description of the visible state and a caption explaining its meaning. For the answer example use “Visibility for the answer block is set to Document only.” Keep the worked answer in text. Stack comparisons on narrow pages. Never depend on colour, icon shape or position alone.
5. Keep a source note in a Markdown comment beside each image with its source scene or reproduction step, revision, capture environment and crop. Check the notes stay out of rendered prose. Recapture when a label, layout, default, output or warning shown changes. Review the text and image in the same edit. Keep temporary screenshots and failed captures out of the change.

## Links and supporting material

- Retain `README.md#install-and-connect` as a short route to installation and updates with the backup advice visible. The [website](../../../../website/content/installation.md) links there specifically for upgrades. Preserve `#first-export`, `#edit-lecture-settings`, `#preview-and-troubleshooting`, `#updates` and `#maintain-the-installation` as short topic headings linking to their new homes. Use these as the index below the introduction.
- Move the remaining README headings with the procedures in the page plan. Preserve their original fragment names at the destination, or add a concise linked entry under the original heading when renaming. Update local links to editing, media size and conversion tools to point directly to the new pages. In `presentation-contents.md` link directly to the updates and inverse-colours procedures. In `themes.md` link to configuration recovery. Check previously copied deep links and list any remaining changed fragments in the handoff.
- Keep `defaults.md#put-a-logo-on-the-slides`, `releases.md#publish-manually` and the existing chapter entry points used by the root README, DEVELOPMENT, LICENSES, website navigation, plugin ribbon notes and desktop README. Inspect both inline and prose references. Keep the tested text “save this as `themes/campus/manifest.yaml`” and YAML block order in `themes.md`. Update the descriptive procedure references in `apps/lecturer-plugin/tests/e2e/specs/readme-procedures.spec.mjs` to `edit.md` and `media.md` without changing test behavior.
- In `apps/lecturer-app/README.md` under Requirements, replace the contradictory version exclusion with the connection rule and identify 2.0.2 as the pinned test host. Cross-check the setup page with the existing website installation source. Leave website, arc42, CLI syntax and configuration contracts unchanged.

## Delivery order

First produce a complete path through installation, the introductory ribbon exercise, the lesson, results and the two most likely recovery steps. Test it before repeating the screenshot treatment across the book. Next move the reference material with its links in small groups. Finish with the full navigation, accessibility and regression review. Move each procedure and update its incoming links together. Keep the old page reachable until its replacement works. The [checklist](tasks.md) tracks Apply.

## Verification strategy

| Check | Method and observable outcome |
| --- | --- |
| V1 · Structure | Run the project commands below. Check every chapter is reachable, new images resolve with nonempty alt text, all moved fragments have a destination, and no drafting prompts are exposed. A missing file, dead link or unreadable essential instruction blocks completion. |
| V2 · Presentation | Inspect `build/books/user-doc/index.html`, chapter pages, `print.html` and `User documentation.md` with its assets. Check direct repository Markdown too. Try a wide screen, a 360-pixel viewport, 200% zoom, keyboard navigation, light and dark book themes and images disabled. Read every label used in the step or tighten the crop. Check comparison order and print breaks. |
| V3 · First use | On an isolated Linux setup, follow the printed install route and the lesson from a clean DB graph through the real plugin, API, desktop app, browser and generated PDF. Test a stopped server and reconnect. Verify the question in both outputs, the explanation only in PDF and the edited question after regeneration. Where practical assert the two strings in generated slide content and extracted PDF text using the existing harness. A product fixture alone cannot prove the written steps. |
| V4 · Recovery and safeguards | On disposable copies exercise review and cancel, multiple checked rows, a missing PDF, a real reported problem and a corrected run. Compare retained and current files. In the outline and inspector, test a choice, Tab from a text field, an explicit list save and a reset. Reopen each field and verify the saved value. Check the settings banner separately. Inspect destructive operations and sharing warnings without removing a real installation or sending support data. |
| V5 · Reference and regression | Run the existing suites below. Check `test_gateway.py`, `test_publish_readiness.py`, `test_problem_list.py` and the four guide readers `test_theme_tokens.py`, `test_theme_fonts.py`, `test_logos.py` and `test_slide_variant.py` under `apps/lecturer-app/tests/native/`. Include the plugin tests for Setup status, ribbon organization and ribbon saves. Exercise the isolated native procedure test separately. Verify defaults and caption results in both outputs. No dependency graph change is proposed. Existing graph tests and forbidden-edge controls remain applicable. |
| V6 · Reader trial | Invite a first-time author, a returning author and a presenter when available. Start at the guide home. Ask the first reader to connect a practice graph, produce both files and turn a question into a Card. Ask the returning author to find the safe upgrade path and the presenter to recover unavailable Preview. Avoid naming the controls. Record the first wrong turn, any prompting needed and whether they can show the result. Rewrite and retest a blocked step. A maintainer walkthrough is an inspection. Record unavailable reader trials as pending. |

Run these from the project root during implementation. The last command requires the prepared isolated Logseq harness and graphical session. Report skips explicitly.

```sh
python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py --source-only
./scripts/book.sh build
python3 openspec/schemas/ddd+arc42+user-doc/helpers/docs-check.py
npx --no-install openspec validate --all --strict
npm run check
npm test
LOGSEQ_E2E_PROFILE=readme-procedures npm --prefix apps/lecturer-plugin/tests/e2e test -- readme-procedures.spec.mjs
```

Use only the configured books and their native output paths. Treat generated files as review outputs. Record actual check results, exceptions and any unverified procedures in the change's verification record during Apply. A successful build establishes neither usability nor release approval.

