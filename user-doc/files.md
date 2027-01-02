# Find your generated files

Open **Artifacts** in the desktop app. Select the row for your Lecture to enable its actions.

<!-- Capture: artifacts-pdf. Desktop fixture with the Practice example, c95f6da with streamline-desktop-preview-and-present, Lecturer 0.11.0, Linux, English, light, 96 DPI. Crop 1080x225+0+0. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The selected Two dice row in Artifacts shows Slides and PDF up to date. Open PDF and Show in folder are available.](images/artifacts-pdf.png)

<figcaption>

*Choose Show in folder to find both outputs from this run.*

</figcaption>
</figure>

- **Open PDF** opens the handout. **Present existing slides** opens the selected slides without generating. Check the status before class. For a row with slides, Enter or a double-click does the same thing.
- **Show in folder** takes you to the files on disk.
- **Remove from list** removes the entry and leaves the files on disk.

Keep your edits in Logseq or in your source templates. Generating again can replace the files in the build folder.

## Find output from another Workspace

Use the filter in **Artifacts** to inspect another Workspace or one of its sources. Choose **all outputs** for the Workspace to see its default output and each configured source folder together. If the same Lecture appears twice, check the folder beside its name. Select a row and choose **Open PDF**. Publish keeps its active selection. **Current output** returns to the current folder. In [Workspaces](workspaces.md), choose a relative output folder for the Workspace or enter a source-specific override. Select that source in Publish to use its override. Keep output separate from project material.

## Choose a folder before generating

1. On **Publish**, use **Change…** beside **Output folder**. If you type a path, press **Return** or leave the field to apply it. Until then the previous folder stays in use.
2. Confirm creation if the folder does not exist. Under **Outputs**, choose the files you need.
3. Choose **Generate**. Follow the progress bar and step name. With several Lectures, the app also names the current one. The **Log** shows the duration of each step and the output location.

A row marked **up to date**, **out of date** or **not generated** describes the recorded generation in that folder. Later edits in Logseq may still need a new run. Check the problem count beside the status.

## Understand the folder names

With the default settings, a Lecture called **Two dice** in a graph called **Practice** might use these paths inside your output folder.

```text
builds/practice/two-dice/
    presentation/index.html
    document/Two dice.pdf
```

Keep the whole presentation directory together. Use [Preview](present.md) for interactive slides. Opening the HTML file directly can prevent a browser from loading interactive components.

Under **File › Settings… › Output**, set **Default output folder** for the main window. A folder already chosen in the window stays selected. **Include graph name in output folders** starts on and **Parent folders** starts at zero. Turn the first option off and set the depth to 2 to include the two nearest named parent pages or blocks instead.

Lecturer uses graph and Lecture identifiers to recognize existing work. If a folder name is taken, it tries `_2`, `_3` and so on. A rename or move in Logseq keeps the assigned folder. The PDF uses the new title with unsafe filename characters removed. The previous generated PDF is removed after its replacement is installed.

To apply a new folder layout to a previously generated Lecture, choose a new output folder. The earlier files stay on disk. For a single build at an exact path, see [the command line](command-line.md#put-one-build-in-a-folder-of-your-choice).

## Keep earlier versions

Enable **Keep generation history** in **File › Settings… › Output** to retain versions under `artifacts/`. Existing pinned links continue to open saved versions after you turn history off, for as long as those versions are retained.
