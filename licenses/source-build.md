# Build the covered work

Use Linux x86_64 with Python 3.13.18, uv, Node.js 24, npm, GNU binutils,
SquashFS tools and the system packages documented in the release procedure.
Network access is required for the pinned upstream dependencies. Run
`npm ci`, `npm run build` and `npm run build:appimage` in the extracted
directory. Outputs appear in dist/. Inspect the program with
`dist/Logseq-Lecturer-*-x86_64.AppImage --help` on a FUSE-capable host.
To install the Python distribution instead, use
`uv pip install dist/*.whl` in an activated Python 3.13 virtual environment.
The wheel contains Pele. For Mermaid and Bermaid diagrams, install QuickJS-NG
0.19.0 as `qjs` on `PATH`. The Linux AppImage supplies its own executable.
For Draw.io diagrams with either installation, install Draw.io Desktop
32.6.1 separately and configure its executable and version for SVG export.

The third-party/certifi directory contains the MPL-covered certificate bundle,
package source and original notice. See licenses/texts/MPL-2.0 for the terms.
To rebuild the launcher, follow [appimage-runtime/BUILD.md](appimage-runtime/BUILD.md).
That directory contains the launcher sources, libfuse, squashfuse, the
mount patch, the LGPL text and the replacement script.

The desktop app and plugin use GPL-3.0-only. Their LICENSE files
are in the respective apps directories. The project-owned templates and
export resources use MIT as described in LICENSES.md. Keep the notices
in the individual resource directories. To rebuild just the plugin, run
`npm ci` and `npm run build --workspace logseq-plugin-lecturer` at the
extracted root. See apps/lecturer-plugin/README.md for installation.
