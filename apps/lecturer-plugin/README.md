# Lecturer — Logseq plugin

Author native Logseq DB lectures for Logseq Lecturer. The plugin installs typed definitions and provides lecture, chapter, slide, layout, source and media controls. Use the matching Logseq Lecturer desktop app to generate HTML presentations and Typst PDFs.

## Install or update

In the Logseq Marketplace, search for **Lecturer** and install it. Check that Lecturer is enabled under **Installed**. Download the matching desktop app from [GitHub Releases](https://github.com/secondbrain-tools/logseq-lecturer/releases). Follow [Install and connect](https://logseq-lecturer.pages.dev/docs/install.html) to prepare a DB graph and connect the app.

**Back up an existing graph before updating.** Update a Marketplace installation through Logseq. For a manually loaded plugin only, disable it, replace the contents of its folder with the extracted release ZIP and reload it. Keep the plugin ID `logseq-lecturer`.

[Update both parts together](https://logseq-lecturer.pages.dev/docs/updates.html). Check the graph name and review changes in **Lecturer › Settings… › Setup**. Reloading the plugin alone leaves the graph unchanged.

The qualified DB host is Logseq 2.0.2. On a new page, choose **Lecturer › Set page as Lecture**. Hover over a block to see the **Chapter** or **Slide** action where the Lecture structure allows it. Under a Slide or Group, choose **Block** for text or open the arrow for a specific type. Inside a Browser, choose **Browser Pane** or use the arrow to select **Group**. Manual tags still work with your installed prefix. Configure output targets through the typed controls. Enable Logseq's HTTP API and configure its endpoint/token in the Lecturer app before exporting.

Recognized code, media and Markdown tables inside a Slide offer content-specific formatting without an ll.Block tag, including through ordinary containers. Captions describe the whole Logseq block; explicit Lecturer types, including Table, use their single existing editor. General Block settings remain in tagged editing.

The ribbon places Slide/Block type and local output visibility beside the heading. Always is the normal visibility fallback; Lecture uses Outputs. Settings have task-oriented groups and explicit detail entries for side overrides, media options and longer configuration values. Existing restricted Lecture visibility remains stored and is disclosed through a native-property recovery notice. See the [ribbon guide](docs/RIBBON.md) for navigation, keyboard editing and test coverage.

Diagnostics inspect native control state without changing graph content. Plugin settings and graph schema/content are separate. Optional external rendering tools are configured in the companion application.

## Development

From the suite root: npm run setup, npm run dev:plugin, npm test. Load apps/lecturer-plugin after building. The source docs directory retains historical authoring guides and test records; those records describe their original versions.

See the [suite documentation](https://logseq-lecturer.pages.dev/docs/) for current installation, export and release procedures.

## License and source

Copyright (c) 2026 Logseq Lecturer contributors.

The plugin is licensed under the GNU General Public License, version 3 only
(`GPL-3.0-only`). See LICENSE for the full terms and the bundled Tabler Icons
MIT notice in the release ZIP. The plugin is provided without warranty.

Download `corresponding-source.tar.xz` alongside this version of
`logseq-lecturer-plugin.zip`. It includes the source under
`apps/lecturer-plugin/` and the build instructions in `BUILD.md`.
