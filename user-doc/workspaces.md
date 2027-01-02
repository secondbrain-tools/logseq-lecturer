# Organize a course, talk or workshop

A Workspace keeps the Lectures, local demonstration projects and output choices for one event together. A single Lecture can appear in several Workspaces. For a one-off talk, **No workspace** keeps the ordinary Publish workflow.

## Start with an existing group

1. Open **Workspaces** with **Ctrl+5**. Choose **New…**, pick a folder for the course and give it a name such as **SS 2027**. To reopen a Workspace, choose **Open…** and select the folder containing `.lecturer`.
2. Select the Workspace and choose **Add source…**. Pick a parent page, a Lecture group or an individual Lecture. Alternatively, in **Publish** right-click the corresponding row or press **Shift+F10** and choose **Add to** followed by the Workspace name. **From selection…** starts a new Workspace with the currently checked Lectures or groups.
3. Expand the source. Its details list the Lectures. A parent page follows the page hierarchy. A Lecture group keeps its curated order. Use **Refresh** in Publish after editing Logseq. A missing source needs the original graph or an explicit **Reassign…**.
4. Choose **Activate** or use the switcher beside the graph name. In Publish, choose **Workspace**, a specific source or **All Lectures**. **Show projects** adds the Project IDs next to the readiness information. For a Lecture used twice, choose its source before opening it. Changing sources keeps **Document** selected if you are preparing PDFs. Switching to **Lecture group** shows all groups in the graph and returns to the Workspace output folder. To publish a group to its own folder, choose that group as the source in **Presentation** or **Document**.

Selecting a row in Workspaces only changes the details you see. You can prepare next semester during a class. A running presentation keeps its original files. The switcher restores your last selection and preferences, including the independent selection for **No workspace**.

## Configure a Project

In Logseq, set a Browser Pane's **Page source** to **Code server**, **Project source** to **Workspace project** and **Project ID** to a short name such as `sampling`. Use matching builds of the plugin and desktop app and run **Install schema** first. Include the service in the Lecture's Composition and [review its local launch settings](presentation-services.md).

After refreshing Publish, open the source in Workspaces. Select the unconfigured ID or choose **Add project…**. Choose a working mode before choosing a folder.

| Mode | Where saved edits go |
| --- | --- |
| Working copy | A temporary copy for this presentation. Save files elsewhere before closing if you need them later. |
| Local folder | The original folder. Review the exact location before opening. **Saved edits persist and affect everyone using that folder.** |
| Prepared steps | A temporary folder initialized on request. Follow [Introduce prepared files](project-steps.md). |

**Link folder…** remembers a location on this computer. **Copy folder…** creates a separate source inside the Workspace. **Empty folder…** creates a place for files you add yourself. **Assign existing…** reuses a configured Project. **Defer** leaves the requirement open. Use **Open folder** to browse the actual files with your file manager.

Choose **Shared projects** for a default. A source assignment takes precedence. To change one Lecture, select its override in the Project details and assign a folder or an existing Project. Remove the assignment to use the next default. If a folder is missing, review the assignment instead of relying on a different folder being chosen.

For a web example, select **Request Vite alongside Code Server** and save. Use [Test project](presentation-services.md#test-a-workspace-project) before class. **Ready** in the tree describes the folder and requested steps. The service test checks the programs.

## Prepare another event

Choose **Duplicate…** and review the sources, Project definitions, files, template preferences and service choices. Give the copy a new name and an unused folder. Copying prepared files makes a separate starter for the new event. By default, links to originals need a new assignment. Only keep a shared link if edits should affect both events.

The new Workspace starts with fresh output. Activating it never fills missing Projects automatically. **Remove from list…** unregisters the Workspace and leaves files and the graph intact. If you move a folder with the file manager, use **Locate moved root…** to review its new location.
