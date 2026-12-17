# Design: modularize-presentation-appearance

## Approach and decisions

Keep a shared Reveal shell in Suite Default and reuse its existing title, content, metadata, footer and page-number regions. Expose two title arrangements and a single optional Theme-owned region for edge decoration. Define the compatibility contract on the Template manifest and use the existing Theme manifest and resource capture. An authored style is an ordinary field resolved by Publisher. Theme CSS styles the resolved appearance and retains the current layout and view meanings.

### Example

The reference configuration is a local presentation Theme derived from `default`. It supplies a Banner default, a local title photo and an edge stylesheet for the right and bottom rails. An author selects this Theme on a Design profile. A Title Slide can inherit Banner or select Plain, and a standard slide can hide decoration using the existing control. A two-column layout and a highlighted Table view use their existing selectors. The local example illustrates modular composition without changing the meaning of `standard-vscode` selections or claiming full parity with its legacy Reveal shell.

The Esslingen presentation Theme uses the legacy right rail width and bottom band dimensions. Its edge stylesheet vertically centers the visible slide number in the band while keeping the existing right inset. The shared frame continues to control when the band and number are visible.

The Esslingen edge stylesheet also restores the legacy top-right logo using the original SVG already carried by the local remote-notes-server runtime. The Theme declares its own copy so capture resolves the stylesheet and image together. The shared edge region controls the logo's visibility.

## Hexagonal realization

### Edit publication / Authoring

- Add an optional presentation choice `title_slide_style` with stable values `plain` and `banner` in `apps/logseq-plugin/config/design-schema.js`. Define scope on Slide and Design profile and a qualified profile default for the same value. Scope the Slide control to typed Title Slides with the existing declared visibility predicates. Preserve an inactive stored value when the type changes. Use the existing unset representation for inheritance.
- Place the choice once in the existing appearance workflow through `apps/logseq-plugin/src/ribbon-model.js`. Reuse native field validation and guarded save/read-back. Prepare matching producer projections and an additive consumer revision using the existing Theme contract publication mechanism. Authoring has no dependency on renderer code or installed catalog discovery.

### Plan output / Publishing

- Use the active Authoring projection to decode the style and extend the normal `app/authoring/resolver.py::SettingsResolver` path for the required precedence. Keep the value presentation-only and applicable to the Title Slide. Extend the existing Theme default validation in `app/template_architecture/resolver.py::TemplateCompositionResolver` narrowly for this field. Resolve parent values before applying Design profile and Slide overrides. Inspect the distinct implicit Template fallback and explicit `plain` before assigning diagnostics. Preserve legacy shells when there is no style selection or decoration declaration.
- When the installed Authoring projection lacks the optional style field, Publishing still validates and renders the Theme's catalog default. Pass it to the presentation renderer as a fallback and omit it from contract-driven settings. Ignore Theme title styles for document output.
- Add optional manifest declarations for supported Title Slide styles and for the edge region. Suite Default advertises `plain` and `banner` and the region. Use additive support markers so existing Templates that implement older appearance hooks behave as before. Validate explicit incompatible values at the preparation boundary before a generation commits. Keep Authoring responsible for native field identity and Publishing responsible for catalog compatibility.

### Publish generation / Publishing

- In `app/native_processor.py::NativeProcessor._payload`, bind the effective Theme's `presentation-edge-stylesheet` resource from the captured bundle using the same declared-resource boundary as existing presentation CSS. The stylesheet enables the optional region. Its relative assets are part of the Theme's declared includes. Use the existing Theme directory scope, content hashing and capture rules. The manifest declares CSS and assets; the shared Publisher runtime owns JavaScript behavior.
- In `app/renderer/presentation.py::PresentationRenderer` pass the resolved Title Slide style into the existing title region. Expose the style on the rendered slide. Keep title, content and metadata output single-instance in both variants. Use scoped Suite Default CSS to give Plain its current appearance and Banner its own visual arrangement. Extend the shared shell at `template-modules/templates/suite-default/presentation.html` to render one decoration region outside the slides container when enabled. The Theme styles the region and its pseudo-elements. Mark it non-interactive and decorative. The shared `template/layout.js` owns visibility as Reveal changes slides, including title, bare and hidden-decoration cases. Keep the region's visibility independent of footer-only controls.
- Document which existing layout and Table hooks are stable. Prefer existing rendered class names and design values; add a narrow data attribute only where the chosen variant has no stable selector. Add a local Theme CSS example for the existing two-column layout and a supported Table view. Keep the canonical planner, Table semantics and Typst adapters unchanged.
- Preserve existing authored background precedence and title-hidden behavior. Keep the original legacy Reveal shell while the optional local Theme demonstration is qualified. Capture the demo's local image through its own declared resource closure and record the origin if a local copy is needed. The public inventory covers only revised shared shell, layout script and stylesheet bytes.

## Delivery slices and risks

1. Qualify Plain and Banner end to end, starting with the additive Authoring and Publishing boundary. Verify clear/reset and local precedence in an isolated native graph.
2. Implement Theme-scoped edge decoration and exercise visibility as the active slide changes. Check title content, hit targets and footer independence.
3. Demonstrate the complete local Theme and documented layout and Table hooks. Qualify relevant output and refreshed public bytes, and capture compatibility findings for the old Reveal shell.

Risks include CSS overlay interception, lost or duplicated title content, accidental native initialization, and a style override leaking into Typst or non-title slides. The verification matrix covers those behaviors. The previous committed generation remains the rollback when compatibility validation fails.

## Publication and reconciliation mapping

| Inspected basis | Action and maintained target | Required check |
| --- | --- | --- |
| Existing Authoring contract and additive Theme revision | Stage updated producer projections and the matching additive Publisher revision under the change. Reconcile `apps/logseq-plugin/docs/schema-manifest.json`, `apps/logseq-plugin/docs/authoring-contract.json`, dependent projections, `apps/publisher/app/contracts/manifest.json` and the contract index at integration. | Check exact field identity, apply scope and active paired revision. Verify the original contract freeze remains reproducible. |
| Foundation composition map and shared frame | Stage an update to `openspec/specs/suite-foundation/architecture/implementation-map.md`. | Check actual Authoring and Publishing entrypoints, bindings and import direction. |
| Existing Theme resources and guide | Explain the optional edge stylesheet and title-style support in `apps/publisher/MODULAR_TEMPLATES.md` and add user procedures in `user-doc/themes.md`. | Follow both procedures in the real UI and inspect docs source and rendered links. |

## Verification strategy

| Behavior or risk | Evidence | Scope |
| --- | --- | --- |
| Authoring selection, scope and inheritance | Use the existing native Logseq harness to select, save, clear and read back Plain and Banner on a typed Title Slide, and confirm Standard Slide and ordinary contextual content remain unaffected. Export through the paired installed build. | Isolated test graph. No live graph or scheduled test. |
| Rendered arrangement and decoration | Use real Reveal in a one-time browser comparison. Select Theme defaults, local override and profile override. Navigate ordinary, title, bare and hidden-decoration slides. Inspect the DOM, hit targets, layout and Table semantics. | Include a long title and a declared local cover with an authored background override. Preserve interactive content and title visibility. |
| Legacy and incompatible inputs | Exercise a saved legacy Theme, a Template without hook support, an unavailable CSS resource, and a Typst export with the new field present. | Check diagnostics, prior committed generation and unchanged Typst output behavior. |
| Catalog and architecture | Re-run existing contract, production dependency graph and negative controls, package inventory, qualified template-render checks, and strict OpenSpec validation. Build the configured documentation books and check rendered links. | Record actual checks and limitations. Use existing checks and a one-time acceptance comparison for this delivery. |

## arc42 views

Use the existing deployment view and prepare the owned implementation-map update. The local frame binding does not require new diagrams or architecture navigation.

## User documentation plan

Update the existing Theme guide as one coherent unit. Give publication authors the title-style procedure, precedence and the existing Hide decoration control. Give maintainers a local edge stylesheet example and links to the layout and Table controls. Use the existing manifest reference for resource declarations and scopes. Validate shown labels, examples and links against the delivered workflow.
