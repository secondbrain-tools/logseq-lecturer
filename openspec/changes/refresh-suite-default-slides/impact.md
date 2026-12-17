# Impact: refresh-suite-default-slides

## Reviewed baseline

- Revision `94c9b8a` on branch `fix-demo-graph-findings`, with uncommitted work of two other changes in the checkout (`report-only-real-generation-problems`, `treat-linked-assets-as-media`).
- `openspec/specs/neutral-default-theme/spec.md`, all thirteen requirements. None names a text size, a distance, a capitalization or a colour value. "Render a neutral starting design" requires a light default with dark text and a restrained accent, a plain title surface and no heading prefix. "Customize appearance through existing boundaries" requires that accent-bearing headings use the resolved accent. "Apply Theme-owned edge decoration in the shared frame" keeps the edge region outside the scaled slide canvas.
- `openspec/specs/presentation-contents/spec.md`: owns which lists and headings a chapter-start slide has; "Apply the selected Theme to generated contents slides" exposes these slides to the Theme as standard Slides.
- `openspec/specs/slide-content-fitting/spec.md`: owns the order of fitting and the alignment of scaled content with the Slide title's left edge.
- `openspec/specs/suite-foundation/architecture/implementation-map.md`, "Template composition and neutral design".
- Template sources: `template-modules/templates/suite-default/presentation.html`, `template/theme.css`, `layout.css`, `native-adapter.css`, `headings_lists.css`, `layout-spacing-system.css`, `layout.js`, `reveal-theme/white.css`, `tabler-icons/`; `template-modules/themes/default/manifest.yaml`.
- Renderer resources that the template's rules meet in the cascade: `apps/lecturer-app/app/renderer/resources/native.css`, `runtime/reveal.css`, `runtime/native-runtime.js` (it publishes the Reveal instance as `window.LecturerDeck`), and `app/renderer/layouts.py` (the gap of a layout is `var(--pub-spacing,1rem)` times 0.5, 1 or 2).
- The generated tour of the Demo graph (build of 2026-12-13 in the worktree of branch `add-demo-graph`, same revision), measured in Chromium.
- Evidence gap: the local Themes that the user guide names (`esslingen-presentation`, `hs-esslingen`, `standard-vscode`) are not in this repository and were not inspected.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `neutral-default-theme` | Owner of the look of Suite Default | Contract delta | Seven added requirements (frame colour, footer, distances, text hierarchy, surfaces and tone labels, chapter-start slide, Title Slide). |
| `presentation-contents` | Owner of the lists of a chapter-start slide | Unchanged | Entries, order, headings, links and the highlight choice stay as planned; only their styling changes. |
| `slide-content-fitting` | Consumer of the content area | Unchanged | The order of fitting and the alignment rule hold for the new padding; the content area keeps its top-left corner at the title's left edge. |
| `media-sizing` | Consumer of the content area | Unchanged | The preferred media height stays 500 px; the template does not override it. |
| `authoring-ribbons`, `authoring-setup` | Owners of the settings in Logseq | Unchanged | No field, label, choice or stored value changes. |
| `interactive-app-components` | Consumer of `--pub-radius` and `--pub-gap` in the demonstration App | Unchanged | Both properties keep their names and meanings. |
| `demo-graph` (unsynced delta of `add-demo-graph`) | Consumer | Unchanged | Its requirements name no colour, size or distance; its check "every Slide but one at full size" is re-run. |

## Boundary assessment

- **Template artifact `suite-default`.** Its stylesheets and its `layout.js` change. Its entrypoint `presentation.html`, its manifest's `include-paths` and its declared capabilities do not change: every icon that the tone labels use is already declared.
- **Theme artifact `default`.** One value of `authoring-defaults` changes: `theme_accent` becomes `#1b5f7a`.
- **Renderer (`BlockRenderer`, `PresentationRenderer`, `GeneratedContent`).** Unchanged. The template relies on markup that exists: `.pub-slide-header`, `.pub-slide-title`, `.pub-view-*`, `.pub-tone-*`, `.pub-status`, `[data-kind]`, `.pub-presentation-contents`, `.title-banner`, `[data-template-footer]`, `[data-template-page]`.
- **Reveal runtime.** Unchanged. `layout.js` reads the scale and the position of the slide canvas from the Reveal instance that the runtime already publishes.
- **Bundled catalog.** `apps/lecturer-app/app/builtin_artifacts/` and `apps/lecturer-app/builtin-public-inventory.json` follow the changed sources through the existing generator; the changed files are inputs of the sealed Suite Default receipt in `app/qualifications/`, so a new receipt is sealed.

No cross-context contract, port of another context or shared kernel changes.

## Model, architecture, and documentation effects

- Domain model, glossary and process definitions: not affected; see `domain-model-changes.md`.
- `openspec/specs/neutral-default-theme/spec.md`: seven requirements are merged during integration.
- `openspec/specs/suite-foundation/architecture/implementation-map.md`, "Template composition and neutral design": the paragraph names the tests that exercise the template. It names no test file, so the browser test file that Apply added needs no entry.
- `template-modules/templates/suite-default/README.md`: lists the customization entry points; gains the new custom properties.

## arc42 impact

No view changes. The template is a catalog artifact inside the Publishing building block that the handbook already shows.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Author who chooses a starting design | `user-doc/themes.md`, "Choose a starting design": names a "restrained blue-gray accent" | Update the sentence to the look after this change. |
| Author who sets **Theme spacing** | `user-doc/themes.md`, "Change colors through a Design profile": says only that spacing uses "the existing supported values" | Add that the template's own default follows the text size and that an authored length is absolute in both outputs. |
| Author who styles Title Slides | `user-doc/themes.md`, "Style Title Slides and presentation edges" | Review as a whole; state what Plain and Banner show. Footer behaviour is described there and stays true. |
| Maintainer who edits a template copy | `user-doc/themes.md`, "Customize a template copy", table of entry points | Add the custom properties for the Slide's inset and the text sizes. |
| Reader of the Demo graph's documentation | `user-doc/demo.md`, `demo/README.md` | Correct any statement about the Demo profile's font and spacing; another change is editing both files. |
