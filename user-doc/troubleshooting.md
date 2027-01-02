# Find and fix a problem

Start with the message or the action you were trying to use.

| What happened? | First check |
| --- | --- |
| The app says it is disconnected | [Server, URL and token](#the-app-cannot-connect) |
| The page is missing from Publish | [Graph, tag and Lecture type](#my-lecture-is-missing) |
| A service is unavailable | [Check programs, ports and permissions](#a-service-does-not-start) |
| Preview is unavailable | [Checked Lectures](#preview-is-unavailable) |
| There is no PDF, or a paragraph is missing | [Outputs and visibility](#my-pdf-or-part-of-it-is-missing) |
| The files look out of date | [Last successful run](#my-changes-are-missing) |
| The text looks too small | [Content size](#the-slide-looks-too-small) |
| A run reports a warning or error | [Problems and Log](#read-and-resolve-export-problems) |
| A Mermaid or Bermaid diagram fails | [Check the source blocks and diagram setup](supported-content.md#mermaid-and-bermaid) |
| A video, Draw.io diagram or SVG fails | [Conversion tools](#set-up-drawio-ffmpeg-and-chromium) |
| A banner appears above the tabs | [Settings](#configuration-recovery) |

## The app cannot connect

1. Open the intended DB graph in Logseq. In the **API** menu, choose **Start server** if it is stopped.
2. In the desktop app, choose **How to connect…** or **Settings › Connection**. Compare the address shown with the [server address and port](install.md#connect-the-desktop-app). Check the `/api` ending and the token. Keep the token private.
3. Choose **Save**, then **Logseq › Refresh** (**F5**). Check the graph name and connection in the header. Reconnect after switching graphs.

`NATIVE_DISCONNECTED` means the app could not reach Logseq. For `NATIVE_HOST_INCOMPATIBLE`, check which Logseq instance answers at that address. Use Logseq 2.x with a DB graph. The app also needs a graph identity and access to the required API reads.

## My Lecture is missing

Check the graph name in both windows. In Logseq, [tag the page title](first-lecture.md#turn-a-logseq-page-into-a-lecture) with the installed Lecture tag. If it is missing, check the prefix and [Setup status](updates.md#read-the-setup-status). After changing installed definitions, use **Logseq › Reload schema** in the desktop app.

In **Publish**, clear the search, choose the matching **Lecture type** and choose **Refresh**. For **Two dice**, choose **Presentation**.

## A Browser Pane has no destination

Open **Problems**, select the error and choose **Open in Logseq**. For “Browser Pane 4 (untitled)”, count the Browser Panes under that Browser in outline order, including panes inside Groups and tabs that start hidden. An untitled pane is a block without a title.

Choose **Page source** and [fill in the matching fields](browser-panes.md#find-a-setting-in-the-ribbon). For example, **Website** needs a **URL**. For **Local preview**, open **Connection** and set a **Port** or **Domain preset**. Remove the pane if you added it by accident. Choosing **Tab only** still requires a destination.

## A Browser Pane stays blank

For a website, try **Open … in new tab**. A working external page can still refuse embedding. Switch from Embed to Browser and regenerate if you need the open action.

For **Code server**, check the executable, the selected and enabled runtime, and the project within its session copy. For **Local preview**, check the actual service port. Reopen Preview after a session expires. See [Set up Live Coding](browser-panes.md#set-up-live-coding).

## A Project is unavailable

Refresh Publish and check the graph, selected source and exact Project ID in [Workspaces](workspaces.md). Relink moved folders. A missing Lecture override takes priority over an existing shared folder. For prepared files, check the `steps` directory and [apply Replace](project-steps.md#apply-a-step) in the intended session. After changing a binding, open Preview again. If Add reports retained files, inspect those paths before retrying.

## A service does not start

If **Services…** reports pending cleanup, note the service and session ID. Check that the original Docker engine is accessible before restarting the preview server. Lecturer checks ownership again during recovery. Avoid deleting containers based on their port or image name.

Open **Services…** for the selected Lecture after generating it. Compare the runtime IDs with Composition and the Service ID on the pane. Choose **Check all**. Enable and select each prerequisite. If the definition changed, review the new command or image and regenerate outdated slides.

For a missing executable, browse to the installed program. For a busy host port, choose `0` for automatic allocation or release the fixed port yourself. For Docker, check local engine access and prepare the image before going offline. For External, verify the address and health path. A successful connection can still leave [a blank pane](#a-browser-pane-stays-blank) if the site blocks embedding.

After a failed start, correct the settings and use [Test start](presentation-services.md). Open the presentation again from Lecturer to retry. The open page does not keep launching the failed service. Inspect **Logs** for an active local service. Remove private details before sharing any output.

## Preview is unavailable

Check the connection and enable the presentation under the Lecture's **Outputs** in Logseq. In **Publish**, choose **Presentation**, then **Select none**. Check just the Lecture you want and choose **Preview**.

The first Preview of that Lecture in this session generates slides. If it fails, read the status line and [check Problems or Show Log](#read-and-resolve-export-problems).

If the dedicated window stops responding, close it and press **Preview** again. To use your default browser, [choose Browser](present.md#choose-where-preview-opens) and retry. If Chromium is missing, Lecturer tries the default browser automatically. If that also fails, check your desktop’s default browser.

If **Present** fails while updating slides, fix the reported problem or explicitly [open the last successful slides](present.md#choose-an-action). Check for an out-of-date warning before showing them.

## My PDF or part of it is missing

Enable the document in the Lecture's **Outputs**. In the desktop app, choose **Slides + PDF** or **PDF only** and **Generate**. Preview alone updates slides. Select one Lecture to use **Open PDF**, or [find the file in Artifacts](files.md).

For a missing paragraph, check its [Visibility](ribbons.md#choose-where-content-appears) and that of its Slide and Chapter. A Title Slide normally appears only on screen. Generate again after changes.

## My changes are missing

First check the source block in Logseq. If you have just [changed its indentation](edit.md#arrange-two-items-side-by-side), compare the text after the move with what you typed. Copy any unsaved text you want to keep before leaving the editor. Generating again cannot recover text missing from the source.

If the saved block is correct, check the **Output folder** and the last run in **Log**. Choose **Generate** for the selected outputs. Reopen the files or reload the live Preview. A [pinned link](present.md) keeps showing its saved version. If a browser cannot load a slide or resource, regenerate and reload. The browser may discover a damaged resource only when it needs it.

After a failed render or compilation, the previous build may still open. After an interruption, Lecturer restores the last completed direct build before serving Preview. If the app reports an incomplete build, correct the destination problem and generate again before opening or copying files. For **Last update failed at**, choose **Show Log** and check [automatic updates](present.md).

## The slide looks too small

Preview reports **Slide content reduced to N %** when the current Slide is scaled below 95% and no availability or freshness warning takes priority. [Reduce the media size](media.md#size-images-and-other-media) or split the content between Slides. Generate again and check the same Slide.

## Read and resolve export problems

Open **Problems** after a run. The tab count shows how many issues were found. Check the affected output before using the files.

- An **error** (diamond) stops that output. Its previous build is kept.
- A **warning** (triangle) means the output was generated with a fallback. Check the result before presenting it.

Select a row. Read where the problem occurred, why it matters and what to change.

<!-- Capture: problem-location. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Full view. -->
<figure style="break-inside: avoid; margin-inline: 0">

![A Presentation warning identifies the Footer left field and the unknown placeholder {autor}.](images/problem-location.png)

<figcaption>

*The footer contains a spelling mistake. Replace `{autor}` with `{author}` in the [left footer](edit.md#fill-the-footer-of-the-slides) or clear the field. Generate again and check the warning has gone.*

</figcaption>
</figure>

A location can include a Chapter, [Slide reference](edit.md#match-a-problem-to-a-slide), title, text excerpt and field. “After Slide S6” means the block follows S6 outside a Slide. **Open in Logseq** copies a block reference and asks Logseq to show it. If needed, paste the reference into Logseq search. After moving content, generate again to refresh the locations.

The app lists up to 50 errors per output in a pass. Before the first run, **Go to Publish** returns to the selection. After a clean run, check the time shown. If the run failed before listing problems, choose **Show Log**.

### Check the log and share details safely

**Log** lists the steps, durations and result of each run in this session. Choose **Show technical details** below a failure or **Technical details** in the toolbar for all runs. **Clear** empties the Log. **Undo clear** works until the next entry. Quitting discards the Log.

**Review any copy before sharing.** Remove private information and tokens.

- **Copy for support** includes codes, outputs, Slide references, block identifiers and app version. It omits titles, text and field values.
- **Copy location** includes titles and excerpts. **Technical details** in Problems shows the selected code and identifiers.
- **Copy** in the Log includes hidden technical details. The [command line](command-line.md) also reports problems under `problems` in JSON.

For plugin issues in Logseq, open **Lecturer › Settings… › Help › Open diagnostics** or use **Lecturer: diagnostics**. Help also lists tags. Check **Appearance** for editor display options.

## Set up Draw.io, FFmpeg and Chromium

Install only the tools your lecture needs. For Draw.io drawings, install [Draw.io Desktop 32.6.1](https://github.com/jgraph/drawio-desktop/releases/tag/v32.6.1) separately and set both Draw.io values below. This applies to the Linux AppImage and the Python wheel. Neither includes FFmpeg or a browser for PDF conversion. [Mermaid and Bermaid](supported-content.md#mermaid-and-bermaid) need none of these tools.

Run `logseq-lecturer paths` to find the settings file. Check these values under `tools`.

| Setting | Needed for | Value |
| --- | --- | --- |
| `tools.ffmpeg` | Videos | The FFmpeg program. Without the setting, the app uses `ffmpeg` from the program path. |
| `tools.drawio.executable` | Draw.io diagrams | The Draw.io Desktop executable. The folder `resources` with the file `app.asar` must lie beside it. |
| `tools.drawio.version` | Draw.io diagrams | `32.6.1`. The app converts diagrams only with this version of Draw.io Desktop, the one it was tested with. |
| `tools.chromium` | Draw.io diagrams and SVG pictures with HTML labels in the PDF | Chrome or Chromium. Without the setting, the app looks for an installed one. |

Adjust these paths to match your installation. With the AppImage, replace `logseq-lecturer` with the path to your AppImage. Run the first two commands for Draw.io. The last command is only for videos when `ffmpeg` is not on the program path.

```sh
logseq-lecturer settings set tools.drawio.executable /opt/drawio/drawio
logseq-lecturer settings set tools.drawio.version 32.6.1
logseq-lecturer settings set tools.ffmpeg /usr/bin/ffmpeg
```

- `DRAWIO_TOOL_UNQUALIFIED` means the executable is missing, a setting is missing or the version differs from 32.6.1. Check both settings against the installed program.
- `MERMAID_TOOL_UNAVAILABLE` means Lecturer could not run the local diagram renderer. With the AppImage, replace it with a fresh copy from the matching release. With the wheel, [check that QuickJS-NG is available as `qjs`](supported-content.md#mermaid-and-bermaid).
- `DRAWIO_BUNDLE_UNAVAILABLE` means `resources/app.asar` is missing beside the program.
- `MEDIA_TOOL_UNAVAILABLE` can mean FFmpeg was not found.

Generate again after correcting the setting. Rebuilding an empty conversion cache entry can take longer than reusing a complete one.

## Configuration recovery

If a saved setting, YAML file or template catalog is invalid, a banner lists the problem and the temporary value the app used. Startup leaves your original file intact.

1. Choose the settings link in the banner, such as **Open Output settings**.
2. Correct the value and choose **Save**. Check whether the banner clears or lists another problem.
3. Choose **Show in Log** for details. **Dismiss** hides the banner until the next start. The Log keeps the issues for this session.

An unavailable older relative template-modules default falls back to the bundled catalog. Correct an invalid custom catalog before using it in a script or export. The desktop session's temporary fallback does not repair it.
