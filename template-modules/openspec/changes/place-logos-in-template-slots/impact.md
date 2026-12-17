# Impact: place-logos-in-template-slots

## Reviewed baseline

- Revision `83ecac6` on branch `fix-demo-graph-findings`, with the uncommitted work of `refresh-suite-default-slides` and four unapplied A16 changes in the checkout.
- `openspec/specs/neutral-default-theme/spec.md`, "Select and inherit an independent Theme": a derived Theme's resource roles take priority; a missing declared asset fails before a generation is committed; a generation keeps the bytes of the assets it captured.
- Delta of `declare-theme-tokens`, "Declare and resolve Theme tokens": types `color` and `length`; sources in the order Theme extensions, Theme chain, Template default; a wrong type fails.
- Delta of `add-inverse-slide-variant`: each Slide is marked dark or light.
- `openspec/specs/suite-foundation/spec.md`, "Capture snapshot and plan output": Publishing reads native snapshot inputs; the requirement does not list which nodes are read.
- `openspec/specs/authoring-ribbons/spec.md`: no requirement on block types under a Design profile.
- Code read on 2026-12-14:
  - `apps/lecturer-app/app/native_processor.py` (`_payload`): the Theme resource roles are a fixed list — for the Presentation stylesheet, logo, cover and edge stylesheet; for the Document three modules, logo and cover; each file must be in the Theme's `include-paths` and is captured under `themes/<theme id>/`.
  - `app/renderer/presentation.py`: on a Title Slide the logo is written before the title as `<img class="pub-theme-logo">` with a width of at most 20 % and a height of at most 5 rem. No other Slide gets a logo.
  - `app/renderer/typst_renderer.py`: the Document's title block shows the logo at 20 % width.
  - `template-modules/templates/suite-default/`: no file mentions a logo; the Title Slide prints the renderer's title markup.
  - `app/logseq/snapshot.py`: the snapshot reads the outline of the Publication and one row for the Design profile; the profile's children are not read. Every captured row and asset is a dependency of the snapshot's digest.
  - `app/logseq/repository.py`: `children` and `children_for` read direct children of given nodes.
  - `app/authoring/backgrounds.py`: a background block must hold exactly one media part and nothing else; a violation fails with the block as source.
  - `apps/lecturer-plugin/config/design-schema.js`: the block types Slide background and Block background, with `contexts: ['slide']`; `config/schema.js`: contexts are guidance for the type selector, not a restriction.
- Evidence gaps:
  - Whether the plugin's type selector and ribbon appear for a block under a Design profile was not tried; the Logseq connection failed during planning.
  - How the snapshot's asset reader finds the image of a block, and whether it would find one outside the Publication's outline, was not traced.
  - Whether a Design profile is always a page, or can be a block inside another page, was not established; the design reads direct children in both cases.
  - The geometry of Suite Default's title row was not measured for a logo beside the title.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `neutral-default-theme` | Owner of Theme composition, Design profile resolution toward a Template, and the look of Suite Default | Contract delta | Three added requirements. |
| `authoring-ribbons` | Owner of the editors in Logseq | Contract delta | One added requirement for the Logo block. |
| `suite-foundation` | Owner of "Capture snapshot and plan output" and of the implementation map | Companion publication, no requirement delta | The requirement does not enumerate captured nodes; the new reading is stated in `neutral-default-theme` and mapped in the implementation map. |
| `command-line-automation` | Owner of `catalog show` | Unchanged | Image tokens are reported by the rule that `declare-theme-tokens` adds. |
| `slide-content-fitting` | Consumer of the Slide's layout | Unchanged | The corner logo lies in the title row and does not take height from the content. Its tests are re-run. |
| `suite-distribution` | Owner of the packaged catalog | Unchanged | No file kind is added. |
| `demo-graph` (unsynced delta of `add-demo-graph`) | Consumer | Unchanged | The demo has no logo. |

## Boundary assessment

- **Edit publication (Authoring).** One block type and two choice fields; the type is suggested under a Design profile. Changed: the plugin's schema definition, help, ribbon placement, the exported projection.
- **Contract Authoring → Publishing.** A new revision file `logo-authoring-extension.json` with one type and two fields; additive under ADR-suite-011.
- **Capture snapshot (Publishing).** Changed: `SnapshotAcquirer` reads the direct children of the Design profile that carry the Logo type and adds them, with their images, to the snapshot's support rows, assets and dependencies. Driven adapter: the existing native repository; no port is added.
- **Plan output and Publish generation (Publishing).** Created: the rule that selects a logo for a slot and a scheme, as pure functions in `app/authoring/`. Changed: the token rule (type `image`), `NativeProcessor._payload` (binding of image tokens and profile logos to captured files), both renderers, the shell context.
- **Template artifact `suite-default`.** Manifest, shell and styles.
- **Bundled catalog.** Derived copies and the inventory follow.

## Model, architecture, and documentation effects

- Domain model and glossary: not affected (`domain-model-changes.md`).
- `openspec/specs/suite-foundation/architecture/implementation-map.md`: one sentence each under Capture snapshot and "Template composition and neutral design".
- ADRs: none added (`architectural-decisions.md`).
- `contracts/README.md`: the list of Authoring-owned revisions gains "Logo".
- `apps/lecturer-app/MODULAR_TEMPLATES.md`: the token type `image`, the logos a shell receives, the legacy resource role.
- `template-modules/templates/suite-default/README.md`: the five tokens.
- `apps/lecturer-app/app/authoring/diagnostic_text.py`: texts of the new failures.
- `todo.md`, entry A16: the wish this change covers.

## Slide reference impact

- `openspec/changes/place-logos-in-template-slots/specs/authoring-ribbons/spec.md` no-impact — The delta defines the offer and the controls of the type Logo; it does not change the Outline annotation of a Slide reference.
- `apps/lecturer-app/app/contracts/logo-authoring-extension.json` no-impact — The extension adds the type Logo and its two fields. How a misplaced Logo affects a Slide reference is assessed at the evaluators below.
- `apps/lecturer-app/app/contracts/manifest.json` no-impact — The manifest only adds the checksum and order of the extension of this change; the fields that decide Slide references and presentation eligibility keep their definitions.
- `apps/lecturer-plugin/config/authoring-semantics.js` no-impact — The two Logo fields gain defaults; no default of a field that decides presentation eligibility changes.
- `apps/lecturer-plugin/config/design-schema.js` no-impact — The type Logo and its two fields are added; the fields that decide Slide references and presentation eligibility are unchanged.
- `apps/lecturer-plugin/config/schema.js` no-impact — The type selector offers Logo only under a Design profile; presentation eligibility is unchanged.
- `apps/lecturer-plugin/src/main.js` no-impact — The type selector takes the node above into account; the presentation of Slide references in the editor is unchanged.
- `apps/lecturer-plugin/src/outline-fields.js` no-impact — The model gains the types of the node above for the type selector; the Slide reference context is read as before.
- `apps/lecturer-plugin/src/chapter-start-reference.js` changed — Content below a Logo outside its Design profile does not establish a Chapter-start position. [Logo outside a Design profile](../../../contracts/slide-reference-vectors.json#logo-outside-design-profile), [implementation](../../../apps/lecturer-plugin/src/chapter-start-reference.js), [app vector test](../../../apps/lecturer-app/tests/native/test_slide_reference.py), [plugin vector test](../../../apps/lecturer-plugin/tests/slide-reference.test.js).
- `apps/lecturer-plugin/src/structure-context.js` changed — The Outline recognizes the kind Logo, so content below it does not establish a Chapter-start position. [Logo outside a Design profile](../../../contracts/slide-reference-vectors.json#logo-outside-design-profile), [implementation](../../../apps/lecturer-plugin/src/structure-context.js), [app vector test](../../../apps/lecturer-app/tests/native/test_slide_reference.py), [plugin vector test](../../../apps/lecturer-plugin/tests/slide-reference.test.js).
- `apps/lecturer-app/app/authoring/chapter_start_reference.py` changed — Content below a Logo outside its Design profile does not establish a Chapter-start position. [Logo outside a Design profile](../../../contracts/slide-reference-vectors.json#logo-outside-design-profile), [implementation](../../../apps/lecturer-app/app/authoring/chapter_start_reference.py), [app vector test](../../../apps/lecturer-app/tests/native/test_slide_reference.py), [plugin vector test](../../../apps/lecturer-plugin/tests/slide-reference.test.js).
- `apps/lecturer-app/app/authoring/planner.py` changed — A Logo outside its Design profile is left out of the Presentation with everything below it. [Logo outside a Design profile](../../../contracts/slide-reference-vectors.json#logo-outside-design-profile), [implementation](../../../apps/lecturer-app/app/authoring/planner.py), [app vector test](../../../apps/lecturer-app/tests/native/test_slide_reference.py), [plugin vector test](../../../apps/lecturer-plugin/tests/slide-reference.test.js).
- `apps/lecturer-app/app/authoring/structure.py` changed — A Logo outside its Design profile no longer stops generation, so that the planner can leave it out. [Logo outside a Design profile](../../../contracts/slide-reference-vectors.json#logo-outside-design-profile), [implementation](../../../apps/lecturer-app/app/authoring/structure.py), [app vector test](../../../apps/lecturer-app/tests/native/test_slide_reference.py), [plugin vector test](../../../apps/lecturer-plugin/tests/slide-reference.test.js).
- `apps/lecturer-app/app/logseq/snapshot.py` changed — The captured reference facts recognize the kind Logo. [Logo outside a Design profile](../../../contracts/slide-reference-vectors.json#logo-outside-design-profile), [implementation](../../../apps/lecturer-app/app/logseq/snapshot.py), [app vector test](../../../apps/lecturer-app/tests/native/test_slide_reference.py), [plugin vector test](../../../apps/lecturer-plugin/tests/slide-reference.test.js).
- `apps/lecturer-app/app/logseq/target_snapshot.py` no-impact — The Logo images of the Design profile are captured as assets; the planned Slides and each Slide reference are unchanged.
- `apps/lecturer-app/app/native_processor.py` no-impact — The renderer receives the Logo images; the planned Slides and each Slide reference are unchanged.
- `contracts/slide-reference-vectors.json` changed — A shared case for a Logo outside its Design profile is added; every other case is unchanged. [Logo outside a Design profile](../../../contracts/slide-reference-vectors.json#logo-outside-design-profile), [implementation](../../../apps/lecturer-app/app/authoring/chapter_start_reference.py), [app vector test](../../../apps/lecturer-app/tests/native/test_slide_reference.py), [plugin vector test](../../../apps/lecturer-plugin/tests/slide-reference.test.js).

## arc42 impact

No view changes. Capture snapshot reads more nodes through the same repository adapter; the contract gains a type and two fields; Themes gain values of an existing mechanism. The implementation map follows at integration.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Author who wants a logo on the Slides | `user-doc/defaults.md`, the profile setup example; `user-doc/README.md` links there | Add a unit: drop the image into the Design profile page, choose the type Logo, the two fields, a second block for dark Slides, where the logo appears in each output. |
| Author whose logo does not appear | The same unit | State the conditions: the Publication uses the profile, the block holds exactly one image, Decoration is shown on the Slide. |
| Maintainer of a Theme | `user-doc/themes.md`, "Select an independent theme": the example ships `cover.svg` | Extend the example by a logo file and its tokens; state that `presentation-logo` keeps working and what replaces what. |
| Maintainer of a Template or copy | `user-doc/themes.md`, "Customize a template copy" | Add: declaring image tokens, the logos a shell receives, the size token. |
