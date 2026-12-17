# Impact: add-inverse-slide-variant

## Reviewed baseline

- Revision `83ecac6` on branch `fix-demo-graph-findings`, with the uncommitted work of `refresh-suite-default-slides` and the unapplied changes `declare-theme-tokens`, `ship-fonts-with-themes` and `fill-slide-footer-from-publication` in the checkout.
- `openspec/specs/neutral-default-theme/spec.md`:
  - "Resolve a Title Slide style independently of the Theme": the precedent for a Template-declared list of styles (`title-slide-styles`); an unsupported explicit style fails generation.
  - "Style existing layouts and Table views" and "Render a neutral starting design": the colours of Suite Default come from the Theme's fields.
  - No requirement covers a Slide with other colours than the Theme's.
- Delta of `declare-theme-tokens`: Theme tokens of the types `color` and `length`, set by a Theme and replaceable by a Design profile.
- `openspec/specs/authoring-ribbons/spec.md`: a Slide's tab Slide holds "the visible slide elements, background and frame"; "Select the style of a Title Slide" is the precedent for one added choice.
- Code read on 2026-12-14:
  - `apps/lecturer-plugin/docs/authoring-contract.json`: a Slide has `slide_background` (a colour or an asset), `background_opacity`, the toggles for title, header, footer and decoration, and `title_slide_style`; no field changes the text colour of a Slide.
  - `apps/lecturer-app/app/renderer/presentation.py`: a Slide background is a layer inside the Slide; the Slide element carries `data-slide-type`, `data-hide-chrome`, `data-hide-footer` and `data-title-style`.
  - `app/template_architecture/catalog.py`, `models.py`, `resolver.py`: `title-slide-styles` is read from the Template manifest and passed to the renderer.
  - `template-modules/templates/suite-default/template/theme.css`: the roles `--suite-background`, `--suite-text`, `--suite-accent` and the derived roles for muted text, surface and border are declared once for the document; `semantic-blocks.css` derives the fills of tones the same way.
  - `template/native-adapter.css`: the Slide, the page around it and the footer take their colours from these roles; a code block uses the surface and text roles.
  - `apps/lecturer-app/app/media/math.py` and `app/renderer/block_renderer.py`: a formula is compiled once to an image with black glyphs, independent of the Theme, and shown with `<img>`. Corrected during Apply: the image also had an opaque white page behind the glyphs.
- Evidence gaps:
  - What the fields View and Tone do on a Slide element itself was not traced; this change does not alter them.
  - How highlighted code gets its colours on Slides was not read; `todo.md` lists an open defect there (A15).
  - Whether a browser filter keeps the hue of a coloured formula well enough was not tried.
  - Whether Theme-owned edge decoration needs to react to an inverse Slide was not reviewed with a real branded Theme.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `neutral-default-theme` | Owner of what a Template declares and of the look of Suite Default | Contract delta | Two added requirements. |
| `authoring-ribbons` | Owner of the Slide ribbon | Contract delta | One added requirement for the control. |
| `suite-foundation` | Owner of the implementation map and of "Install schema" | Companion publication, no requirement delta | One sentence in the map. |
| `slide-context-formatting` | Owner of formatting that depends on the Slide type | Unchanged | The variant does not change a Slide's type or its children's formatting rules. |
| `slide-content-fitting`, `media-sizing` | Consumers of the Slide's layout | Unchanged | A variant changes colours only. Their tests are re-run. |
| `presentation-contents` | Owner of generated contents and Chapter-start Slides | Unchanged | Which lists a Chapter-start Slide shows does not change. Its colour variant is resolved by the requirement "Render a Slide in a variant that the Template supports" of this change, which names the Chapter-start variant. |
| `command-line-automation` | Owner of `catalog show` | Unchanged | The three tokens appear through the rule that `declare-theme-tokens` adds. Reporting the declared variants is not added. |
| `demo-graph` (unsynced delta of `add-demo-graph`) | Consumer | Unchanged | The demo uses no inverse Slide; its list of exclusions names the two fields with the reason. |

## Boundary assessment

- **Edit publication (Authoring).** Two choice fields: Slide variant on Slide, Publication and Design profile; Chapter-start variant on Chapter, Publication and Design profile. The ribbon places them. Changed: the plugin's schema definition, `config/property-help.js`, `src/ribbon-model.js`, the exported projection.
- **Contract Authoring → Publishing.** A new revision file `slide-variant-authoring-extension.json` in `apps/lecturer-app/app/contracts/`, registered in `manifest.json`; additive under ADR-suite-011.
- **Plan output and Publish generation (Publishing).** Driving entry points are unchanged. Changed: `TemplateCatalog` and the Template model (manifest key `slide-variants`), `NativeProcessor` (passes the declared variants), `PresentationRenderer` (variant and dark mark per Slide). Created: the rule "is this pair of colours dark" as a pure function in `app/authoring/styling.py`. No outbound port is added.
- **Template artifact `suite-default`.** Manifest, colour roles, frame script.
- **Bundled catalog.** Derived copies and the public inventory follow.

## Model, architecture, and documentation effects

- Domain model and glossary: not affected (`domain-model-changes.md`).
- `openspec/specs/suite-foundation/architecture/implementation-map.md`, "Template composition and neutral design": one sentence.
- ADRs: none added (`architectural-decisions.md`).
- `contracts/README.md`: the list of Authoring-owned revisions gains "Slide variant".
- `apps/lecturer-app/MODULAR_TEMPLATES.md`: the manifest key `slide-variants` and the two attributes a Template receives.
- `template-modules/templates/suite-default/README.md`: the three tokens.
- `apps/lecturer-app/app/authoring/diagnostic_text.py`: the text of the new notice.
- `todo.md`, entry A16: the wish this change covers.

## Slide reference impact

- `openspec/changes/add-inverse-slide-variant/specs/authoring-ribbons/spec.md` no-impact — The delta adds controls for the colours of Slides; it does not change Outline references or presentation eligibility.
- `apps/lecturer-app/app/contracts/slide-variant-authoring-extension.json` no-impact — The extension adds the variants of Slides and of Chapter-start Slides. They select colours and do not decide presentation eligibility.
- `apps/lecturer-app/app/contracts/manifest.json` no-impact — The manifest only adds the checksum and order of the extension of this change; the fields that decide Slide references and presentation eligibility keep their definitions.
- `apps/lecturer-plugin/config/authoring-semantics.js` no-impact — The Chapter-start variant is active only with a Chapter-start mode, but it does not change that mode or presentation eligibility.
- `apps/lecturer-plugin/config/design-schema.js` no-impact — The variant field is added; no field that decides Slide references or presentation eligibility changes.
- `apps/lecturer-plugin/config/editor-schema.js` no-impact — The Chapter-start variant is added beside the unchanged Chapter-start mode, which alone decides whether the Slide takes a reference position.
- `apps/lecturer-app/app/native_processor.py` no-impact — The renderer receives the variants that the Template supports; the planned Slides and each Slide reference are unchanged.

## arc42 impact

No view changes. The change adds a field to an existing contract and a declaration to an existing artifact kind. The implementation map follows at integration.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Author who wants a dark Slide | `user-doc/README.md`, the passage on the Slide's tabs | Add: the control Variant, what Inverse changes, that a Slide background still applies, and the advice for a diagram with dark lines. |
| Author with a photo behind light text | The same passage, where the Slide background is explained | Add one example: a Slide background block plus Inverse. |
| Maintainer of a Theme | `user-doc/themes.md`, the section on Theme tokens that `declare-theme-tokens` adds | Add the three tokens and the rule for their defaults. |
| Maintainer of a Template or copy | `user-doc/themes.md`, "Customize a template copy" | Add: `slide-variants` in the manifest, the two attributes on a Slide, what an older copy does. |
