# Installation

Logseq Lecturer has two parts. The **Lecturer plugin** adds editing tools to Logseq. The **Logseq Lecturer desktop app** reads the open graph and generates the presentation and PDF.

This guide builds both parts from source. Use a native DB graph in **Logseq 2.x**. File-based Markdown graphs are unsupported.

**Already using Lecturer?** Back up your graph before making changes. Update both parts together and follow the [upgrade instructions](https://github.com/secondbrain-tools/logseq-lecturer/blob/main/user-doc/README.md#install-and-connect) before changing any tags.

## 1. Build both parts

Start with Git, Node.js 24.15.0, npm, uv and Python 3.13. In a terminal on Linux, run the following commands together.

```sh
git clone https://github.com/secondbrain-tools/logseq-lecturer.git
cd logseq-lecturer
npm run setup
npm run build
```

Look in `dist/` for the plugin ZIP and the desktop app wheel. These are local builds. See the [release guide](https://github.com/secondbrain-tools/logseq-lecturer/blob/main/user-doc/releases.md) for the status checks used for distributed packages.

## 2. Add the plugin to Logseq

Open a new DB graph for your first test. If you use an existing graph, back it up before installing the schema.

1. Extract `dist/logseq-lecturer-plugin.zip`.
2. Enable developer mode in Logseq and load the unpacked plugin folder containing `package.json`.
3. Open **Lecturer** in the toolbar. Choose **Review and install**, check the proposed changes, then confirm with **Install now**.

## 3. Start the desktop app

From the repository root, install the wheel in a separate Python environment.

```sh
uv venv --python 3.13 .venv
uv pip install --python .venv/bin/python dist/logseq_lecturer-*.whl
.venv/bin/logseq-lecturer
```

## 4. Connect your graph

Keep the graph open. In the desktop app, choose **Help › Set up the Logseq HTTP API…** and follow the instructions to enable the server in Logseq.

Enter the endpoint and token in **File › Settings… › Connection**. Keep the token private. It belongs in the desktop app.

Choose **Logseq › Refresh** or press **F5**. Check the connection result in the status line. If the app still says it is disconnected, check that the server is running and that the endpoint and token match.

[Continue to the user guide](https://github.com/secondbrain-tools/logseq-lecturer/tree/main/user-doc)
