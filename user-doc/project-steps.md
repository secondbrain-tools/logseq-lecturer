# Introduce prepared files during a demonstration

For a single project throughout a talk, [assign a Project](workspaces.md#configure-a-project) in **Working copy** or **Local folder** mode and leave **Project action** empty. For a hands-on session, use **Prepared steps** to introduce data and a solution when the class is ready.

## Prepare the folders

Use **Open folder** on the Project. Inside it, prepare one directory per step. For example, put a starter page in `steps/starter/index.html`, a CSV file in `steps/data/samples.csv` and the finished page in `steps/solution/index.html`. **Keep solutions, passwords and personal material out of generated files and runtime resources.** A terminal running as you can still access other folders. Use only trusted code and a private computer.

## Set up four Slides

Use the matching plugin and app and run **Install schema** for the Project fields through revision 33. Add a Code server Browser Pane to each Slide. Under **Connection**, choose **Workspace project** and enter `sampling` as the **Project ID**. Use **Browser session** and **Page key** consistently for a [shared live page](browser-panes.md). Use short IDs of up to 64 letters, digits, hyphens or underscores, starting with a letter or digit. Keep capitalization consistent.

| Slide | Project action | Step | Result when you request it |
| --- | --- | --- | --- |
| Start | Replace | `starter` | Opens the starter copy. |
| Experiment | Continue | Leave empty | Keeps the editor and your edits. |
| Measurements | Add | `data` | Adds the CSV to your current files. |
| Discuss | Replace | `solution` | Opens a fresh copy of the solution. |

<!-- Capture: project-starter. Follow the adjacent steps in the Signals example. 29261a2, Lecturer 0.11.0, plugin 5dce051f9cb35991, schema 33 fields in an isolated Logseq 2.0.2 graph, Linux, English, light, 100%. Ribbon only. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The Connection tab shows Project ID sampling, Project action Replace and Step starter.](images/project-starter.png)

<figcaption>

*For the first Slide, enter the folder name starter. Apply the step from Services when you want to open the copy.*

</figcaption>
</figure>

Include `code-server` in Composition. For a second pane showing a web page, also include `vite`, select **Service** on that pane and set **Service ID** to `vite`. Use automatic ports and [review the services](presentation-services.md). Select the matching source in Publish and open Preview. Each Project using **Prepared steps** needs a **Replace** in this Lecture. The pending editor waits for the first Replace.

## Apply a step

1. In the desktop app select the Lecture, open **Services…**, choose **Code Server** and find the session for the open presentation. Use **Refresh** if needed.
2. Select the Slide and step. Choose **Apply project step…**. Navigation alone never applies a step.
3. For **Replace**, save anything you want to keep outside the session first. **Switching copies can lose edits and unsaved buffers.** Review the selected step and confirm or cancel.
4. For **Add**, check the conflicting paths. Cancel to fix the material, or confirm to skip all conflicts. Existing files are preserved. If the files change during review, inspect the working folder and review again.

Allow a few seconds for the pane to update. Continue and Add retain the editor. A separate presentation needs its own initialization. Copy out any work you need before ending the session. A pinned presentation preserves its instructions. Rehearsal files still come from the selected local Project.
