# Prepare presentation services

Use a presentation service when a Browser Pane needs a running application. For example, edit a page in code-server and watch Vite update the adjacent Preview pane. You can generate the slides and PDF on a different computer without installing either program.

## Try the included exercise

Use the matching app and plugin and run **Install schema** in the graph. The service choice needs schema revision 31. Install code-server and Vite separately on the presentation computer. The exercise uses plain HTML and needs no package installation inside the project.

1. Open **Settings → Services → Configure and check…**. Select **Code Server** and choose **Local**. Use **Browse…** if the program is outside the app's search path. Keep the arguments and leave the host port at `0` for an automatic loopback port.
2. **Only approve software and projects you trust.** The built-in editor runs without a password on this computer and can execute commands as you. Keep the port private. Select **Enable on this computer**, review the command and choose **Review and save**. Repeat for **Vite**.
3. Select **Vite** and choose **Test start…**. If the button is disabled, follow the hint below it. Confirm the editor and preview test. Lecturer checks both saved configurations before starting either program. Look for **Ready · test finished and stopped** under **Last check**. Close the window and save Settings.
4. In Logseq, add both `code-server` and `vite` to the Lecture's [Composition](app-components.md#manage-artifact-selections-in-logseq). **Declared files may appear in the generated output.** Keep credentials, private material and future solutions out of the runtime resources.
5. On a Slide, add an empty [Browser](browser-panes.md). Open **More settings → Live Coding**. Set **Relative project folder** to `demo`, select **Presentation service** as the preview source and keep **Service ID** at `vite`. Choose **Create live coding pair** once. Check that the Editor and Preview children were saved.
6. Generate the Presentation. Select the Lecture in **Publish** and choose **Services…** to inspect the last completed output. Check that both services are enabled and selected with **Use for this Lecture**. Save any changes for each row. Select **Vite** and choose **Test start…** to rehearse with a temporary copy of the generated project. Once the test stops, open **Preview**.
7. Open `index.html` in the Editor, change “Hello, class!” and save. Check the heading in the Preview pane. Both programs use one temporary project copy. **Save a separate copy of any edits you need before ending the session or replacing the slides.** The original example stays unchanged.

To try just the editor, review and enable **Code Server** and choose **Test start…** on its row. The test stops automatically. To work in the editor, include `code-server` in Composition, add a Browser Pane with **Page source → Code server** and **Connection → Project directory** set to `demo`, generate and open **Preview**.

Use **Check saved** or **Check all** when you only want to inspect prerequisites. Neither step is required before a test. **Enabled** grants permission on this computer. Use **Review and save** to confirm the exact launch settings, including any edits.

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
