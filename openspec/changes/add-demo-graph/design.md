# Design for adding a Demo graph

## Approach and decisions

The Demo graph source is data in `demo/graph/`. Development tools in `demo/tools/` build the graph in the isolated Logseq of the existing end-to-end harness, generate its Publications with the real command line, and capture screenshots. The demonstration App is a small built-in artifact in `template-modules/apps/lecturer-demo/`. The product's Python and plugin code do not change.

- Source form and build through the real plugin: [ADR-suite-017](architectural-decisions/ADR-suite-017.md).
- Outline files are YAML (proposal D5). YAML keeps long text and nested outlines readable in review, and both the Node tools (`yaml`) and the app's tests (PyYAML) can read it.
- The App is plain JavaScript modules and one stylesheet. It has no dependency and no build step, so the reviewed inventory pins exactly the files that a reader sees.
- The App is selected by the tour's **Apps** list (`apps: ["lecturer-demo"]`), not by a Preset. The Composition ribbon of the Publication thereby shows a real value, and no menu of the desktop app changes.
- The appearance of the tour comes from the Design profile "Demo" (theme colours, tone colours, default views). No Theme or Template is added.

### Repository layout

```text
demo/
  README.md                     purpose, commands, prerequisites
  graph/
    graph.yaml                  graph name, UUID namespace, order of the page files below
    profile.yaml                Design profiles "Demo" and "Demo handout"
    sources.yaml                seven Source pages with contributors
    tour.yaml                   Publication page "Logseq Lecturer tour"; includes tour/*.yaml
    tour/00-title.yaml … 12-closing.yaml   one file per Chapter of the tour
    handouts.yaml               carrier page "Handouts" with the block Publications "Cheat sheet" and "Lightning talk"
    group.yaml                  Publication Group "Lecturer demo"
    exclusions.yaml             types, fields and choices not shown, each with a reason
    assets/
      images/  diagrams/  video/
      screenshots/              PNG files and manifest.json
  tools/                        npm workspace "lecturer-demo-tools"
    package.json                devDependencies: yaml, @playwright/test 1.58.2
    source.mjs                  load and validate the source against the contract
    plan.mjs                    the graph a source describes, and its differences to a graph read back
    host.mjs                    the isolated Logseq with the profile of the Demo graph
    build-graph.mjs             Build the Demo graph
    generate.mjs                preflight, then `python -m app … check --strict` and `generate`
    open.mjs                    build, then leave the isolated Logseq open on the tour
    playwright.config.mjs       configuration of the native check `tests/build.spec.mjs`
    capture.mjs                 Capture demo screenshots: runs the scene tools and updates the manifest
    capture-setup.mjs           Setup scenes before and during an installation, in a profile of their own
    capture-plugin.mjs          plugin scenes in the Demo graph
    capture-app.mjs, capture_app.py   app scenes (Tk) in a nested X server
    capture-preview.mjs         Presentation scenes
    deck.mjs                    serve a generated Presentation and open it in Chromium
    manifest.mjs                pixel comparison, manifest update, manifest check and version report
    check.mjs                   demo check: version report of the screenshots, then the native checks
    tests/                      node --test: source validation, plan, preflight, App state; build.spec.mjs for the native check
template-modules/apps/lecturer-demo/
  manifest.yaml
  app/include.js  app/experiment.js  app/views.js  app/demo.css
```

### Outline format

One entry describes one block. `source.mjs` checks every key against `apps/lecturer-plugin/docs/authoring-contract.json`.

```yaml
- slide: Columns with a custom ratio
  id: layouts-columns            # stable; the block UUID is derived from it
  set: { slide_layout: columns, layout_ratio: one-two, layout_gap: large }
  children:
    - block: The narrow column
      set: { view: card, tone: info }
    - group: The wide column
      children:
        - text: Untagged text inside a Slide renders as ordinary content.
        - image: images/lectern.png
          set: { presentation_media_size: fill, figure_caption: A lectern }
```

- The entry key names the type by its key in the contract (`chapter`, `slide`, `block`, `group`, `table`, `quote`, `output-note`, `contents`, `bibliography`, `app-component`, `slide-background`, `block-background`, `publication`, `source-contributor`) or untagged content (`text`, `code`, `math`, `image`, `video`, `diagram`). A typed entry with an empty title may carry one content key, which is how a Slide background holds its picture. A page file names its page with `page`, its type with `type` and further outline files with `include`.
- `set` holds field keys and choice keys of the contract. A field that refers to a node is written `"@id"`; a link in text is written `[[@id]]` and becomes a link to the block or page with that `id`. A text field that addresses a file is written `asset:<path>`; the build stores that file in the plugin's own asset storage and writes its address.
- A media file becomes one native Logseq asset on the page "Media library": the build opens an empty block for editing and hands the file to Logseq's own file input, so the block carries the checksum, size and type that Logseq itself records. A media entry is a block whose text links that asset block, with the alternative text as the label of the link. The reasons are that Logseq stores a file once per graph and that the app shows a captioned native asset twice (`todo.md` A7). An entry with `native: true` is the asset block itself, as a file dropped into Logseq is; it requires a file that no other entry uses and takes no caption. The tour has one such picture, because the plugin offers its controls and the tab **Image** only for an asset block (`todo.md` P3).
- `demonstrates` is a free marker for checks, for example `content-fitting`.
- Block UUIDs are UUID version 5 values of the entry `id` in a namespace of the Demo graph. A rebuild updates blocks in place, creates missing ones and deletes blocks of the demo pages that the source no longer contains.

### Content of the tour

About 50 Slides. Each Chapter explains a part of the product and uses the features named beside it.

| Chapter | Explains | Features used |
| --- | --- | --- |
| Title | — | Title Slide with banner style, subtitle, author, date mode |
| 1 What Logseq Lecturer is | Plugin and app, the path from outline to outputs | Chapter-start roadmap, columns, card view, diagram with caption |
| 2 Set up | Install the plugin, run Setup, enable the HTTP API, first Generate | Screenshots with Fit, Fill, Fixed and Original size, lightbox, shadow, border, figure labels and references |
| 3 Author in Logseq | Types, ribbons, Visibility, notes, start values | The four Visibility values, Output Note, Document-only blocks, plugin screenshots |
| 4 Layouts | One Slide per layout | flow, stack, columns, rows, split-x, split-y, centered-stack with position, tracks, ratios, gaps, placement, alignment grid, nested Groups, bare Slide, hidden title, header, footer and decoration, a Slide that expands and scrolls |
| 5 Views, tones and text | Styling | Five content views, six tones, per-output view and tone, Quote, font scale and size, margin and padding with sides, block and Slide background colour and opacity, Slide background and Block background media, the six presets |
| 6 Tables | Outline tables and Markdown tables | Nine table views, orientation, density, width, columns, gap, label width, merged rows and columns, table images, soft labels |
| 7 Media, code and math | — | Video with loop, background video, Draw.io layers as steps and animated viewport, media alignment, blend, code with line numbers and stepped highlights, code size, inline and block math, one Slide that demonstrates content fitting |
| 8 Animation | — | Every reveal effect, reveal steps, child reveal, sequence as Slides and as overlay, automatic advance with interval, animation duration, every transition, auto-animate |
| 9 Contents and sources | — | Chapter-start modes and layouts, placed Contents with image, chapter numbering, heading repeat, citations, Bibliography, Slide bibliography styles, exclusion from contents |
| 10 Interactive components | The Sampling experiment | Three Slides with one Component each, one Slide with two histograms, fallback children with Document-only and Always visibility, Composition |
| 11 Generate and present | Publish tab, Look, outputs, automatic generation, Preview, Problems, Artifacts, tray, colour scheme, command line | App screenshots, code blocks, the laser pointer, rectangle and scale plugins |
| 12 Closing | What differs in the PDF, where to read on | Bibliography, references to Slides and figures |

The Publication **Cheat sheet** is a block Publication on the carrier page "Handouts" with the Document output only. It has a Design profile of its own, "Demo handout". It shows two document columns, a column break and a page break, a block and a figure across all columns, document heading numbering by sections, the document table of contents with depth, document layouts with tracks, shared layouts, document views of tables, document media sizes, code line breaking and numeric citations in the IEEE style. Its first page holds a text, a figure and a layout of two callouts across both text columns. The document layouts are Groups of one Slide with one text column, which is the last Slide of the sheet; it stands where the two text columns of the second page end. The sheet has three pages.

The Publication **Lightning talk** is a second block Publication on the same page. It exists because a Publication carries one value of each Publication setting: it shows the flat structure without Chapters, the Presentation as the only output, no date, the plain title Slide, an explicit plugin list and a Bibliography block for one Slide. The Publication Group **Lecturer demo** refers to the three Publications.

Types, fields and choices that stay out are listed in `exclusions.yaml`, each with its reason. The 18 retired fields and the derived field are outside the rule. The list holds: the legacy types Callout, Question and Exercise; the Browser Pane type and its five fields (U3); the seven Draw.io fields (U4); `preset_id`, `theme_extensions`, `runtimes_add` and `bibliography_style_custom`, for which the built-in catalog offers nothing to select or to change; the `asset_mode` choices other than `auto`; four reference styles; `date_mode: generation`, `outputs: none` and `numbering: alpha`; two positions of a contents picture; and the choices of the five `default_*` fields and of `presentation_view` that repeat choices which the tour shows on the setting itself.

### The demonstration App

`manifest.yaml` (proposed):

```yaml
id: lecturer-demo
type: app
name: Lecturer demo
template-mode: augment
output-root: apps/lecturer-demo
outputs: [presentation]
components:
  version: 1
  entry: app/include.js
  ids: [experiment-controls, experiment-histogram, experiment-summary]
inject:
  html-head: [app/demo.css]
include-paths: [app/include.js, app/experiment.js, app/views.js, app/demo.css]
```

- `app/experiment.js` is the pure state. `createExperiment({random})` returns an object with `setDice(n)`, `roll(times)`, `reset()`, `setAutomatic(on)`, `snapshot()` (dice, counts per sum, sample count, mean, standard deviation, expected mean and deviation) and `subscribe(listener)`. It touches neither the document nor timers.
- `app/include.js` holds the one experiment of the deck in module scope. `initializeApp({deck, componentIds})` creates it. `mountComponent({host, componentId, deck})` renders the view for the Component ID, subscribes it, and returns a handle with `setVisible(visible)` and `dispose()`.
- Automatic rolling is one interval timer owned by `include.js`. Each handle reports its visibility; the timer runs only while automatic rolling is on and at least one handle is visible.
- `app/views.js` renders controls (dice 1 to 3, **Roll**, **Roll 100**, **Automatic**, **Reset**), the histogram as inline SVG with a counts or shares toggle that is local to the occurrence, and the summary as a small table. Colours, radius and spacing come from the `--pub-*` custom properties of the deck; `demo.css` adds no colour of its own.
- Controls are buttons and one radio group, so the keyboard works inside a host and the runtime's existing key rule leaves those keys to the Component.

### Shot list

Plugin scenes run in the isolated Logseq 2.0.2 with the Demo graph, light colour scheme, window 1400 × 900. A ribbon scene shows the block's Lecturer controls with the open ribbon, cut out of the page of the Publication. App scenes show the windows of the app in a nested X server of 1280 × 900. One scene of each of these surfaces is repeated in the dark colour scheme. Presentation scenes are 1280 × 720.

| File | Surface | Scene |
| --- | --- | --- |
| `plugin-setup-review.png` | Plugin | Setup after **Review and install**, with the list of changes |
| `plugin-setup-progress.png` | Plugin | Setup during the installation |
| `plugin-toolbar.png` | Plugin | Logseq's toolbar with the Lecturer button |
| `plugin-setup-installed.png` | Plugin | Setup after the installation |
| `plugin-start-values.png` | Plugin | Start values |
| `plugin-outline.png` | Plugin | The beginning of the tour's page with the Lecturer controls of its blocks |
| `plugin-type-chooser.png` | Plugin | The panel that **Lecturer: type and properties** opens for a block |
| `plugin-ribbon-publication.png`, `-composition.png` | Plugin | Publication ribbon: Publication tab, Composition tab with the Apps list |
| `plugin-ribbon-slide.png`, `-slide-design.png`, `-animation.png` | Plugin | Slide ribbon: Slide tab with the layout options, Design tab, Animation tab |
| `plugin-ribbon-block-design.png`, `-block-layout.png` | Plugin | Block ribbon: Design and Layout tabs |
| `plugin-ribbon-table.png`, `-image.png`, `-code.png` | Plugin | Ribbons of a Table, a picture and a code block |
| `plugin-app-component.png` | Plugin | App Component with its App ID and Component ID |
| `plugin-ribbon-profile-theme.png` | Plugin | Design profile, Theme tab |
| `plugin-ribbon-slide-dark.png` | Plugin | Slide ribbon, dark |
| `app-publish.png` | App | Publish tab with the Publications of the Demo graph grouped by parent page and the tour checked |
| `app-publish-running.png` | App | Publish tab during a run |
| `app-problems.png` | App | Problems tab after the run |
| `app-artifacts.png` | App | Artifacts tab after the run |
| `app-settings-connection.png`, `app-settings-appearance.png` | App | Settings pages |
| `app-http-api-help.png` | App | "Set up the Logseq HTTP API" |
| `app-publish-dark.png` | App | Publish tab, dark |
| `preview-title.png`, `preview-slide.png`, `preview-experiment.png` | Presentation | The title Slide, the Slide "Columns" and the histogram Slide after three rolls of 100 |

The tray icon is not a window of the app and is not in the list; Chapter 11 describes it in text.

## Hexagonal realization

### Build the Demo graph / suite foundation, development tooling

- Driving adapter and application entry point: `npm run demo:graph` → `demo/tools/build-graph.mjs`. There is no product application boundary; the tool is a client of the plugin and of Logseq.
- Domain rules and application implementation: none in the product. `demo/tools/source.mjs` reads and validates the source (`readSource`, `checkSource`, `loadSource`) with the contract file as data and the plugin's own `validateAuthoringValue` and `detectContent` for constraints and content kinds. `demo/tools/plan.mjs` is pure: `expectedGraph` states the nodes that a source describes, including the start values that the plugin writes itself, and `compareGraph` lists the differences to a graph that was read back.
- Outbound ports and contract references: the exported authoring contract `apps/lecturer-plugin/docs/authoring-contract.json`; Logseq's plugin editing API; Logseq's file input for assets; the plugin's Setup for Install schema.
- Driven adapters and mappings: `withHost` of `apps/lecturer-plugin/tests/e2e/runtime.mjs` and `initializeGraph` and `call` of its `host.mjs`, bound in `demo/tools/host.mjs`. The plugin's harness is used, not the app's: it loads the built plugin into the pinned Logseq, and the app's harness adds only fixtures that write properties directly. `GraphAccess` in `build-graph.mjs` maps each field type to the plugin API (`upsertBlockProperty` with the entity of a choice, a date page or a node; `addBlockTag`; `insertBlock` with a custom UUID). Setup is driven through the panel's **Review and install** and **Install now** actions, so that the installed schema is the plugin's own.
- Composition location and bindings: `build-graph.mjs` binds the source, the harness and the graph name from `graph.yaml`. The harness profile is `lecturer-demo`, or the value of `LECTURER_DEMO_PROFILE`; `host.mjs` passes it to the harness as `LOGSEQ_E2E_PROFILE`, so test runs, the native check (`lecturer-demo-check`) and the demo do not share a graph.
- Source dependency direction: `demo/tools` → harness modules, two pure modules of the plugin and contract data. Nothing in `apps/*/app`, `apps/lecturer-plugin/src` or `template-modules/` imports `demo/`.
- Representative flow and failure: validate source → start isolated Logseq → Install schema if Setup does not report **Up to date** → read the graph → compare → apply the differences (create pages and blocks by derived UUID, upload assets, move and reorder, update text, assign types, write and remove values, remove blocks and pages that the source no longer contains) → read back and compare again, at most five passes. A validation error stops before Logseq starts. A write error stops the run; the next run repairs the graph because every step is an update by UUID. A build whose read-back still differs fails and lists the differences.
- Verification: design § Verification strategy, rows V1 to V3.

### Generate the demonstration Publications / Publishing

- Driving adapter and entry point: `npm run demo:generate` → `demo/tools/generate.mjs` → `python -I -m app --endpoint … --token-env … check --strict` and `generate`, the invocation that `production-specs/pipeline-native.spec.mjs` uses.
- Application implementation: `app.application.generation.generate` through `app.cli`, unchanged.
- Outbound ports and adapters: unchanged (Logseq gateway, renderers, catalog).
- Composition: `withHost(…, {server: true})` supplies the endpoint and the token of the isolated Logseq. `generate.mjs` writes a settings file of its own, `output/demo/settings.yaml`, so that the settings of the desktop app neither change nor take part. Output goes to the ignored folder `output/demo/`.
- Failure flow: the preflight reads the source, runs before Logseq starts, and names missing FFmpeg, or a missing Draw.io executable (`LECTURER_DEMO_DRAWIO`), together with the Chapter that needs it. Problems are the command's own report and exit code. One class of reported problems is tolerated and counted: the composition notices that the app reports for every Document output with the default composition (`todo.md`, entry A1; `KNOWN_PROBLEMS` in `generate.mjs`). Any other problem fails the command.
- Verification: rows V4 and V5.

### Start an App and mount its occurrences / Reveal browser runtime

- Driving adapter and entry point: `native-runtime.js` (`startApp`, `updateAppComponents`), unchanged.
- Application implementation: `template-modules/apps/lecturer-demo/app/include.js` (`initializeApp`, `mountComponent`), `experiment.js` (`createExperiment`), `views.js`.
- Outbound ports: none. The App uses the host element and the deck's CSS custom properties only.
- Composition: the tour's Apps list selects the App; `staged_composition` binds the placements to the captured entry as for every App.
- Source dependency direction: files of the App import only `./` siblings. Row V8 checks this, with a negative fixture.
- Failure flow: a rejected start leaves the authored fallback and the status visible (existing runtime behaviour).
- Verification: rows V6 to V9.

### Distribute the reviewed public catalog / suite distribution

- Entry point: `apps/lecturer-app/scripts/migration/vendor_artifacts.py`, `scripts/builtin_inventory.py`.
- Change: five entries `apps/lecturer-demo/…` in `apps/lecturer-app/builtin-public-inventory.json`, each with source path and SHA-256, and the regenerated `apps/lecturer-app/app/builtin_artifacts/`.
- Verification: row V10.

### Capture demo screenshots / suite foundation, development tooling

- Entry point: `npm run demo:screenshots [-- --only <text>[,<text>…]] [--surface plugin|app|presentation] [--keep <directory>]` runs `capture.mjs`. It takes the Setup scenes, builds the Demo graph, takes the plugin scenes, generates the Publications into a working folder, takes the app and Presentation scenes and updates `manifest.json`. A run that is limited by `--only` or `--surface` adds and replaces files and removes none.
- `capture-setup.mjs` runs as a process of its own with the profile `lecturer-demo-setup`, which it deletes first, because the scenes before and during an installation need a graph without the Lecturer types. It does not wait for the installation to end.
- `capture-plugin.mjs` uses the open Demo graph. It opens the page of the Publication, scrolls until Logseq has rendered the block of a scene, opens the block's ribbon with its **Edit properties** button, selects the tab with `openTab` of `apps/lecturer-plugin/tests/e2e/ribbon-ui.mjs` and takes the region of the block's Lecturer controls. It never opens a block as a view of its own, because the plugin then freezes Logseq (`todo.md` P2). Before it waits for the controls of a block it scrolls the block into the window, waits until Logseq's database answers a small query at once, and presses the pointer on a block without a type; when the controls still stay away it switches the plugin setting `showLabels` off and on, which makes the plugin read the blocks again (`todo.md` P7, P8). A panel scene presses **Clear history** when the line beside **Operation report** shows a failed read. When a scene fails, the directory of `--keep` receives the Logseq window of that moment.
- `capture-app.mjs` starts Xephyr and runs `capture_app.py` in the app's uv environment, once per colour scheme. The script gives the app a home directory of its own with a settings file that names the HTTP API of the isolated Logseq, starts the real `PresentationApp`, drives it through the scenes (list, selection, a generation, Problems, Artifacts, Settings, help) and captures each top-level window by its X window ID with ImageMagick `import`. The nested X server keeps every other window of the desktop out of the pictures. The app therefore shows the real Publications and the real result of a run, not staged data.
- `capture-preview.mjs` serves the generated Presentation with `deck.mjs` and captures Slides with Playwright Chromium. It fixes the random numbers of the page, so the histogram is the same in every run.
- A captured image replaces the stored file only if the decoded pixels differ (`manifest.mjs`, comparison in Playwright Chromium). The manifest entry records scene, surface, product version from `VERSION`, the Logseq version for plugin scenes, and the SHA-256.
- Verification: rows V11 and V12.

## Delivery slices and risks

1. **The App.** `experiment.js` with its tests, the views, the manifest, inventory and vendored copy, the export test and the browser test. Result: the App works in a fixture Presentation.
2. **Source format and build, thin.** `source.mjs`, validation tests, `build-graph.mjs`, and a tour with the title, one Chapter and one field of every field type. Result: `demo:graph` and `demo:generate` work end to end; U5 is answered.
3. **Content.** Chapters 4 to 9 and the cheat sheet, with the coverage test switched on and the exclusion list filled.
4. **Screenshots.** The capture tools and the manifest; then Chapters 2, 3 and 11, which need the screenshots. U2 and U3 are answered here.
5. **Interactive chapter and closing.** Chapter 10 with the App, Chapter 12, content-fitting review of all Slides, review of both PDFs.
6. **Documentation and evidence.**

Risks beyond the proposal's unknowns:

- The build depends on harness modules that were written for tests. If a helper changes, the demo build breaks; `npm test` does not notice, because it does not start Logseq. Mitigation: row V3 runs the build in the native harness, and Apply records in which command set it runs.
- The harness downloads the pinned Logseq AppImage once. On a machine without network access and without a cached copy the build cannot run.
- Rollback is the removal of `demo/`, the App folder, its inventory entries and the vendored copy. No stored data and no setting of users is affected.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| [specs/demo-graph/spec.md](specs/demo-graph/spec.md) | New capability | `openspec/specs/demo-graph/spec.md` (integration) | Strict OpenSpec validation |
| [specs/interactive-app-components/spec.md](specs/interactive-app-components/spec.md) | ADDED requirement, merged after the delta of `remove-internal-template-catalog` or independent of it; the two deltas touch different requirements | `openspec/specs/interactive-app-components/spec.md` (integration) | Strict validation; re-read the baseline at integration |
| Implementation map § App Component placement and mounting at `e59e825` | Add one sentence: "The built-in App `lecturer-demo` (`template-modules/apps/lecturer-demo`) realizes the contract with deck-scoped state in `app/include.js`; its export, browser and state tests are the in-repository checks of shared deck state." | `openspec/specs/suite-foundation/architecture/implementation-map.md` (integration) | Links resolve; symbols exist |
| No section | New § Demo graph: a table of the five use cases of this design with tool paths and commands, and the statement that `demo/` is outside both product packages | Same file (integration) | Paths exist |
| Implementation map § Required checks | Add: the source, coverage and screenshot-manifest tests run in `npm test`; the build, generation and browser checks run in the native harness | Same file (integration) | Commands exist in `scripts/suite.py` and `package.json` |
| [ADR-suite-017](architectural-decisions/ADR-suite-017.md) | Publish after acceptance | `openspec/specs/demo-graph/architecture/ADR-suite-017.md`, the handbook copy and index (integration) | Number free at integration; status as accepted |
| `openspec/catalog.json` | Add the entry `demo-graph` (depends on `interactive-app-components`, `command-line-automation`, `authoring-setup`); add the App's test to nothing else | `openspec/catalog.json` (integration) | `helpers/catalog.py` check |
| Glossary | See [domain-model-changes.md](domain-model-changes.md) § Publication mapping | `openspec/system-architecture/glossary.md` (integration) | Rendered link |
| `openspec/system-architecture/building-blocks.md` | One paragraph, drafted here: "The Demo graph source (`demo/graph`) and its tools (`demo/tools`) are development content outside the two product packages. The tools build the Demo graph in the isolated Logseq of the plugin's end-to-end harness, generate its Publications with the app's command line and take its screenshots. The built-in App `lecturer-demo` (`template-modules/apps/lecturer-demo`) is catalog content of Publishing." | Same file (integration; the file is part of the protected snapshot) | Whole-section review; book build |
| `apps/lecturer-app/MODULAR_TEMPLATES.md` § Declare a native app component | Add a pointer to the built-in App as a complete example | Same file (Apply) | Paths exist |
| Root `README.md` § Development | Add the demo commands and the links to `user-doc/demo.md` and `demo/README.md` | Same file (Apply) | Commands run |

## Verification strategy

| # | Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- | --- |
| V1 | Source validation rejects unknown types, fields, choices, disallowed types, constraint violations and missing assets | `demo/tools/tests/source.test.mjs` with invalid fixtures, in `npm test` | No Logseq |
| V2 | Coverage of the authoring contract and honesty of the exclusion list | `apps/lecturer-app/tests/native/test_demo_graph_source.py` reads the source with PyYAML and the merged contract with `load_contracts`; fixtures prove that a missing field and an outdated exclusion fail | Checks use, not visual quality |
| V3 | Build the Demo graph: fresh build, rebuild, title edit, other edits, faulty source, read-back, isolated profile | Playwright spec `demo/tools/tests/build.spec.mjs` (`npm run demo:check`) on the native harness; `demo/tools/tests/plan.test.mjs`, in `npm test`, covers the comparison | Needs a display and the pinned Logseq; not in `npm test`. The first run in a new profile installs the schema, which takes about twelve minutes |
| V4 | Clean generation of the Publications, outputs present; the preflight | Same spec: `check --strict` and `generate` report no problem other than the tolerated notices of `todo.md` A1, and the files exist. `demo/tools/tests/generate.test.mjs`, in `npm test`, covers the preflight and the sorting of problems | Needs FFmpeg. `check --strict` does not exit with code 0 while A1 exists |
| V5 | Slides stay at full scale except marked ones | Same spec opens the Presentation and reads the content-fit state of each Slide, as `content-fit.spec.mjs` does | Native size only |
| V6 | Experiment state: rolling, dice change, statistics, subscription | `demo/tools/tests/experiment.test.mjs` with an injected random function, in `npm test` | Pure module |
| V7 | Export of the App: captured files, entry map, no App file in Document output, App absent when not selected | New cases in `apps/lecturer-app/tests/native/test_app_components.py` with `PUBLIC_CATALOG` | Captured-row fixture |
| V8 | The App is self-contained | Test that scans the App's files for import specifiers that do not start with `./` and for `http:` or `https:` references; a fixture file with a forbidden import proves detection | Static scan |
| V9 | Shared state, separate display options, pause, keys, fallback | Rewritten `apps/lecturer-app/tests/e2e/production-specs/app-components.spec.mjs` for `lecturer-demo` in Chromium | Production closure served locally |
| V10 | Inventory and vendored copy | `python3 scripts/builtin_inventory.py`; `test_public_checkout_root_resolves_without_local_artifacts` | Existing gates |
| V11 | Screenshot manifest: every referenced file listed, digests match | Part of V2's test module, in `npm test` | Does not judge whether a screenshot is current |
| V12 | Capture replaces only changed images; version report | `demo/tools/tests/manifest.test.mjs` for the comparison and report functions with small generated images | The captures themselves are inspected by a person |
| V13 | Documentation | `npm run docs:check`, book build, rendered-output check; the procedure of `user-doc/demo.md` is executed once on the development machine | Recorded as execution, with versions |

Existing architecture checks (`scripts/architecture.py`, `scripts/architecture-js.mjs`) keep their scope; this change adds no module to the product packages. `npm run check`, `npm run migration:check`, `npm test` and strict OpenSpec validation run unchanged.

## arc42 views

The mapping above covers the handbook: one paragraph in `building-blocks.md`, the glossary entry, the ADR index link and the implementation-map sections, all at integration.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| New authors: see a complete example and learn where each feature is shown. Prerequisites: checkout, Node.js 24, uv, a display; FFmpeg and Draw.io for all media. | `user-doc/README.md`, `user-doc/SUMMARY.md` | Create `user-doc/demo.md` as a tutorial: build, generate, open the Presentation and the PDF, table of Chapters and features, how to look at the graph (per U1), how to refresh screenshots. Add it to `SUMMARY.md` after the user guide and link it from § First export. | Execute the procedure once; docs check; rendered page; no unfilled starter |
| Authors of App Components: a working example without a separate catalog | `user-doc/app-components.md` (whole page) | Add the built-in App and its three Component IDs to the table and state that it needs only an entry in **Apps**; keep the rows of the separate catalog | Whole-page review; IDs equal the manifest |
| Authors of custom Apps | `apps/lecturer-app/MODULAR_TEMPLATES.md` § Declare a native app component | Pointer to the built-in App | Paths exist |
| Contributors | Root `README.md` | Commands and link | Commands run |

## History

The sections above state the current design. This list records what Apply changed against the design as planned on 2026-12-12, with the evidence that led to each change.

- 2026-12-12, media model. Planned: every media entry is a native asset block. Changed to one asset block per file on the page "Media library" and entries that link it. Evidence: Logseq stores a file once per graph, so a second upload of the same file failed, and the app showed a captioned native asset twice (`todo.md` A7).
- 2026-12-12, third Publication. The Publication "Lightning talk" was added, because a Publication carries one value of each Publication setting and the coverage rule needs the flat structure, the Presentation as the only output and an explicit plugin list.
- 2026-12-12, generation check. Planned: `check --strict` exits with code 0. Changed to a list of tolerated, counted notices, because the app reports the presenting plugins as problems of every Document output (`todo.md` A1).
- 2026-12-13, plugin scenes. Planned: element and window screenshots of a block opened in Logseq. Changed to regions of the Publication's page, because the plugin freezes Logseq when a typed block is opened as a view of its own (`todo.md` P2).
- 2026-12-13, native picture. The source key `native` and the Slide "A picture in Logseq" were added, because the plugin offers no controls for a block that links an asset (`todo.md` P3); without them no scene could show the tab **Image**.
- 2026-12-13, Setup scenes. Planned: scenes of the Demo graph's own installation. Changed to a separate profile that is created anew, because the Demo graph is installed once and kept.
- 2026-12-13, app scenes. Planned: `PresentationApp` with staged state that does not connect to Logseq, captured on the desktop's display. Changed to the real app connected to the isolated Logseq, in a nested X server. Reasons: a staged state can show what the app never shows, and a capture on the desktop's display can contain other windows of the person who runs it. The scene "Problems tab with one staged problem" became the Problems tab after the real run.
- 2026-12-13, scene list. `plugin-type-chooser.png` shows the panel that the block menu command opens, not the slash command, whose list is Logseq's own menu. `plugin-ribbon-block-design.png` and `preview-title.png` were added. `check.mjs` reports the screenshots of an earlier version and then runs `tests/build.spec.mjs`; the read-back report planned for it is the output of the build itself.
- 2026-12-13, looking at the graph (U1). The command `demo:open` was added. Copying the graph into another Logseq was not tried; the user-guide page describes `demo:open` only.
- 2026-12-13, handbook paragraph. Planned: Apply adds one paragraph to `openspec/system-architecture/building-blocks.md`. The file belongs to the protected paths of the snapshot, so the paragraph is drafted in the publication mapping and is written with the integration handoff.
- 2026-12-13, waiting for the plugin's controls. Planned: a scene waits for the controls of its block and opens the page again when they stay away. Changed to the steps named in the use case "Capture demo screenshots". Evidence: with the three Chapters of screenshots the graph had 1062 blocks, and three capture runs failed. A block outside the window had no controls (`todo.md` P8); a read of the plugin that failed while Logseq loaded the page was kept as "no controls" until the plugin's data was cleared (`todo.md` P7); opening the page again made Logseq busy again.
- 2026-12-13, build folders. The names of the build folders in `user-doc/demo.md` are those of a graph that is generated into an empty `output/demo`. The app keeps a build folder for the graph it was generated from, so a graph built in a new profile gets folders with a numbered suffix; both documentation pages say so.
- 2026-12-13, cheat sheet. The first cheat sheet had 13 pages, lacked its first Slide and showed every text, table cell, picture and code block as a callout; this was found when the user read the PDF, not by a check. Four causes: Slides across all columns and a Slide with one column each took a page (`todo.md` A10); the first Slide was a Title Slide, which a PDF does not print (A11); the Design profile set a default view and tone (A12); heading numbering on the Design profile had no effect (A13). Changed: the first Slide is a standard Slide, the layouts are Groups of one Slide with one column at the end, the Chapters are "The outline", "Settings you use most" and "Pictures, code and layouts", the Design profile sets no default view, tone or heading numbering, and the Publication sets heading numbering. The design statement "Roman chapter numbers" was removed: chapter numbering applies to a Presentation, and the cheat sheet has none. The subtitle "on two pages" became "at a glance".
- 2026-12-13, cheat sheet after the change `span-columns-in-place`. That change prints an element across the text columns, and an element with a column count of its own, where it stands (`todo.md` A10, status). The sheet was adapted: the Slide "Where a value comes from" has its text first, then the figure across both columns with a maximum height of 36 mm instead of 60 mm, then a Group across both columns that places two callouts side by side; the first text of the sheet is one line; the text of the Slide "Layouts in one column" no longer says that the Slide starts a page. The sheet keeps three pages; they were read after generation.
