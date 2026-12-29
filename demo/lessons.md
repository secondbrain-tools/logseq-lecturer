# Explore the demo lessons

Start with **Logseq Lecturer in 18 slides** to try an interactive lesson. Use **Logseq Lecturer tour** as a longer reference when you want to compare settings. Both include a PDF so you can see what readers get on paper.

To try just the interactive part, [open the standalone dice App](https://logseq-lecturer.pages.dev/examples/dice/). Switch between its three views and expand **How the components mount** to inspect the code. The Presentation mounts those same web components on Slides 3, 4 and 6. See [Add interactive components](../user-doc/app-components.md) to use an existing App or build your own outside Logseq.

If you have the generated files, start below. If you have the source repository, [generate the examples](#generate-the-lectures) first. You can also [create your own presentation](../user-doc/first-lecture.md) without building the demo.

## Try the short tour

Use **Preview** in the app or serve the generated `presentation` directory over HTTP. Browsers can block the interactive components when you open `index.html` directly from disk. For example, with Python 3 available, run this command from the repository root and open [the local Presentation](http://127.0.0.1:8000/) in a browser. Adjust the folder name if the build has a numbered suffix. Press Ctrl+C in the terminal when you finish.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory output/demo/builds/logseq-lecturer-in-18-slides/presentation
```

Keep the same browser window open. Reloading clears your sample.

On Slide 3, guess which sum will come up most often. Leave two dice selected and press **Roll** a few times or **Roll 100** for a batch. Watch each pair land above its sum. You can add up to 300 samples in a run. On Slide 4, compare the tallest bar with your guess. Select a bar and turn on **Expected** to compare it with fair dice. Use **Replay** to revisit the same rolls. Slide 6 shows the mean of those same rolls.

On Slide 8, advance twice to compare the plain Logseq outline, the compact controls and the Slide ribbon. On Slide 9, advance to reveal **Layout options** for the histogram. On Slide 11, click the grid and [try the drawing tools](../user-doc/present-live.md#enlarge-an-image). Click again to return.

On Slide 12, advance once to move the highlight from the Python function to the lines that count sevens. Slide 13 compares a screenshot of the live chart with the accompanying PDF. The PDF uses a custom chart of 300 sample rolls, so everyone reading the handout can check the same calculation.

On Slide 14, match the numbered highlights to the settings that control where each block appears. On Slide 15, press **S** to [open speaker view](../user-doc/present-live.md#open-speaker-view). Find the note below the timer, then move back one slide to see the note change.

For the full collection of settings, open **Logseq Lecturer tour**. Its Chapter "Interactive components" includes a second way to compare histograms.

## What the tour shows

| Chapter | Shows |
| --- | --- |
| 1 What Logseq Lecturer is | The two programs, a diagram with a caption, speaker notes, a placed list of the Chapters |
| 2 Set up | Loading the plugin, Setup, the connection of the app, the first generation |
| 3 Author in Logseq | Types, the ribbon, Visibility, the Lecture and its Design profile, Start values |
| 4 Layouts | One Slide for each layout, tracks and gaps, placement and alignment, nested Groups, Slides without title or frame |
| 5 Views, tones and text | General and teaching Tones, the same Card with a question, exercise or solution, a value for one output only, colours, spacing, font sizes, backgrounds, presets |
| 6 Tables | Outline tables and Markdown tables with their views, widths, merged cells and pictures |
| 7 Media, code and math | Picture sizes, cropping, alignment, shadow and border, video, a diagram, code, formulas, a Slide that is too full |
| 8 Animation | Reveal effects and their order, sequences, automatic advance, transitions, Auto-Animate |
| 9 Contents and sources | Chapter openings, placed lists, numbering, citations and bibliographies |
| 10 Interactive components | The built-in App `lecturer-demo` with one experiment on several Slides, and what the PDF shows instead |
| 11 Generate and present | The Publish tab, a run, Problems and Artifacts, Preview and Present, keys, the command line |
| 12 Closing | What the PDF keeps and replaces, and the sources of the tour |

The three-page **Cheat sheet** shows PDF columns, breaks, numbered headings, the table of contents and document layouts. On the first page, look for items that span both columns. The last Slide switches back to one column on page two. **Lightning talk** shows a presentation without Chapters.

## Generate the Lectures

To build the examples, you need a checkout of the repository, Node.js 24, the Python environment of the Lecturer app (`uv sync --frozen` in `apps/lecturer-app`), a built plugin (`npm run build`) and a graphical session. FFmpeg is needed for the Slides with video.

In the root of the repository, run the following command.

```sh
npm run demo:generate
```

The command starts a Logseq of its own, separate from your Logseq and your graphs. It builds the graph "Lecturer Demo" from the files in `demo/graph/`, checks its Lectures and generates them. The first run installs the Lecturer types into the new graph and takes about twelve minutes. Later runs take a few minutes. A Logseq window is open during that time. Leave it alone until the command ends.

The command prints the actual folder for each Lecture. The table shows typical paths.

| Lecture | Open |
| --- | --- |
| Logseq Lecturer in 18 slides | `output/demo/builds/logseq-lecturer-in-18-slides/presentation/index.html` and `document/Logseq Lecturer in 18 slides.pdf` |
| Logseq Lecturer tour | `output/demo/builds/logseq-lecturer-tour/presentation/index.html` and `document/Logseq Lecturer tour.pdf` |
| Cheat sheet | `output/demo/builds/cheat-sheet/document/Cheat sheet.pdf` |
| Lightning talk | `output/demo/builds/lightning-talk/presentation/index.html` |

If you build the graph in another profile, the folder name may end in `_2`. Use the path the command prints. Keep any earlier builds you need.

A notice can explain how the PDF represents a slide feature, such as a single frame for a video. Check any reported problems before using the files.

## Look at the graph in Logseq

**Stay on the page and scroll.** Opening a Chapter, Slide or another typed block as a separate view by clicking its bullet can make Logseq stop responding. Use the pencil beside the block to inspect its ribbon.

```sh
npm run demo:open
```

The command brings the graph up to date and leaves its Logseq open on the page "Logseq Lecturer tour". Each Slide of the Presentation is a block of that page, with its type, its settings and its children. Click the pencil beside a block to see its settings in the ribbon. Close the Logseq window to end the command.

To inspect the shorter example, use Logseq's page search to open **Logseq Lecturer in 18 slides**. Its outline is in `demo/graph/short-tour.yaml`.

The command uses an isolated profile. Copying this graph to a personal Logseq profile has not been tested.

## Change the graph

Edit the source in `demo/graph/`. The repository's `demo/README.md` describes the format and the screenshot command `npm run demo:screenshots`. Run `npm run demo:generate` again and reload the presentation. Use `npm test` to check for unknown settings.
