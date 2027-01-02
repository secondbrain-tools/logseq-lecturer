# Logseq Lecturer

Publish native Logseq DB lectures as HTML presentations and Typst PDFs. One export pipeline serves manual exports, lecture groups and automatic regeneration. Readable output folders are assigned to a graph and Lecture and stay stable across renames.

This is the native DB migration release candidate. It reads native entities, typed properties, choices and references through Logseq's authenticated HTTP API. Markdown is supported inside block content. Text-property metadata, file graphs, first-block metadata, old role/wrapper adapters and title-based output discovery have been removed.

## Requirements

- Linux (the qualified desktop/package platform), Python 3.13 or newer and the dependencies pinned in `uv.lock`.
- Use Logseq **2.x** with a native DB graph. The app checks the numeric version, graph identity and required API reads when it connects. The end-to-end harness pins the Logseq **2.0.2** AppImage hash in `tests/e2e/logseq-release.json`.
- The Lecturer extension matching the packaged contract/build fingerprint.
- Logseq's HTTP API enabled, with a token and an open DB graph.

Typst 0.15.0, fonts, renderer resources, contracts and built-in artifacts are packaged with the Lecturer app. Export and preview do not require Node.js, an extension source checkout, a Typst CLI or a network font/package download. Node.js and Playwright are development dependencies for the Electron tests.

The app includes Pele 1.6.0 to render [Mermaid and Bermaid](../../user-doc/supported-content.md#mermaid-and-bermaid) locally in both outputs. The Linux AppImage includes QuickJS-NG to run Pele. With the Python wheel, put QuickJS-NG 0.19.0 on `PATH` as `qjs` for Mermaid and Bermaid. For Draw.io drawings, [configure Draw.io Desktop 32.6.1](../../user-doc/troubleshooting.md#set-up-drawio-ffmpeg-and-chromium) separately with either installation.

Video conversion needs external FFmpeg. PDF exports of Draw.io diagrams and SVGs with HTML labels use Chrome or Chromium, detected automatically or set with `tools.chromium`. These tools receive captured input bytes and private working directories. Install optional local programs such as code-server and Vite separately.

For [Live Coding](../../user-doc/presentation-services.md), use **Settings → Services → Configure and check…**. Review the command, enable the service and test it before a presentation. The built-in editor uses an unauthenticated loopback port. Use trusted projects on a private host. The paired Vite preview uses the same session copy at `work/runtimes/code-server/demo`. A fixed Local preview port still expects an independently running program.

Under `presentation-frontend`, `artifact-enabled-runtimes` lists machine permissions. The desktop keeps reviewed provider settings in `service-profiles` and optional per-Lecture choices in `service-selection`. Keep this configuration local. Docker needs local engine access and an explicitly prepared image. External endpoints remain under their operator's control.

## Install and run

```sh
uv sync --frozen
uv run logseq-lecturer
```

The installed command also works without a window. It uses the desktop settings unless `--config` or `LOGSEQ_LECTURER_CONFIG` names another file:

```sh
export LOGSEQ_API_TOKEN='your-local-logseq-token'
logseq-lecturer --endpoint http://127.0.0.1:12315/api publications list
logseq-lecturer generate "Software Design/Intro" --format json
logseq-lecturer generate Intro --into /srv/www/intro
logseq-lecturer check --group "Semester 1" --strict
```

The token is read from the environment or the settings file; it is not needed in the command line. Commands, Lecture references, `--into`, settings, JSON output and exit codes are described in the user guide page [Command line](../../user-doc/command-line.md).

`generate --format json` prints one `logseq-lecturer/cli-v1` document. Each entry of `result.publications` has the build fields of the former `export` report: `outputMode`, `generationId` (null in direct mode), `revision`, `directory`, `targets`, `build.directory` and `build.entrypoints`. Use `build.directory` and `build.entrypoints` for stable output paths. `--output-dir` selects the parent of `builds/`; `--keep-generations` yields `outputMode: "history"` and the Generation fields. `--outputs presentation`, `document` or `none` request a partial export; `none` retains enabled outputs according to the lifecycle contract. Native `outputs = none` withdraws both outputs, even when a profile/body would be invalid for rendering.

Template roots come from `templates.root-directories` in the settings. `--theme ID` selects a compatible Theme for both outputs. `--preset`, `--presentation-template` and `--document-template` are explicit request overrides; native lecture/profile settings and target precedence remain field-wise. Unknown IDs are usage errors; unqualified implementations fail with diagnostics.

The former commands `export` and `collect` exit with code 2 and print their replacement:

| Former option | Replacement |
| --- | --- |
| `export --graph G --publication P` | `generate G/P --force --format json` |
| `--changed-only` | omit `--force` (incremental is the default) |
| `--targets document` | `--outputs document` |
| `--templates DIR --include-builtins` | `settings set templates.root-directories '["DIR"]'`; the built-ins are included unless `templates.only-custom-directories` is `true` |
| `--report FILE`, `--artifact-root R`, `--output-dir D`, `--theme`, `--preset`, `--*-template` | unchanged |
| `--config`, `--endpoint`, `--token-env` | unchanged, before the command |
| `collect --artifact-root R [--keep N] [--grace-seconds S]` | `outputs collect --artifact-root R [--keep N] [--grace-seconds S]` |

An example configuration is in [docs/native-config.example.yaml](docs/native-config.example.yaml).

## Author a lecture

Use the extension to create/apply `Lecture` on a Page or Block. Explicit `Chapter` and `Slide` tags determine structure; ordinary containers remain content. LectureGroup children contain native references to lectures, in native order. Design profiles are referenced native objects, and bibliographic sources/contributors have their own native types.

Enabling bibliography also includes ordinary HTTP(S) Markdown links as sources, matching legacy exports. Each URL receives one entry using the link text as title, the optional Markdown link title (otherwise the domain) as author, and the export year. The link becomes a citation marker; surrounding emphasis is preserved. With bibliography disabled, it remains a clickable link. Generated web sources do not write Source nodes into the graph.

Presentation exports ignore untagged blocks and their entire subtrees alongside chapters or slides (outside a slide). Untagged content inside slides and output notes is preserved. Document exports continue to include ordinary blocks outside slides. Tagged content outside slides still requires valid presentation placement.

Set outputs, template/preset selection, target overrides, layouts, Views/Tones, tables, media, source lists and contents through the extension's typed controls. Missing values, false, zero, explicit empty lists and `inherit` have different meanings. Excluding a parent excludes its subtree before rendering or asset validation. Notes are routed before visible child-cell formation.

The complete per-target field/choice classifications and limitations are shipped in `app/contracts/integration-matrix.json`. A template needs no approval or registration besides its manifest: generation works with every template of the catalog, also with an edited copy.

## Outputs and preview

The Lecturer app stages all requested outputs before updating the selected build. If either target in a combined export fails, the previous completed HTML and PDF stay available. A partial export carries the other enabled target's verified files and reports whether it is fresh or stale. Disabled outputs are removed from the completed build.

In **File › Settings… › Output**, enable **Keep generation history** to retain immutable versions under `artifacts/`. The default updates `builds/` directly. Builds and artifacts share the `output-layout` settings in YAML. By default, `include-graph-name` is true and `hierarchy-depth` is 0. For a build such as `builds/engineering/tools/command-line-agents/`, set `include-graph-name: false` and `hierarchy-depth: 2` to include the two nearest titled native ancestors. The Lecturer app uses numeric suffixes such as `command-line-agents_2` when a name is already claimed. Ownership metadata carries the IDs. The assigned location survives renames, moves and later setting changes. Pick a different output root to allocate again. Earlier build folders stay on disk.

With history enabled, Generation folders are named `generation-1`, `generation-2` and so on under the readable artifact path. Existing stores switch a Lecture to the new layout on its next committed revision. An unchanged Generate keeps the committed Generation and can still install the Current build at its assigned location. Stop older Lecturer writers before adopting an existing store. Existing pinned previews remain available after switching back to direct mode, subject to the usual retention policy.

Matching files at the current path stay in place. New or changed files are installed before obsolete generated files are removed from the current build. Wait for successful completion before reading or copying the build's `presentation/` and `document/` directories. If direct installation is interrupted, Lecturer restores the last completed build before Preview or the next export can use it. If the Lecturer app reports an incomplete build, resolve the destination error and run Generate or repeat `logseq-lecturer generate`. With history enabled, a retry can also reconcile missing build files from the committed Generation.

The current build names the PDF after the Logseq lecture title, such as `document/Intro to Graphs.pdf`. The Lecturer app preserves capitalization and uses spaces between words. Use the `build.entrypoints.document` field for the actual path, including after a title change or when unsafe characters or length limits affect the filename. The build folder keeps its assigned name. The existing `output-filename-max-length` setting also caps the title portion of the exported PDF filename. Set it to `0` to use only the filesystem's filename limit.

Fresh live and pinned previews use the full viewport without a status header. Stale, reconnecting and unavailable states appear as overlays without resizing the presentation. Theme-owned decorative rails are hidden on title and bare slides.

The artifact browser resolves actions from the current published output. Live preview uses a compact stable lecture URL (`/preview/…`) that stays valid across title changes, and the browser can reuse the same resource directory across HTML edits. Changing any dependency gives the whole set a new address. Already-open previews follow successful commits, reconcile after reconnect and display an unavailable state after withdrawal. Carried unchanged HTML does not trigger a misleading reload.

Runtime processes, credentials, ports, logs and tool output live in private session storage outside published output. Opening a preview never patches committed HTML or assets. Both in-process and detached preview modes use the same manifest service.

The Lecturer caches the Logseq schema for the current connection. Choose **Logseq › Reload schema** after installing or editing tags, properties or choices in Logseq. Reconnecting or switching graphs starts a new cache. The reload also refreshes lecture selection and clears cached builds.

Exports read each output's document once by default. In **File › Settings… › Advanced**, enable **Verify export consistency** to reread and compare document/asset data. Enable **Development: verify application and template hashes** only when checking that stored resources still match their recorded hashes. Both options default to off (`export.verify-consistency` and `development.verify-hashes` in YAML). Content fingerprints used for incremental generation and stored output files remain in use.

Automatic generation hashes native content, profile, source, label and asset dependencies along with template and composition bytes. By default, Auto Generate checks every 200 ms (`watcher.poll-interval-ms`) and waits 100 ms after the last change (`watcher.debounce-delay-ms`). Explicit settings override these defaults. The intervals control detection and scheduling. Generation and browser rendering take additional time.

Unreferenced owned output can be collected explicitly:

```sh
logseq-lecturer outputs collect --dry-run --artifact-root /absolute/path/to/output/artifacts
logseq-lecturer outputs collect --artifact-root /absolute/path/to/output/artifacts
```

Collection keeps current and recent generations, retained targets' built generations, active preview or runtime leases, and a grace period. Running jobs exclude collection. Damaged ownership, lease or index data holds affected cleanup with diagnostics. The artifact index is a rebuildable cache backed by completed build metadata and committed Generation pointers. External shared caches require their global owner to collect them. Successful export cleans obsolete files in the stable build.

## Qualified reductions

PDF output preserves complete static content. Presentation-only effects, timing and BrowserPane interaction are excluded from document behavior. Natural document flow replaces unsupported row/centering/placement or nested/pagination-bearing grid combinations with explicit diagnostics. Video becomes a captured poster and Draw.io a complete static projection. Some table surfaces use a print-specific representation. Unsupported font families fall back to the packaged font with a diagnostic; theme extensions remain typed data for templates.

A plugin needs an explicit client declaration or a qualified native provider. The included laserpointer, scalemenu and rectdraw clients are registered with the native Reveal deck. Apps can expose [native components](MODULAR_TEMPLATES.md#declare-a-native-app-component) for typed placements. Optional apps that still declare legacy role or slot mounts fail with `COMPOSITION_NATIVE_APP_MOUNT_UNQUALIFIED`. Unsupported optional artifacts fail explicitly. Selecting an optional runtime with a missing executable or launch declaration yields a session diagnostic; static export remains independent of runtime startup.

## Development and evidence

```sh
uv run pytest
uv run python scripts/verification/check_runtime_contracts.py
uv run python scripts/verification/check_integration_matrix.py
```

The isolated Electron package is under `tests/e2e`:

```sh
cd tests/e2e
npm ci
npm run prepare:host
LOGSEQ_E2E_EXTENSION=/absolute/path/to/logseq-lecturer-extension npm run init
LOGSEQ_E2E_EXTENSION=/absolute/path/to/logseq-lecturer-extension \
  npm test -- --config production.config.mjs
```

Set `LOGSEQ_E2E_PROFILE` to a distinct test-profile label when running a separate suite. The harness owns its ignored AppImage cache, user profile, Electron data and SDK-created DB graph. It does not use the Doc-Agent's profiles or graphs. Playwright's `_electron` API is experimental; successful real-host launch/restart tests are part of acceptance.

Proof, qualification and live-test runs write their reports as proof logs below `output/proof-logs/`, or below `$LECTURER_PROOF_LOG_DIR` when it is set. Review them while you develop a change; they are not committed (ADR-suite-012). The repository keeps the check inputs listed in [tests/verification-inputs/README.md](tests/verification-inputs/README.md).

Run `uv run python scripts/benchmark_publisher.py` for reproducible fixture request
counts and timings. `--live-list` reads the configured Logseq lecture list;
`--config /path/to/config.yaml` selects another connection configuration. Reports
contain aggregate counts and timings, without tokens or document contents. Earlier
baseline and optimized measurements were proof logs; they remain in Git history.

The V5 performance workload measures the interactive Publishing budgets on the
captured synthetic fixture:

```sh
cd apps/lecturer-app
uv run python scripts/benchmark_publisher.py --performance --variant small --samples 20 --cold 5
node scripts/benchmark_preview.mjs --variant small --warm 20 --cold 5 --edits 5
```

`--variant heavy` attaches a deterministic 624 MiB selected app resource
(generated under `scripts/output/benchmark-heavy-backing/`). The `combined`
variant adds a real Typst compile. Both drivers default to Direct Output.
Pass `--mode history` to measure Generation History with the same stable
Current build. Pass `--workdir` to choose where to keep the deterministic backing file.
Warm export samples run after a priming export. For export, `--cold` runs fresh
processes. For Preview, `--cold` starts with a fresh Chromium context.
`--chromium` selects an already installed executable when needed.

The export report includes timings by phase, bytes written to the Current build,
closure sizes and Linux process I/O counters when available. The browser report measures from navigation to the first presented
Slide, records completed resource timings and verifies the expected text in each
measured edit. It reports driver-to-visible timings and excludes the desktop click,
native host edit acknowledgement and watcher detection from those fixture timings.

To compare plain text edits with full reloads, run the following command from
`apps/lecturer-app`. Repeat it with `--mode history` for Generation History.

```sh
node scripts/benchmark_preview.mjs --variant small --warm 0 --cold 0 --edits 40 --compare-reloads
```

The driver alternates 20 in-place edits with 20 forced reloads in the same tab.
It checks the edited text and whether the same Reveal instance survived. Compare
`comparison.persistent.commitToReady` and `comparison.reload.commitToReady` in
milliseconds. These times end when the deck reports readiness or finishes
applying text. They exclude the subsequent paint and the time spent exporting.
The `total` samples include the fixture export.

List loading runs outside Tk's event loop. Export acquisition confirms metadata
and asset bytes before accepting a snapshot. Bounded process-local caches reuse
CSL formatting and target computations by content; reconnects, changed inputs,
tools, code, resources and rendered dates invalidate the corresponding results.
Polling hashes dependencies without compiling or rendering an export.

The GUI Generate action uses incremental generation: unchanged inputs keep the
current generation; changed content, resources, settings or rendered dates produce
new output. The CLI's `--changed-only` flag selects the same behavior. Implementation
fingerprints, compiler identity are shared within one export
job. The implementation is fingerprinted anew for every job.

## Presentation templates (interface v1)

Suite Default supplies the 1600×900 presentation frame. Select local appearance
through the Design profile's Theme ID. The retained project presets use Suite
Default and can still add their declared dependencies.

A presentation template extends `publisher/base.html`. All inheritance/includes load
from the accepted composition snapshot. Include every template file, stylesheet,
CSS import, image and script in the manifest's `include-paths`.

The base exposes `styles`, `scripts`, `presentation_shell`, `slide`, `decoration`,
`chapter_header`, `title_slide`, `slide_title`, `content`, `sources`, and `footer`
Jinja blocks. `presentation` contains `version`, `language`, and resolved `metadata`.
When composing a slide, `slide` contains `id`, `type`, `number`, visibility flags
(`chrome`, `hide_header`, `hide_title`, `hide_footer`, `has_background`), and trusted
rendered pieces (`background`, `status`, `header`, `title`, `metadata`, `content`,
`sources`, `footer`, `notes`). Content is already filtered, resolved and escaped by
the generator. Keep exactly one `.pub-content` and embed `slide.content` once.
Keep `slide.notes` and `slide.sources` when replacing the entire `slide` block.

The `configuration` block produces JSON with `version: 1`, integer `width`/`height`,
numeric `margin`, and boolean `controls`/`progress`. The shared runtime initializes
one Reveal instance on `[data-lecturer-deck] > .slides`; it never moves the deck
outside the template's styling scope. `window.LecturerDeck` provides the instance.
Visual extensions subscribe to `lecturer-ready`, `lecturer-slide-change` and
`lecturer-step-change` on `window`; each event's `detail` supplies `deck` and `slide`.
Mark additional decorative elements with `data-lecturer-chrome`; sequence frames
preserve the template composition and regenerate content IDs. Explicit author
settings continue through the existing resolver and override design defaults.

The `native.css` core resource contains shared structural rules; each template owns
its design stylesheet. Existing external body-placeholder shells remain supported.
Historical PT and M0–M10 proof reports were removed from the tree and remain in Git history.
Historical scripts that compare retired shells use the original source revision.
Use `scripts/presentation_template_fixture.py` and the
`presentation-templates.spec.mjs` Playwright test for the current Suite Default frame.

### Attached image and video backgrounds

Choose **Slide background** or **Block background** in an attached media block's
**Block type** control. With the default prefix these are `ll.Slide.Background`
and `ll.Block.Background`. Both are content roles, not extra slides:

```text
Title slide                         #ll.Slide
  [attached image or video]         #ll.Slide.Background
  Subtitle content

Normal slide                        #ll.Slide
  Content block                     #ll.Block
    [attached image or video]       #ll.Block.Background
    Foreground content
```

A slide background targets the nearest enclosing slide. A block background
targets its direct parent content block. Set fit (Cover/Contain/Auto), position
and opacity directly on the media block; videos also expose loop and autoplay.
Videos are muted, loop and autoplay by default, and pause on inactive slides or
hidden reveal steps. Media is acquired through the normal snapshot pipeline;
no separate path property is needed. Backgrounds occupy no layout cell or
sequence step and are omitted from document output before asset acquisition.
A target accepts one media provider. Multiple providers, extra text/children in
a provider, or a provider combined with a Slide background colour
produce an export error instead of silently discarding content.

Reload the built extension and run **Install / update** to add the new types and
fields. Reproduce the native planning/export checks with
`python -m pytest tests/native/test_backgrounds.py`; the two-template browser
check is `node tests/backgrounds-browser.mjs`. The extension has its own compiled
editor check at `tests/backgrounds-browser.mjs` in the extension checkout.

## Local teaching materials

The desktop registry lives in the user's state file. Registry version 1 retains Workspace roots, independent view selections, external folder identities and output associations. Each root has a version 1 descriptor at `.lecturer/workspace.json` with relative paths and a revision counter. After moving a root, locate it again in Workspaces. Back up the entire root and any linked materials separately. Opening a descriptor never imports service permissions or grants persistent editor access.

Workspace Projects require local execution. Checked copying requires directory handles and no-follow support. Use dedicated trees of regular files. The copy adapter skips Git metadata, installed Node dependencies and Workspace metadata, and rejects links, private environment files and special entries. Terminals and local programs retain the operator's permissions. See [Workspaces](../../user-doc/workspaces.md) and [Project steps](../../user-doc/project-steps.md).
