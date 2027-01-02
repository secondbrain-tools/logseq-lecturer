# Organize a course, talk or workshop

A Workspace keeps the Lectures, local demonstration projects and output choices for one event together. A single Lecture can appear in several Workspaces. For a one-off talk, **No workspace** keeps the ordinary Publish workflow.

For example, your **Signals** Lecture can use the Project ID `sampling` every semester. In **SS 2027**, assign that ID to this year's starter files. In a workshop, assign it to a smaller example. The Lecture stays in Logseq. You choose the folders in the desktop app and can [browse each event's outputs in Artifacts](files.md#find-output-from-another-workspace).

## Start with an existing group

1. Open **Workspaces** with **Ctrl+5**. Choose **New…**, pick a folder for the course and give it a name such as **SS 2027**. To reopen a Workspace, choose **Open…** and select the folder containing `.lecturer`.

<!-- Capture: workspace-start. Follow the adjacent steps in the Signals example. 29261a2, Lecturer 0.11.0, desktop app with temporary settings and sample data, Linux, English, light, 100%. Top of the Workspaces tab. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The new SS 2027 Workspace shows an output folder, zero sources and the Add source button.](images/workspace-start.png)

<figcaption>

*Select the Workspace name to add a source. You can finish setting up the Workspace before activating it.*

</figcaption>
</figure>

2. Select the Workspace and choose **Add source…**. Pick a parent page, a Lecture group or an individual Lecture. Alternatively, in **Publish** right-click the corresponding row or press **Shift+F10** and choose **Add to** followed by the Workspace name. **From selection…** starts a new Workspace with the currently checked Lectures or groups.

<!-- Capture: workspace-source. Follow the adjacent steps in the Signals example. 29261a2, Lecturer 0.11.0, desktop app with temporary settings and sample data, Linux, English, light, 100%. Source picker without the window frame. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The source picker lists the Signals lab Lecture group, the Signals Lecture and the Signal processing parent page.](images/workspace-source.png)

<figcaption>

*Choose Signals lab to assign a Project to the whole Lecture group.*

</figcaption>
</figure>

3. Expand the source. Its details list the Lectures. A parent page follows the page hierarchy. A Lecture group keeps its curated order. Use **Refresh** in Publish after editing Logseq. A missing source needs the original graph or an explicit **Reassign…**.
4. Select the Workspace name and choose **Activate** or use the switcher beside the graph name.

In Publish, choose **Workspace**, a specific source or **All Lectures**. **Show projects** adds the Project IDs next to the readiness information. For a Lecture used twice, choose its source before opening it. Changing sources keeps **Document** selected if you are preparing PDFs. Switching to **Lecture group** shows all groups in the graph and returns to the Workspace output folder. To publish a group to its own folder, choose that group as the source in **Presentation** or **Document**.

Selecting a row in Workspaces only changes the details you see. You can prepare next semester during a class. A running presentation keeps its original files. The switcher restores your last selection and preferences, including the independent selection for **No workspace**.

## Configure a Project

Use matching builds of the plugin and desktop app and run **Install schema** first. [Set up code-server](presentation-services.md#set-up-code-server) with **Local** execution and include `code-server` in the Lecture's [Composition](app-components.md#manage-artifact-selections-in-logseq).

In Logseq, [add a Browser Pane](browser-panes.md#place-a-page) and choose **Code server** as its **Page source**. Under **Connection**, set **Project source** to **Workspace project** and **Project ID** to a short name such as `sampling`. Leave **Project action** empty for a single folder. The ID is the only name you need in the graph. Choose the folder in the next step.

<!-- Capture: workspace-reference. Follow the adjacent steps in the Signals example. 29261a2, Lecturer 0.11.0, plugin 5dce051f9cb35991, schema 33 fields in an isolated Logseq 2.0.2 graph, Linux, English, light, 100%. Ribbon only. -->
<figure style="break-inside: avoid; margin-inline: 0">

![On the Connection tab, Workspace project is selected, Project ID is sampling and no action is selected.](images/workspace-reference.png)

<figcaption>

*Use the same ID in Logseq and Workspaces. The folder can change from one semester to the next.*

</figcaption>
</figure>

After refreshing Publish, open the source in Workspaces. Select the unconfigured ID or choose **Add project…**. Choose a working mode before choosing a folder.

<!-- Capture: workspace-assignment. Follow the adjacent steps in the Signals example. 29261a2, Lecturer 0.11.0, desktop app with temporary settings and sample data, Linux, English, light, 100%. Top of the Workspaces tab. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The unconfigured sampling entry is nested under SS 2027 and Signals lab. The details show Source default and Working copy.](images/workspace-assignment.png)

<figcaption>

*Choose Copy folder to bring starter files into this Workspace. Working copy gives the presentation a temporary copy of those files.*

</figcaption>
</figure>

| Mode | Where saved edits go |
| --- | --- |
| Working copy | A temporary copy for this presentation. Save files elsewhere before closing if you need them later. |
| Local folder | The original folder. Review the exact location before opening. **Saved edits persist and affect everyone using that folder.** |
| Prepared steps | A temporary folder initialized on request. Follow [Introduce prepared files](project-steps.md). |

**Link folder…** remembers a location on this computer. **Copy folder…** creates a separate source inside the Workspace. **Empty folder…** creates a place for files you add yourself. **Assign existing…** reuses a configured Project. **Defer** leaves the requirement open. Use **Open folder** to browse the actual files with your file manager.

Choose **Shared projects** for a default. A source assignment takes precedence. To change one Lecture, select its override in the Project details and assign a folder or an existing Project. Remove the assignment to use the next default. If a folder is missing, review the assignment instead of relying on a different folder being chosen.

For a web example, include `vite` in Composition and add a second Browser Pane with **Page source → Service** and **Service ID** set to `vite`. [Enable Vite locally](presentation-services.md#try-the-included-exercise). In the Project details, select **Request Vite alongside Code Server** and save. Use [Test project](presentation-services.md#test-a-workspace-project) before class. **Ready** in the tree describes the folder and requested steps. The service test checks the programs.

<!-- Capture: workspace-ready. Follow the adjacent steps in the Signals example. 29261a2, Lecturer 0.11.0, desktop app with temporary settings and sample data, Linux, English, light, 100%. Top of the Workspaces tab. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The sampling Project under Signals lab is Ready. Request Vite alongside Code Server is checked and Test project is available.](images/workspace-ready.png)

<figcaption>

*Choose Test project to check the editor and preview together before presenting.*

</figcaption>
</figure>

## Prepare another event

Choose **Duplicate…** and review the sources, Project definitions, files, template preferences and service choices. Give the copy a new name and an unused folder. Copying prepared files makes a separate starter for the new event. By default, links to originals need a new assignment. Only keep a shared link if edits should affect both events.

<!-- Capture: workspace-duplicate. Follow the adjacent steps in the Signals example. 29261a2, Lecturer 0.11.0, desktop app with temporary settings and sample data, Linux, English, light, 100%. Duplicate dialog without the window frame. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The duplicate is named SS 2028. Copy prepared and working files is checked. Review links to shared originals is unchecked.](images/workspace-duplicate.png)

<figcaption>

*Copy the starter files to give the next cohort an independent example. Check the list of sources and Projects before choosing OK.*

</figcaption>
</figure>

The new Workspace starts with fresh output. Activating it never fills missing Projects automatically. **Remove from list…** unregisters the Workspace and leaves files and the graph intact. If you move a folder with the file manager, use **Locate moved root…** to review its new location.
