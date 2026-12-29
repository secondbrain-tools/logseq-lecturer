# Preview, present and update slides

Open **Publish** in the desktop app. For a single lesson, choose **Presentation** under **Lecture type** and check its box. The status line explains why an action is unavailable. You can also focus a button or rest the pointer on it to see the reason.

## Choose an action

| I want to… | Action | What happens |
| --- | --- | --- |
| Write files to the output folder | **Generate** · Ctrl+Enter | Updates the checked Lectures using the selected outputs. |
| Check slides while editing | **Preview** · Ctrl+P | Opens one Presentation in a browser. The first Preview of that Lecture in this app session generates slides. |
| Show the existing slides in class | **Present** · Ctrl+Shift+P | Opens the presentation window. The slides must already exist. |
| Show the latest version | **Generate and Present** · Ctrl+Shift+Enter | Updates the slides if necessary, then presents them. When the Log says “Lecture unchanged”, the existing slides open. |
| Read a generated handout | **Publish › Open PDF** · Ctrl+O | Opens the existing PDF for one selected Lecture. |

**Preview** requests slides only. To update the handout as well, choose **Slides + PDF** and **Generate**. See [the first export](first-lecture.md#generate-both-files) or [find your saved files](files.md).

**Help › Keyboard shortcuts** lists the desktop shortcuts. The header shows the Logseq connection, preview server and presentation window. Select a status for its actions. The preview server starts with the first Preview.

## Find and select Lectures

Choose **Presentation**, **Document** or **Lecture group** under **Lecture type**. Use **Search** to narrow the list. Click one row and Shift-click another to check a range. **Select all** and **Select none** affect the rows shown.

In **Presentation**, turn on **Group by parent page** to browse the Logseq hierarchy. Expand a group or use the buttons beside the switch to open or close all groups. Search opens matching groups until you clear it. A Presentation on a block appears under its page. Look under **Ungrouped** for top-level items.

After moving a Lecture in Logseq, choose **Refresh**. The selection follows it between groups and the flat list. The app remembers the grouping, expanded groups, **Outputs** and **Auto-generate on change**.

## Follow changes in Preview

Later previews of the same Lecture open the existing slides unless the selected folder has no presentation yet. After you edit, choose **Generate** or turn on **Auto-generate on change** next to **Outputs**. Keep the correct graph open and check that the Lecture enables the Presentation output.

Turning on automatic generation starts one run. After that, a change to a selected Lecture, a page or block it uses, a file or a template can trigger another run. A change to an edit timestamp alone does not. When you restart the app, automatic generation resumes once Generate is ready.

If another Lecturer window is already watching a selected Lecture in the same output location, automatic generation stays off in the second window. Selecting a Lecture already watched elsewhere also turns off automatic generation in that window. To switch windows, turn off **Auto-generate on change** in the first window, then turn it on in the second. Check the [tray](#watch-the-app-from-the-tray) for a hidden window.

With **Slides + PDF** selected and both outputs enabled, automatic generation updates Preview as soon as the slides are ready. **Open PDF** may still show the previous handout while the new one compiles. Wait for the run to finish before sharing the PDF. If compilation fails, the updated slides stay available. Choose **Show Log**, correct the problem and generate again.

If you [keep generation history](files.md#keep-earlier-versions), an edit that changes both outputs can save two versions. Manual **Generate** still publishes both outputs together.

Each automatic run has its own Log section with the reason. The app normally checks every 200 ms and waits 100 ms after the last edit in a burst. You can change both intervals in Settings. If several edits in a row interrupt generation before the slides are ready, the app briefly waits before trying again. Preview keeps showing the last available slides during the wait. If **Last update failed at** appears, choose **Show Log**. The message remains until a successful automatic run or until you turn the switch off.

### Return to the same slide

The live Preview address stays the same when you rename a Lecture. Its ending, for example `#/7`, identifies a slide position and can include a step within that slide. Reloading or updating keeps the position. If you delete the slide, the next one takes its place. If there are fewer slides, Preview shows the last one.

You can bookmark the address while the server uses the same port. A pinned link opens a [saved version](files.md#keep-earlier-versions) while it is retained.

## Keys while you present

With Suite Default, use these keys in the presentation window.

| Key | Effect |
| --- | --- |
| `q` | Switches the laser pointer on and off. |
| `r` | Switches rectangle drawing on and off. Drag to draw a rectangle around what you want to point out. |
| `c` | Clears the rectangles of the current Slide. |
| `^` | Opens the menu that scales the presentation horizontally and vertically. `^` or Escape closes it. |

These shortcuts are inactive while a text field has focus or Ctrl, Alt or Cmd is held. Use the arrow keys or **Space** to advance. For an interactive demo, see [how to resume navigation](app-components.md#navigate-after-using-a-component).

## Watch the app from the tray

Click the tray icon to hide or show the window. Right-click for **Generate**, **Auto-generate on change**, **Settings…** and **Quit**. The tooltip gives the connection status and recent problems.

| Badge | Meaning |
| --- | --- |
| Crossed circle | Logseq is disconnected. |
| Moving badge | Generation is running. |
| Red diamond | A run failed or reported an error. |
| Amber triangle | A run reported warnings. |
| Circular arrow | Automatic generation is on. |

Only the highest priority badge appears. **Show the window when an automatic update has problems** normally brings the window back for a failed automatic run or error. Warnings and manual runs only update the icon. Change this in the tray menu or **File › Settings… › Auto-generate**.

Under **File › Settings… › Appearance**, choose whether to show the icon and **Minimize to the tray**. If the desktop has no tray, the app minimizes normally. On GNOME the AppIndicator extension provides the tray.
