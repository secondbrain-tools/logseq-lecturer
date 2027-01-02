# Prepare presentation services

Use a presentation service when a Browser Pane needs a running application. For example, edit a page in code-server and watch Vite update the adjacent Preview pane. You can generate the slides and PDF on a different computer without installing either program.

## Set up code-server

Use the matching app and plugin and run **Install schema** in the graph. For **Local** execution, install the `code-server` program on the presentation computer. You only need Vite for the paired preview.

1. Open **Settings → Services → Configure and check…**. Select **Code Server** and choose **Local**. Use **Browse…** if the program is outside the app's search path. Keep the arguments and leave the host port at `0` for an automatic loopback port.
2. **Only approve software and projects you trust.** The local editor runs without a password and can execute commands as you. Keep the port private. Select **Enable on this computer**, review the command and choose **Review and save**.
3. Choose **Test start…** and confirm. If the button is disabled, follow the hint below it. Look for **Ready · test finished and stopped** under **Last check**. Close the window and save Settings.

<!-- Capture: code-server-check. Follow the adjacent steps in the Signals example. 29261a2, Lecturer 0.11.0, desktop app with temporary settings and sample data, Linux, English, light, 100%. Services dialog without the window frame. -->
<figure style="break-inside: avoid; margin-inline: 0">

![Code Server is enabled for Local execution with host port 0. Last check reads Ready · test finished and stopped.](images/code-server-check.png)

<figcaption>

*A successful test ends here. Open the generated slides in Preview to keep the editor running.*

</figcaption>
</figure>

**Test start…** checks prerequisites automatically. **Check saved** and **Check all** inspect prerequisites without starting a service. If a check fails, [review the reported prerequisite](troubleshooting.md#a-service-does-not-start).

## Try code-server on its own

1. [Set up code-server](#set-up-code-server). In Logseq, include `code-server` in the Lecture's [Composition](app-components.md#manage-artifact-selections-in-logseq). **Declared files may appear in the generated output.** Keep private files out of the runtime.
2. Under a Slide, add a block titled **Editor** with the tag `#ll.Block.BrowserPane`. Use your installed prefix in place of `ll.`. Set **Page source** to **Code server**.

<!-- Capture: editor-source. Follow the adjacent steps in the Signals example. 29261a2, Lecturer 0.11.0, plugin 5dce051f9cb35991, schema 33 fields in an isolated Logseq 2.0.2 graph, Linux, English, light, 100%. Ribbon only. -->
<figure style="break-inside: avoid; margin-inline: 0">

![Code server is selected under Page source. The Connection tab is visible beside Design.](images/editor-source.png)

<figcaption>

*Choosing Code server makes the Connection tab available.*

</figcaption>
</figure>

3. Open **Connection**. Choose **Runtime directory** under **Project source** and enter `demo` under **Project directory**. This opens the included example. For a folder on your computer, [assign a Workspace project](workspaces.md#configure-a-project) instead.

<!-- Capture: editor-demo. Follow the adjacent steps in the Signals example. 29261a2, Lecturer 0.11.0, plugin 5dce051f9cb35991, schema 33 fields in an isolated Logseq 2.0.2 graph, Linux, English, light, 100%. Ribbon only. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The Connection tab shows Runtime directory selected and demo in Project directory.](images/editor-demo.png)

<figcaption>

*The included example uses the folder named demo inside the code-server runtime.*

</figcaption>
</figure>

4. Generate the Presentation. In **Publish**, select the Lecture and open **Preview**. Go to the Slide with the Editor pane, open `index.html` and find “Hello, class!”. The example runs in a temporary copy. **Save edits elsewhere before closing the session if you want to keep them.**

## Try the included exercise

To see changes beside the editor, use a Browser with two panes. The included page uses plain HTML and needs no package installation inside the project.

1. [Set up code-server](#set-up-code-server) and install Vite on the presentation computer. In **Settings → Services → Configure and check…**, select **Vite**, choose **Local**, enable it and choose **Review and save**. Choose **Test start…** on the Vite row and confirm. Lecturer checks both saved configurations before starting either program. Read the result under **Last check**, then close the window and save Settings.
2. In Logseq, add both `code-server` and `vite` to the Lecture's [Composition](app-components.md#manage-artifact-selections-in-logseq). **Declared files may appear in the generated output.** Keep credentials, private material and future solutions out of the runtime resources.
3. Under a Slide, add an empty [Browser](browser-panes.md#set-up-live-coding) with the tag `#ll.Block.Browser` using your installed prefix. Open **More settings → Live Coding**. Set **Relative project folder** to `demo`, select **Presentation service** as the preview source and keep **Service ID** at `vite`. Check the proposed pair before creating it.

<!-- Capture: paired-demo. Follow the adjacent steps in the Signals example. 29261a2, Lecturer 0.11.0, plugin 5dce051f9cb35991, schema 33 fields in an isolated Logseq 2.0.2 graph, Linux, English, light, 100%. Live Coding section of the Browser inspector. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The Live Coding form shows demo, Presentation service and vite above Create live coding pair.](images/paired-demo.png)

<figcaption>

*The pair will keep the editor locked beside the Vite preview. Creating the panes does not start either service.*

</figcaption>
</figure>

4. Choose **Create live coding pair** once. Check that the Editor and Preview children were saved.
5. Generate the Presentation. Select the Lecture in **Publish** and choose **Services…** to inspect the last completed output. Check that both services are enabled and selected with **Use for this Lecture**. Save any changes for each row. Select **Vite** and choose **Test start…** to rehearse with a temporary copy of the generated project. Once the test stops, open **Preview**.
6. Open `index.html` in the Editor, change “Hello, class!” and save. Check the heading in the Preview pane. Both programs use one temporary project copy. **Save a separate copy of any edits you need before ending the session or replacing the slides.** The original example stays unchanged.

Keep a single editor project for a paired preview. The editor alone can use `.` for the whole runtime directory. The Vite pair needs a dedicated subfolder with `index.html`. The folder name is relative to the editor runtime. It cannot import an arbitrary directory from your computer.

## Test a Workspace project

When a Lecture uses a Workspace project, **Test start…** in its Services window is disabled for the editor and its paired preview. Select the Project in [Workspaces](workspaces.md) and choose **Test project…** so you can review the exact folder. Select a prepared step if prompted. Review the folder and requested services. Only run trusted examples. The test starts the reviewed local services with a disposable copy. It leaves the active demonstration alone. For Vite, use a dedicated web folder with an `index.html`. Use Local execution for Workspace projects. Docker and external service profiles cannot open these folders.

## Choose a different application

- For an existing site, use a Website pane. For an application you start yourself on a fixed local port, choose **Local preview port** in [Live Coding](browser-panes.md#set-up-live-coding).
- For a named service, include the runtime in Composition and set the pane's service ID to that runtime ID. The desktop profile determines how the application runs. A script belongs in the trusted local launch settings. Never enter a command or credentials in the graph.
- For **External**, enter an HTTP or HTTPS address without credentials, query or fragment. Choose a health path on that host that responds successfully without redirecting. Save, enable and use **Test connection**. An independent server has no access to Lecturer's temporary editor folder. Disconnecting leaves it running.
- For **Docker**, use a local Docker Engine 28 or later with a Unix socket and the Docker CLI. Review the image, its listening port, the project mount and its arguments. The program must be able to run as your user and listen inside the container. **Download image…** contacts the registry after confirmation. **Review and save** uses an image already on the machine. Test before travelling. Opening the presentation cannot download a missing image. Recheck a changed image before use.

## Control a demonstration

Open **Services…** from Publish or Artifacts. **Refresh** lists current Preview and Present sessions. A pinned presentation keeps its own project copy and service selection, even when Preview shows the same slides. Choose the correct session before using **Open**, **Stop** or **Restart**. Restarting Vite keeps the editor open. Stopping the editor can stop Vite too. Check the affected services before confirming. To resume, start the editor first, then Vite. External services have **Connect** and **Disconnect**.

Changes to permissions and profiles apply on a new opening. To omit a service for one Lecture, clear **Use for this Lecture** and save the row. Stop existing instances separately. If a pane stays unavailable, [check the service and its prerequisites](troubleshooting.md#a-service-does-not-start).
