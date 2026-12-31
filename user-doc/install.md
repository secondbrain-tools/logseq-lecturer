# Install and connect

You will use two programs. The **Lecturer plugin** adds editing tools to Logseq. The **Logseq Lecturer desktop app** reads the open graph and makes slides and PDF files. Keep Logseq open while you work.

Use Logseq **2.x** with a **DB graph**. A graph is the workspace that holds your pages. A file-based Markdown graph cannot be used with Lecturer. The screenshots show Logseq 2.0.2 in English on Linux.

**Already using Lecturer in this graph?** Back it up and follow [Update an existing graph](updates.md) before making changes.

For practice, open the graph menu at the top of the left sidebar. Choose **Create db graph**, enter `Practice` and choose **Submit**. If you use an existing graph, back it up first.

## Install Lecturer from the Logseq Marketplace

1. In Logseq, choose **… › Plugins › Marketplace**.
2. In **Search plugins**, enter `Lecturer`. Look for **Lecturer** by **Logseq Lecturer contributors** (ID `logseq-lecturer`) and choose **Install**.

   **Can’t find Lecturer?** Logseq may be showing a cached plugin list. In **Marketplace**, select **Plugins**, set the filter to **All** and choose **⋮ › Refresh lists**. If Lecturer is still missing, quit Logseq completely, reopen it and search for Lecturer again. If it still doesn’t appear, see [Other ways to install](#other-ways-to-install).

3. Open **Installed**. Check that Lecturer is enabled and note the version beside its name.

On Linux x86-64, find that version in [GitHub Releases](https://github.com/secondbrain-tools/logseq-lecturer/releases) and download its AppImage. The latest release may be different. If you cannot find a match, pause before changing the graph.

## Prepare the graph

Close the plugin list. Look for the stacked pages beside the Plugins puzzle piece in the toolbar.

<!-- Capture: toolbar. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 206x48+1030+0. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The Lecturer button directly to the left of the Plugins button in Logseq.](images/open-lecturer.png)

<figcaption>

*Open Lecturer here to prepare the current graph.*

</figcaption>
</figure>

Lecturer adds tags and fields to the graph. These let you mark a page as a Lecture and choose how its content appears.

1. Open **Lecturer** in the toolbar and choose **Settings…**. On **Setup**, check the graph name. Logseq may show `Practice` as `logseq_db_Practice`.
2. Choose **Review and install**. Review shows the proposed changes without saving them. The counts depend on your graph.

<!-- Capture: review. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 850x554+275+44. -->
<figure style="break-inside: avoid; margin-inline: 0">

![Setup in the Practice graph lists the proposed tags and fields above Install now and Cancel.](images/setup-review.png)

<figcaption>

*If the graph or changes are unexpected, choose Cancel. A missing record on this device can also mean the graph was set up elsewhere.*

</figcaption>
</figure>

3. **Back up any existing work before confirming.** For a new practice graph, choose **Install now**. Setup can take several minutes. Leave Logseq open on this graph until you see **Up to date**, then close the panel. If Setup shows an update, conflict or interrupted installation, [check the installation status](updates.md#read-the-setup-status).

<!-- Capture: ready. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 850x314+275+44. -->
<figure style="break-inside: avoid; margin-inline: 0">

![Setup for Practice shows Up to date and Installation complete.](images/setup-ready.png)

<figcaption>

*The editing tools are ready for this graph. The desktop app needs a separate connection.*

</figcaption>
</figure>

If Lecturer reports **Inline controls unavailable**, the pencil buttons shown in the tutorials may be missing. To edit a block, right-click its bullet and choose **Lecturer: type and properties**. [Save your edits in the inspector](ribbons.md#save-your-edits).

## Start the desktop app

On Linux x86-64, allow the downloaded AppImage to run as a program and open it. If you built both parts from source, [install and start the wheel](#install-and-start-the-wheel) instead.

A disconnected message on first launch is expected. **Help › Set up the Logseq HTTP API…** also opens connection instructions.

## Start the server in Logseq

The HTTP API lets the desktop app read the open graph on this computer.

1. In **Logseq**, choose **… › Settings › Features**. Turn on **HTTP API server**. If **Restart App** appears, use it and reopen **Practice**.
2. In the toolbar, open **API**. A crossed-out API icon means the server is stopped. Choose **Authorization tokens** and create a token for Lecturer. Treat it like a password. Keep it out of your notes, screenshots and support messages.
3. Open **API** again. If it says **STOPPED**, choose **Start server**. Reopen the menu and note the local address at the top.

<!-- Capture: api-pair. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 228x196+389+0. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The API menu shows a local address and offers Stop server and Authorization tokens.](images/api-server.png)

<figcaption>

*When Stop server is available, the server is running. Leave it running.*

</figcaption>
</figure>

## Connect the desktop app

1. In **Logseq Lecturer**, open **File › Settings… › Connection**.
2. In **Logseq URL**, enter the address from Logseq followed by `/api`. For example, `http://127.0.0.1:12315` becomes `http://127.0.0.1:12315/api`. Use your own port number.
3. Paste your token into **Token**. Leave **Show** off and choose **Save**.

<!-- Capture: connection. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 850x196+0+0. -->
<figure style="break-inside: avoid; margin-inline: 0">

![Connection settings with Logseq URL ending in /api and the token concealed.](images/connection.png)

<figcaption>

*The number after the last colon must match the port shown in Logseq.*

</figcaption>
</figure>

The app connects automatically. To check now, choose **Logseq › Refresh** or press **F5**. Check both the graph name and the **Logseq: connected** status.

<!-- Capture: generate. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 605x39+0+0. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The desktop app shows Graph: Practice and Logseq: connected.](images/connected-graph.png)

<figcaption>

*An empty list is normal in a new graph. Your first Lecture will appear after you create it.*

</figcaption>
</figure>

[Create your own presentation and handout](first-lecture.md) or [check a connection problem](troubleshooting.md#the-app-cannot-connect).

## Other ways to install

Choose one alternative if you have not installed Lecturer yet. Keep only one copy of the plugin enabled.

### Install from a release ZIP

If you cannot find Lecturer in the Marketplace, download `logseq-lecturer-plugin.zip` and the Linux x86-64 AppImage from the [same published release](https://github.com/secondbrain-tools/logseq-lecturer/releases/latest). [Load the plugin in Logseq](#load-the-plugin-in-logseq), then [prepare the graph](#prepare-the-graph).

### Build both parts on Linux

If a matching release is unavailable, build both parts from one checkout. The [release procedure](releases.md) explains how maintainers check packages before distribution.

You need Git, Node.js 24.15.0, npm, uv and Python 3.13 with Tk support. In a terminal, run these commands. If you already have the source, open its folder and start with `npm run setup`.

```sh
git clone https://github.com/secondbrain-tools/logseq-lecturer.git
cd logseq-lecturer
npm run setup
npm run build
```

Look in `dist/` for `logseq-lecturer-plugin.zip` and a file ending in `.whl`. The wheel (`.whl`) installs the desktop app. Keep the terminal open in the project folder.

[Load the plugin in Logseq](#load-the-plugin-in-logseq) and [prepare the graph](#prepare-the-graph) before you [install and start the wheel](#install-and-start-the-wheel).

### Load the plugin in Logseq

1. Extract `logseq-lecturer-plugin.zip` to a folder you can keep. Find the folder that contains `package.json`.
2. In the Logseq toolbar, choose **… › Settings › Advanced**. Turn on **Developer mode** and close Settings.
3. Choose **… › Plugins › Installed**. Select **Load unpacked plugin** and choose the extracted folder containing `package.json`.

<!-- Capture: load-plugin. Follow the adjacent steps in Practice. fddc8bf, Lecturer 0.10.0, plugin e028c4a841be5825, schema 29, Logseq 2.0.2, Linux, English, light, 100%. Crop 474x97+61+304. -->
<figure style="break-inside: avoid; margin-inline: 0">

![The Installed tab in Logseq with Load unpacked plugin beside Plugins and Themes.](images/load-plugin.png)

<figcaption>

*Choose the folder inside the extracted ZIP that contains the plugin files.*

</figcaption>
</figure>

Check that **Lecturer** is enabled under **Installed**. Continue with [Prepare the graph](#prepare-the-graph).

### Install and start the wheel

From the project folder, install the desktop app you built from source. Use a fresh environment and a single matching wheel.

```sh
uv venv --python 3.13 .venv
uv pip install --python .venv/bin/python dist/logseq_lecturer-*.whl
.venv/bin/logseq-lecturer
```

Next time, run only `.venv/bin/logseq-lecturer` from the same folder. Continue with [Start the server in Logseq](#start-the-server-in-logseq).
