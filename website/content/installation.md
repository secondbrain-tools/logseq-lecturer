# Installation

Use a native DB graph in **Logseq 2.x**. File-based Markdown graphs are unsupported. The **Lecturer** plugin lets you write your lessons in Logseq. The separate **Logseq Lecturer** desktop app generates slides and PDF handouts.

**Already using Lecturer?** Back up your graph and follow the [upgrade instructions](/docs/updates.html) before changing anything.

## 1. Install Lecturer from the Logseq Marketplace

Open your DB graph and choose **… › Plugins › Marketplace**. Search for **Lecturer** and choose **Install**. Under **Installed**, check that Lecturer is enabled and note the version beside its name.

**Can’t find Lecturer?** Logseq may be showing a cached list. Set the Marketplace filter to **All** and choose **⋮ › Refresh lists**. If Lecturer is still missing, quit Logseq completely, reopen it and search for Lecturer again.

## 2. Get the matching desktop app

On Linux x86-64, find that version in [GitHub Releases](https://github.com/secondbrain-tools/logseq-lecturer/releases) and download its AppImage. Allow it to run as a program and open it. If the versions differ, get the matching release before preparing your graph.

## 3. Prepare your graph and connect

In the Logseq toolbar, open **Lecturer**. If a menu appears, choose **Settings…**. On **Setup**, check the graph name and choose **Review and install**. Back up existing work before you choose **Install now**. Leave the graph open until you see **Up to date**. This can take several minutes.

Follow [Install and connect](/docs/install.html) to start Logseq’s HTTP API server and create a token. In the desktop app, enter the local API address and token under **File › Settings… › Connection**. Keep the token private.

Choose **Save**, then press **F5**. Check for **Logseq: connected** and the name of your graph.

If Lecturer reports **Inline controls unavailable**, you can [edit blocks in the inspector](/docs/ribbons.html).

## Other ways to install

- **Manual ZIP installation.** If the plugin is missing from search, get `logseq-lecturer-plugin.zip` and the AppImage from the same published release. Follow [Load the plugin in Logseq](/docs/install.html).
- **Build from source.** If no matching pair is available, [build both parts on Linux](/docs/install.html) from the same checkout. The [release guide](/docs/releases.html) explains how maintainers verify packages.

[Continue to the user guide](/docs/)
