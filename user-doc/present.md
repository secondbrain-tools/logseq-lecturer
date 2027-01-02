# Generate, preview and update slides

Open **Publish** in the desktop app. For a single lesson, choose **Presentation** under **Lecture type** and check its box. The status line explains why an action is unavailable. You can also focus a button or rest the pointer on it to see the reason.

For a demonstration with an editor or web app, [prepare the services](presentation-services.md) on the computer that will present the slides.

## Choose an action

| I want to… | Action | What happens |
| --- | --- | --- |
| Write files to the output folder | **Generate** · Ctrl+Enter | Updates the checked Lectures using the selected outputs. |
| Check slides while editing | **Preview** · Ctrl+P | Opens a live Preview. The first Preview of that Lecture in this app session generates slides. |
| Show the latest version | **Present** · Ctrl+Shift+P or Ctrl+Shift+Enter | Checks for changes, updates slides if necessary and opens the presentation window. |
| Show the last successful export | **Present ▾ → Present existing slides** | Opens the available slides without generating. They can be out of date. |
| Read a generated handout | **Publish › Open PDF** · Ctrl+O | Opens the existing PDF for one selected Lecture. |

**Present** runs **Generate and Present**. If the Log says “Lecture unchanged”, the existing slides open. If you cancel or generation fails, no presentation opens. To use the last successful slides anyway, open the arrow beside **Present** and choose **Present existing slides**. This choice applies once.

**Preview** and **Present** request slides only, even when **PDF only** is selected. To update the handout as well, choose **Slides + PDF** and **Generate**. See [the first export](first-lecture.md#generate-both-files) or [find your saved files](files.md).

Ready to present? [Present your slides](present-live.md) covers keyboard shortcuts, the laser pointer, drawing tools and speaker notes.

**Help › Keyboard shortcuts** lists the desktop shortcuts. The header shows the Logseq connection, preview server and presentation window. Select a status for its actions. The preview server starts with the first Preview.

## Find and select Lectures

Use the header switcher to choose a [Workspace](workspaces.md) for a course or workshop. **No workspace** restores your independent selection.

Choose **Presentation**, **Document** or **Lecture group** under **Lecture type**. Use **Search** to narrow the list. Click one row and Shift-click another to check a range. **Select all** and **Select none** affect the rows shown.

In **Presentation**, turn on **Group by parent page** to browse the Logseq hierarchy. Expand a group or use the buttons beside the switch to open or close all groups. Search opens matching groups until you clear it. A Presentation on a block appears under its page. Look under **Ungrouped** for top-level items.

After moving a Lecture in Logseq, choose **Refresh**. The selection follows it between groups and the flat list. The app remembers the grouping, expanded groups, **Outputs** and **Auto-generate on change**.

For editor and preview panes, [set up Live Coding](browser-panes.md#set-up-live-coding) before opening the presentation.

## Choose where Preview opens

Open the arrow beside **Preview** or use **Publish → Preview destination**. Your choice applies the next time you press **Preview** or Ctrl+P. Lecturer remembers it after you quit.

- **Single Window** is the default. Place the window beside Logseq. Press Ctrl+P again to return to the same slide and step. If you closed the window, Lecturer opens another one. To switch Lectures, check only the new Lecture and press **Preview**. Save any edits you need from a [temporary demonstration project](presentation-services.md) before switching.
- **Browser** sends the live link to your default browser. Choose this to see the address bar or bookmark a slide. Your browser decides how to open the link.

Single Window uses Chromium. If Lecturer cannot find a usable Chromium executable, it opens Preview in your default browser for that request and explains the change in the status line. The selected destination stays the same.

Changing the choice leaves open windows alone. Quitting Lecturer closes its dedicated Preview window. The presentation window opened with **Present** is separate.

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
