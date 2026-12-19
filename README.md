# Logseq Lecturer

**Turn one Logseq outline into interactive HTML slides and a printable PDF handout.**

[Website](https://logseq-lecturer.pages.dev/) · [Live demo](https://logseq-lecturer.pages.dev/examples/dice/presentation/) · [Example PDF](https://logseq-lecturer.pages.dev/examples/dice/handout.pdf) · [Installation](https://logseq-lecturer.pages.dev/installation/) · [User guide](user-doc/README.md)

## What is Logseq Lecturer?

Logseq Lecturer has two parts that work together with a native DB graph in Logseq 2.x.

- **Lecturer** - The Logseq plugin for writing and organizing your lectures.
- **Logseq Lecturer** - The desktop app for previewing slides, presenting and exporting files.

![The two-dice lesson in Logseq with the Lecturer toolbar and slide settings open](website/assets/dice-outline.png)

## Install Lecturer

For Linux x86-64, download `logseq-lecturer-plugin.zip` and the desktop AppImage from the [same release](https://github.com/secondbrain-tools/logseq-lecturer/releases/latest). Follow [Install and connect](user-doc/install.md) to load the plugin, prepare your DB graph and connect the app.

If you find **Lecturer** in the Logseq Marketplace, you can install the plugin there and skip the ZIP. You still need the [matching desktop app](https://github.com/secondbrain-tools/logseq-lecturer/releases) to generate slides and PDF handouts.

## How it works

Organize your outline into Chapters and Slides in Logseq. Choose what appears on screen, what goes in the handout and what stays private. In the desktop app, select your Lecture and click **Generate**.

## Why Logseq Lecturer?

Ask a question on a slide and include the worked solution in the handout. Edit the question once in Logseq to update both versions the next time you generate them.

[Development](DEVELOPMENT.md) · [Third-party licenses](LICENSES.md)

## Contributing release notes

Run `npm run changeset` for user-facing changes. See the
[Changesets guide](.changeset/README.md), [changelog](CHANGELOG.md) and
[release procedure](user-doc/releases.md).
