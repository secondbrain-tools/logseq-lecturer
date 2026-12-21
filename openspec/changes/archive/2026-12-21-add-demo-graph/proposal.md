# Proposal for adding a Demo graph

## Why and outcome

Logseq Lecturer has no worked example. A new author learns the product from prose pages in `user-doc/`, which contain no images, and the only complete graphs in the repository are test fixtures that are authored for assertions, not for reading. `user-doc/app-components.md` names Apps that left the repository on 2026-12-11, so the guide has no App Component example that a reader can run with the shipped app.

The outcome is a **Demo graph** (proposed term, defined in the [demo-graph delta](specs/demo-graph/spec.md)): a Logseq DB graph, built from reviewable sources in the repository, that contains

1. the Publication **Logseq Lecturer tour**, a Presentation and PDF that explain how to install, author, generate and present with the Lecturer plugin and the Logseq Lecturer app, and that use the layout, styling, media, animation, contents and source features of the authoring contract;
2. screenshots of the plugin's toolbar button, Setup panel and ribbons, of the app's windows, and of the generated Presentation;
3. placements of a new built-in App, `lecturer-demo`, whose three Components show one sampling experiment on three Slides with one shared state.

Authors read the tour as a tutorial and open the Demo graph as a reference for every field. Maintainers get a regression input that exercises the whole authoring contract through the real plugin and the real command line.

Established terms are defined at their owners: Publication, App Component and the processes Install schema and Edit publication in the [Authoring model](../../../specs/suite-foundation/domain-model.md); App Preset, Component declaration, Diagnostic, Plan output and Publish generation in the Publishing model in the same file; the App Component contract in [interactive-app-components](../../../specs/interactive-app-components/spec.md); the reviewed public catalog in [suite-distribution](../../../specs/suite-distribution/spec.md).

## Scope and acceptance

1. `npm run demo:graph` creates the graph **Lecturer Demo** in the isolated, pinned Logseq of the existing end-to-end harness. The graph contains the Publications **Logseq Lecturer tour** and **Cheat sheet**, one Publication Group that lists both, the Design profile **Demo** and three Source pages. A second run changes nothing.
2. `npm run demo:generate` generates both Publications through the real `logseq-lecturer generate` command. `logseq-lecturer check --strict` reports no problem for either Publication.
3. Every field of the packaged authoring contract that is not retired is either set somewhere in the Demo graph source or listed in an exclusion list with a reason. Adding a field to the contract without one of the two fails `npm test`.
4. On the three Slides of the chapter "Interactive components", rolling the dice on one Slide changes the histogram and the summary on the other two. Two histograms on one Slide show the same samples and keep separate display options.
5. The PDF of the tour shows the static fallback of every App Component and contains no file of the App.
6. `npm run demo:screenshots` writes the screenshots named in the design's shot list from the real plugin in Logseq and from the real app window, both showing the Demo graph.
7. The user guide gains a page that explains how to build, generate and read the demo.

Non-goals:

- A release artifact that contains the built graph. Readers build the graph from a checkout in this change (decision D4). A downloadable graph is a later change to release CI.
- State shared between two browser windows, for example a presenter window. The App Component contract mounts per window; this change does not extend it.
- New authoring fields, layouts or runtime features. The demo uses what exists. A feature that the demo cannot show is recorded as an exclusion, not built.
- A new Theme or Template. The demo's appearance comes from a Design profile over Suite Default and the `default` Theme.
- Fixing the scenarios of *Mount independent component occurrences in the native Reveal deck* that still name the removed LLM and ANN Apps. They are reported in [impact.md](impact.md).

## Owning contexts and architecture

- **Suite foundation** owns the Demo graph as a suite deliverable. It is authored content plus development-only tooling. It adds no business rule and no application boundary; it drives the two contexts only through their published entry points: Authoring through the plugin's Setup and Logseq's editing API, Publishing through the command line of ADR-suite-014.
- **Publishing** owns the App `lecturer-demo` as an artifact of the reviewed public catalog. It uses the existing Component declaration and mounting contract (ADR-interactive-app-components-001) without changing it.
- **Authoring** is a consumer only: the Demo graph source refers to fields by the keys of the exported authoring contract.

The implementation map and the enforced dependencies stay as they are. The design adds one executable rule: the App's files import nothing outside their own folder and refer to no network address.

## Capabilities

### New Capabilities

- `demo-graph`: build the Demo graph from reviewed sources, generate its Publications without problems, cover the authoring contract, and keep the screenshots traceable to the product version they show.

### Modified Capabilities

- `interactive-app-components`: one ADDED requirement, *Supply the built-in demonstration App*.

`suite-distribution` is not modified. *Distribute the reviewed public catalog* already admits additional artifacts through the reviewed public inventory; this change adds inventory entries and no obligation.

## Decisions and risks

Decisions D1 to D4 were put to the user with a recommendation on 2026-12-12; the user chose the recommended option for each when asking for this change to be written. D5 and D6 were proposals of this plan; the user confirmed both on 2026-12-12 when asking for Apply to start.

- **D1 (chosen):** The repository holds the Demo graph as outline files and assets. A build command authors the DB graph through the real plugin. The binary `db.sqlite` is not committed. Rationale and alternatives: [ADR-suite-017](architectural-decisions/ADR-suite-017.md), status Proposed.
- **D2 (chosen):** The App `lecturer-demo` is a built-in in `template-modules/apps/lecturer-demo` and ships with the app. No Preset is added; the Demo graph selects the App through the Publication's **Apps** list, so no menu of the desktop app changes.
- **D3 (chosen):** Screenshots are committed as assets of the Demo graph and regenerated by a command. They are demo content. The evidence rule of `openspec/config.yaml` concerns captures stored in a change as proof and does not apply to them; this change stores none.
- **D4 (chosen):** Distribution of a built graph is out of scope (see non-goals).
- **D5 (chosen):** The outline files are YAML. The seeding tool declares the npm package `yaml`, which is already installed as a dependency of the OpenSpec CLI, as its own pinned development dependency. The app's tests read the same files with PyYAML, an existing dependency.
- **D6 (chosen):** The demo content is written in English.

Unknowns and the work each blocks:

| Unknown | Blocks | Planned resolution |
| --- | --- | --- |
| U1: How a reader opens a graph built in the isolated Logseq in their own Logseq 2.x (copying the graph folder or an import) has not been tried. | The "explore the graph" procedure of the new user-guide page. | Try both in Apply. If neither is safe, the page describes only `npm run start` of the harness, which opens the isolated instance. |
| U2: Earlier captures of Tk tooltips and dialogs came out blank (critique evidence of `refresh-desktop-appearance`). | The dialog and tooltip entries of the shot list. | Capture each top-level window by its X window ID. Entries that still fail are dropped from the shot list and from the Slides that use them. |
| U3: What a Browser Pane shows in a generated Presentation that is opened without a running presentation session is not verified. | The optional Slide "Browser Pane". | Verify in Apply. Without a useful static result the Slide is omitted and the Browser Pane fields are excluded with that reason. |
| U4: Video needs FFmpeg and Draw.io diagrams need the Draw.io executable on the machine that generates. | Clean generation on machines and CI runners without them. | The generation check is a native-harness check, not part of `npm test`. Prerequisites are stated in the user-guide page. |
| U5: Whether the existing seeding helpers can write every field type (node references, multiple choices, dates, assets) for all fields has only been shown for the fields the fixtures use. | Coverage acceptance 3 for the affected fields. | The first working slice seeds one field of every type. A type that cannot be written is fixed in the tool or the fields are excluded with that reason. |
| U6: `default-title-slides-to-presentation` (0 of 5 tasks) changes a ribbon label for Title Slides. | Final plugin screenshots. | Recapture after that change is applied; the capture command exists for this. |

Risk: screenshots become outdated with every visible change of the plugin or the app. The manifest records the product version of each capture, and the demo check reports older captures (see the `demo-graph` delta). Risk: committed PNG files grow the repository with each recapture; the capture command rewrites only screenshots whose pixels changed.
