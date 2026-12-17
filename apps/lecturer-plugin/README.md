# Lecturer — Logseq plugin

Author native Logseq DB lectures for Logseq Lecturer. The plugin installs typed definitions and provides lecture, chapter, slide, layout, source and media controls. Use the matching Logseq Lecturer desktop app to generate HTML presentations and Typst PDFs.

## Install or update

Extract the release plugin ZIP. In Logseq developer mode, choose **Load unpacked plugin** and select the extracted folder containing package.json. The entry dist/index.js is already compiled; Node.js and npm are not needed to use the package.

For an existing installation, back up the graph, disable the plugin, replace the same plugin folder's contents and reload. Preserve the logseq-lecturer plugin identity. Open Setup to preview and install additive schema updates; plugin reload alone does not migrate graph content. Existing authored values and identities remain in place.

The qualified DB host is Logseq 2.0.2. Create or apply Lecture on a page/block and use explicit Chapter and Slide tags for presentation structure. Configure output targets through the typed controls. Enable Logseq's HTTP API and configure its endpoint/token in the Lecturer app before exporting.

Recognized code, media and Markdown tables inside a Slide offer content-specific formatting without an ll.Block tag, including through ordinary containers. Plain text has no new entry. Captions describe the whole Logseq block; explicit Lecturer types, including Table, use their single existing editor. General Block settings remain in tagged editing.

The ribbon places Slide/Block type and local output visibility beside the heading. Always is the normal visibility fallback; Lecture uses Outputs. Settings have task-oriented groups and explicit detail entries for side overrides, media options and longer configuration values. Existing restricted Lecture visibility remains stored and is disclosed through a native-property recovery notice. See the [ribbon guide](docs/RIBBON.md) for navigation, keyboard editing and test coverage.

Diagnostics inspect native control state without changing graph content. Plugin settings and graph schema/content are separate. Optional external rendering tools are configured in the companion application.

## Development

From the suite root: npm run setup, npm run dev:plugin, npm test. Load apps/lecturer-plugin after building. The source docs directory retains historical authoring guides and test records; those records describe their original versions.

See the [suite documentation](https://github.com/staeff777/logseq-lecturer#readme) for current installation, export and release procedures.

## License and source

Copyright (c) 2026 Logseq Lecturer contributors.

The plugin is licensed under the GNU General Public License, version 3 only
(`GPL-3.0-only`). See LICENSE for the full terms and the bundled Tabler Icons
MIT notice in the release ZIP. The plugin is provided without warranty.

Download `corresponding-source.tar.xz` alongside this version of
`logseq-lecturer-plugin.zip`. It includes the source under
`apps/lecturer-plugin/` and the build instructions in `BUILD.md`.
