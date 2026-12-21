# Demo graph

The Demo graph is a Logseq DB graph that explains Logseq Lecturer with Logseq Lecturer. Its source is in `demo/graph/`, and development tools in `demo/tools/` build it in an isolated Logseq, generate its Lectures and take its screenshots. Nothing in this folder is part of a released product.

The graph "Lecturer Demo" holds four Lectures. [Explore the demo lessons](lessons.md) for a walkthrough and generation instructions.

| Lecture | Outputs | Content |
| --- | --- | --- |
| Logseq Lecturer in 18 slides | Presentation and PDF | A two-dice lesson, its Logseq outline and a printable worked example |
| Logseq Lecturer tour | Presentation and PDF | Twelve Chapters on setting up, authoring, layouts, styling, tables, media, animation, contents and sources, the demonstration App, and generating |
| Cheat sheet | PDF | The settings of the PDF on three pages, with a Design profile of its own |
| Lightning talk | Presentation | A short example without Chapters |

The Lecture Group "Lecturer demo" includes all four.

## Commands

Run the commands in the root of the repository. They need Node.js 24, the Python environment of `apps/lecturer-app` (`uv sync --frozen` there), a built plugin (`npm run build`) and a graphical session, because Logseq runs as a window.

| Command | What it does |
| --- | --- |
| `npm run demo:graph` | Validates the source and brings the Demo graph in line with it. It prints the folder of the graph. |
| `npm run demo:open` | Runs `demo:graph` and leaves the Logseq window open on the tour until you close it. |
| `npm run demo:generate` | Runs `demo:graph`, then checks and generates every Lecture with the app's command line into `output/demo/`. |
| `npm run demo:screenshots` | Runs `demo:graph`, takes the scenes of the plugin, the app and the Presentation, and updates `demo/graph/assets/screenshots/`. |
| `npm run demo:check` | Lists the screenshots that were taken for an earlier version of the product or of Logseq. Then it builds and generates in a profile of its own and checks the result: the stored blocks, repeated and changed builds, a faulty source, and the generated Slides in the browser. |
| `npm test` | Includes the checks that need no Logseq: the source format, the plan of the build, the coverage of the authoring contract and the screenshot manifest. |

The first build installs the Lecturer types into a new graph. This takes about five minutes; later builds change only what differs and take less than two minutes. Only one of these commands can run at a time, because they share one Logseq.

The isolated Logseq is the pinned version of the plugin's end-to-end harness (`apps/lecturer-plugin/tests/e2e/`). It keeps its own home directory below `apps/lecturer-plugin/.cache/logseq-e2e/`, so the Demo graph never appears among your graphs and your Logseq settings are not read. `LECTURER_DEMO_PROFILE` names the profile; the default is `lecturer-demo`, and `demo:check` uses `lecturer-demo-check`.

To look at the graph in Logseq, run `npm run demo:open`. Do not open a Chapter, a Slide or a typed block as a view of its own: the plugin currently freezes Logseq then (`todo.md`, entry P2).

## The source

```text
demo/graph/
  graph.yaml            the name of the graph, its namespace and its pages
  tour.yaml             the Lecture page of the tour; it includes tour/*.yaml
  tour/NN-*.yaml        one file per Chapter
  short-tour.yaml       the separate introductory lesson and its handout
  handouts.yaml         the page "Handouts" with the Cheat sheet and the Lightning talk
  profile.yaml          the Design profiles "Demo" and "Demo handout"
  sources.yaml          the Source pages that the tour cites
  group.yaml            the Lecture Group
  exclusions.yaml       types, fields and choices that the graph does not use, each with its reason
  assets/               pictures, the diagram, the video and the screenshots
```

A page file names a page, and every entry below it is one Logseq block. An entry has exactly one type key or content key, whose value is its text:

```yaml
- slide: Columns                 # a type key: chapter, slide, block, group, table, ...
  id: layouts-columns            # optional; needed for references and for scenes
  set: { slide_layout: columns, layout_ratio: one-two }
  children:
    - text: "Plain text with a reference to [[@fig-pipeline]]."
    - image: images/wide.png     # content keys: text, code, math, image, video, diagram
      alt: A wide picture
      set: { presentation_media_size: fit }
```

- `set` holds fields of the authoring contract (`apps/lecturer-plugin/docs/authoring-contract.json`) by their keys. A choice is written with its key, a reference to another entry as `"@id"`, and a file of `assets/` as `asset:path`.
- `[[@id]]` in a text becomes a link to the entry with that `id`.
- An `image`, `video` or `diagram` entry is stored as a block that links an asset block on the page "Media library", because Logseq keeps a file once per graph and several Slides show the same file. `native: true` stores the entry as the asset block itself, as a file dropped into Logseq is; this needs a file that no other entry uses and takes no caption.
- `demonstrates` marks an entry that a check looks for, for example the Slide that is too full on purpose.

Every block has a UUID that is derived from its `id` or its position, so a build updates blocks in place and removes blocks that the source no longer contains. `npm test` fails when the source uses a key or a choice that the contract does not have, and when a type, a field or a choice of the contract is neither used nor listed in `exclusions.yaml`.

## Screenshots

The pictures in `assets/screenshots/` show the plugin in the isolated Logseq, the desktop app and the generated Presentation. `manifest.json` lists each file with its scene, its surface, the product version, the Logseq version and its SHA-256. `npm run demo:screenshots` takes every scene again and replaces a file only when its pixels differ, so an unchanged product leaves the folder unchanged.

```sh
npm run demo:screenshots                              # every scene
npm run demo:screenshots -- --only plugin-ribbon      # the scenes whose file name contains the text
npm run demo:screenshots -- --surface app --keep /tmp/scenes
```

The scenes are lists at the top of `demo/tools/capture-plugin.mjs`, `capture-setup.mjs`, `capture-app.mjs` and `capture-preview.mjs`. The app scenes run the real app in a nested X server (Xephyr, package `xserver-xephyr`, with `xdpyinfo` and ImageMagick's `import`), with a home directory of its own, so no other window and no personal setting can appear in a picture. The nested server has no window manager, so the windows of the app have no title bar, and the explanation that the app shows for the control with keyboard focus is closed before each picture. The Setup scenes before and during an installation use a profile that is created anew on every run.

Three pictures show a moment of a run and therefore differ after every capture: `plugin-setup-progress.png` (the step of the installation), `app-publish-running.png` (the step and the seconds of the generation) and `app-artifacts.png` (the time of the generation). `plugin-setup-installed.png` shows the time of the last check of the installation and changes when the graph is built in a new profile.

Take the pictures for a commit from a graph in a new profile: a page that a build removes stays in Logseq's recycle bin, and the app lists a Lecture from there (`todo.md`, entry A2). Remove the folder of the profile `lecturer-demo` below `apps/lecturer-plugin/.cache/logseq-e2e/` to start anew, and remove `output/demo` with it: the app keeps the build folder of a Lecture for the graph that it was generated from, so the Lectures of the new graph would get folders whose names end in `_2`.

When a scene of the plugin fails, the directory of `--keep` receives `failure-plugin.png`, the Logseq window of that moment, and the log names the block that the scene waited for.

Look at every changed picture before you commit it.

After a source change, generate and read both tour PDFs and the cheat sheet in full. The short tour uses a prepared sample from `preview-experiment.png` in `assets/diagrams/dice-sample.svg`. Check that the counts, the worked mean and the text agree if the sample changes. Live rolls belong to one browser window.

Refresh the short tour’s five Logseq views, live chart and speaker view with `npm run demo:screenshots -- --only dice-`. The printed illustration comes directly from the generated PDF. Render the first PDF page and crop from “Roll the dice” through the interpretation below the chart (`dice-handout`). The speaker clock and timer vary between captures. Regenerate and check Slides 8, 9, 13, 14 and 15. These fixed examples allow the comparison to work even when a viewer skips the experiment.

On Slide 8 each screenshot uses `presentation_figure_caption` for the label below the image. Only the compact view appears in the handout, where `document_figure_caption` explains the two columns. Check that the three views are numbered in order and that Slide 9 keeps the chart in place when the ribbon appears. Check the printed captions and the sources for reveal.js and Typst alongside the links on Slide 17.

Three behaviours of the app decide how the cheat sheet is built (`todo.md`, entries A10 to A12):

- The plugin makes the first Slide of a Lecture a Title Slide, and a PDF does not print a Title Slide. The first Slide of the cheat sheet therefore sets `slide_type: standard`.
- In a PDF with two text columns, an element with `all_columns` and an element with `document_columns: 1` run across the page where they stand, and the text above them is divided between both columns only when it fits on the rest of its page. The first page of the cheat sheet is therefore kept short enough for its figure and its layout across both columns; a longer text there moves the layout to a page of its own, because the next Chapter starts a page.
- A default view and tone on a Design profile or a Chapter also apply to the texts in table cells, to pictures and to code.

## Known limits

`todo.md` in the root of the repository lists the problems of the app and the plugin that the Demo graph met, with what the graph does about each of them. Any warning or error of `check --strict` or `generate` fails `demo:generate`. The information with which the app says that the PDF shows a feature of the Presentation in another form is counted per code and printed.
