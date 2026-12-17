# Design: add-neutral-default-theme

## Approach and decisions

Add `apps/publisher/template-modules/templates/suite-default/`, derived from the suite's native `standard-vscode` adapter after comparing the requested reference. This is a bounded refinement of an established presentation system: retain its 1600×900 canvas, typography hierarchy, spacing, content views, layout and runtime behavior. Remove institution-specific decoration. Do not run a separate visual identity exercise or change the reference worktree.

The proposed starting palette is white `#ffffff`, text `#20252b`, muted text `#626b73`, accent `#365f78`, subtle surface `#f3f5f6` and border `#d4dbe0`. Keep accessible semantic tone distinctions. Use no heading prefix, round first-level and open-circle nested bullets, and no background image or brand rails. Preserve readable alignment and metadata/footer behavior. These values are implementation defaults, subordinate to resolved profile fields; the capability owns observable behavior.

Create one presentation customization file, `template/theme.css`, with clearly grouped semantic color roles, derived surfaces/borders, list-style tokens, heading marker content/gap and optional title background. Reuse existing `--pub-accent`, `--pub-background`, `--pub-text`, `--pub-font`, `--pub-spacing`, `--pub-radius` and semantic-tone variables. Keep actual shared palette defaults in manifest authoring-defaults, not duplicated in component stylesheets. Defaults must not override the renderer's resolved root variables: consume the resolved `--pub-*` values through template role variables rather than redefining them on child elements. Replace inherited hardcoded color uses in the new template's styles, including headings, table variants and semantic blocks. Do not merely hide the photograph with a final override while still requiring its asset.

Use native list semantics and list-style-type tokens where the emitter produces lists. Match the real emitted bullet/flow structure where it differs; scope rules to bullet-enabled unordered content and suppress inherited pseudo-markers. Do not add markers to ordered lists, TOCs, table layout wrappers or explicitly bullet-disabled content. Keep optional heading decoration separate from list markers. An optional local background URL must be declared in manifest include-paths and yield to authored background layers. Defaults can be changed in one file per output format; no synchronized glyph field is promised in the Logseq UI.

Use manifest `authoring-defaults` for supported shared palette fields so presentation and PDF share fallback colors through the existing resolver. Keep a small `theme.typ` for document-only geometry/list settings, imported by the document shell and included in capture. Start with normal A4 margins, no notes column and no dotted page background. Profile colors remain emitted through the existing document renderer; local shell defaults must not overwrite later resolved values. Do not introduce theme.extensions interpretation for this first version: template-local marker files meet the request without adding another public configuration grammar. Existing extension data remains unchanged.

Copy only required layout/styles/scripts/fonts/icons into the new artifact, preserving licenses and using an explicit include-path list. The artifact is independently captured; no mutable cross-template includes or worktree path is allowed. This deliberately avoids a general inheritance framework and changes to existing designs. Revisit shared source generation only if later variants justify it; any future generator must produce complete declared artifacts.

## Hexagonal realization

### Plan output / Publishing

- Driving adapters and entry point: existing CLI/Tk callers of `app.native_processor.NativeProcessor`; reuse the owned foundation implementation map.
- Application implementation: `NativeProcessor.composition_resolver`, `TemplateCompositionResolver.resolve_native`/`resolve`, and existing target planners. Change fresh defaults in `app/config.py`, `app/template_architecture/models.py:TemplateDefaults` and the defensive fallback in `app/native_processor.py`. Prefer one existing dependency-safe constant if practical; no renderer import into planning.
- Outbound ports: reuse `TemplateCatalog` and existing immutable resource capture APIs; the artifact manifest declares adapter inputs. No new cross-context port is needed because native fields and resolution semantics are unchanged.
- Composition: existing request → publication → profile → preset/configured fallback precedence stays in resolver.py. The new artifact supports both target entrypoints. Keep explicit saved defaults and preset IDs intact. A custom catalog without the selected artifact reports the existing error rather than searching an undeclared second catalog.
- Source dependencies: the new resource adapter is selected at composition, never imported by Authoring or canonical planning. No new type-only/re-export/generated source dependency is required. Generated builtin resources are data and are checked as captured output.
- Runtime/failure: resolution precedes capture and rendering. Unknown explicit IDs fail before commit. No graph mutation or configuration migration is introduced.
- Checks: native composition/default tests and an installed-catalog smoke test in the verification matrix below.

### Publish generation / Publishing

- Application boundary: `NativeProcessor` binds `app.renderer.presentation.PresentationRenderer` and `app.renderer.typst_renderer.DocumentRenderer` using captured `presentation.html`/`presentation.typ` entrypoints.
- Driven adapters: new `suite-default` resources and existing `TemplateMaterializer`, `snapshot_bundle`, browser runtime, Typst compiler and generation publisher. Use the existing presentation shell API and document content boundary; do not let CSS customization alter planning rules.
- Theme input: `app.authoring.resolver` and `app.authoring.styling.theme_values` remain the consumer-owned field translation/validation. The artifact maps their values to visual roles without new native fields or arbitrary executable data.
- Capability qualification: run `scripts/migration/proof_templates.py --template suite-default` into this change's evidence directory. Seal only its checked cases as an additive `app/qualifications/neutral-theme-<digest>.json` receipt and append its digest to the existing manifest. Preserve historical receipts. The normal pipeline must consume these receipts; direct renderer success alone does not qualify a new artifact ID.
- Composition/resources: vendor with `apps/publisher/scripts/migration/vendor_artifacts.py`; generated `app/builtin_artifacts/templates/suite-default/**` and `publisher-builtin-manifest.json` must match source declarations. Inspect generated diff before retaining it because the vendor script regenerates the entire owned directory.
- Source direction: no new imports from core to renderer/template adapters. Existing generated resource loading remains at its current boundary; do not enlarge architecture exceptions.
- Failure/transaction: captured resources remain immutable. Existing stage/compile/commit ownership in Publish generation remains unchanged; a failed HTML/PDF job leaves the current pointer intact.
- Checks: real browser computed styles and screenshots, actual Typst compilation and package-only rendering; existing lifecycle tests cover unchanged atomicity.

## Delivery slices and risks

1. Add the standalone artifact and neutral presentation/document shells, preserving existing template bytes. Verify direct exact-ID selection before changing fallback wiring.
2. Bridge supported profile values and local marker settings. Test specificity, nested lists, title backgrounds, semantic tones and table variants together. Inherited selectors and root-variable precedence are the principal visual risks.
3. Wire fresh defaults, vendor declared resources and qualify installed rendering. Saved explicit `standard-vscode` settings remain selected; document how to opt in rather than rewriting them.
4. Deliver mapped descriptive documentation and prepare protected integration inputs/evidence. Keep the active Authoring changes' documentation intact.

Rollback consists of selecting `standard-vscode` or restoring the previous configured fallback for subsequent generations. Existing immutable generations are never restyled. This is local implementation and publication preparation, not release deployment or baseline integration.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| New capability delta | Integrate only with separate authorization. | openspec/specs/neutral-default-theme/spec.md | Strict validation and semantic review against delivered behavior. |
| Existing foundation implementation map and realization above | Prepare companions/implementation-map.md during Apply; add concrete fallback and resource binding, preserving existing content. | openspec/specs/suite-foundation/architecture/implementation-map.md, Boundaries and composition / Required checks | Separate explicit companion publication; dependency/negative-control and adapter evidence. |
| Existing handbook building-block page | Add a short descriptive template composition paragraph during Apply. | openspec/system-architecture/building-blocks.md | Rebase onto current dirty content; source/link/render review. |
| Existing runtime/model/glossary/ADR indexes | Reuse; no definition, process or decision-status change. | Existing corresponding pages and protected owners | Confirm no competing definition or unpublished link is introduced. |
| Existing config.py/default models/native_processor and new manifest | Update implementation defaults during Apply; document effective selection without rewriting saved defaults. | Implementation paths above; template README and user themes guide | Fresh/saved/default precedence tests and exact configuration-key search. |
| Typst package manifest and reference byte hash | Restore the exact manifested jogs license bytes and preserve them with .gitattributes; no package contract changes. | apps/publisher/app/typst-packages/preview/jogs/0.2.4/license.html; .gitattributes | Offline compiler/package integrity and installed wheel smoke. |
| Existing qualification interfaces and proof tool | Add a --template selection to the existing proof, append the new sealed receipt, and restore the missing import used by optional hash verification. | apps/publisher/scripts/migration/proof_templates.py; apps/publisher/app/qualifications/manifest.json; apps/publisher/app/qualifications/neutral-theme-00286aba22d127a5.json; apps/publisher/app/template_architecture/capabilities.py | Real template proof, normal NativeProcessor regression and strict receipt checks. |
| Existing native producer/runtime projections | Reuse unchanged theme/bullet keys. | contracts/README.md and referenced contracts | npm run contracts:check; no new field or freeze rewrite. |

Model and ADR publication assessments are owned by their respective artifacts. No catalog entry currently needs a new domain definition; if integration introduces an index, link the new capability without duplicating its rules. Required companion publication and dependent-map reconciliation block closure until explicitly completed.

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Fresh fallback and explicit selection | Extend native composition tests with no-selection, saved default, profile, preset, explicit request, unknown artifact and custom catalog cases. | Use actual resolver/catalog; no GUI automation is needed to prove the unchanged precedence algorithm. |
| Template contract/content | Extend tests/native/test_presentation_templates.py and document renderer coverage with suite-default, declared capture closure, metadata, exactly-once content, layout and snapshot mutation cases. | Inspect source and packaged catalogs; string assertions alone do not prove visual appearance. |
| Palette and markers | Extend tests/e2e/production-specs/presentation-templates.spec.mjs with a representative generated fixture and computed-style checks for headings, links, tables, tones, nested/hidden/ordered markers and backgrounds. | Use real browser runtime; no network asset dependency. Include default palette and a contrasting profile override. |
| Layout/visual acceptance | Render title, dense list, columns, semantic blocks and tables at 1440×1000, 940×712 and 900×1200; inspect settled screenshots for overlap, clipping, markers and contrast. | Scale presentation canvas as existing runtime does; no new mobile content-reflow contract. Record visual review, not just successful screenshots. |
| Document adapter | Compile an actual neutral PDF plus palette/marker variant with the supported Typst compiler; inspect rendered pages and extracted text. | Verify plain background, ordinary margins, content, headings and bullets. Read the PDF skill before that implementation verification. |
| Installed resource closure | Vendor with the existing script, run scripts/builtin_inventory.py, build/install the wheel in isolation and resolve/render suite-default without checkout discovery. | Required local smoke; full per-platform release qualification remains separate and cannot be inferred. |
| Architecture | npm run test:architecture, including existing deliberately forbidden Python/JS dependency controls. | Existing real module graph and negative controls are reused; no new exception or empty scan is acceptable. |
| Regression/project gates | npm run check, npm run migration:check, npm test, npm run contracts:check and npx --no-install openspec validate --all --strict. | Record actual pass/failure and attribution to existing dirty work; do not weaken gates to hide failures. |
| Documentation | sh scripts/book.sh build; selected docs-check.py --source-only and full check. Review intended rendered targets in configured output. | Structural/rendering evidence does not establish procedure or product acceptance. |

No new domain algorithm needs artificial isolated tests. Existing resolution is the application behavior at risk; real resource/rendering adapters supply the substantive new verification. Actual results and pending work belong to one verification.md during Apply.

## arc42 views

Use the mapping above. The existing runtime flow is sufficient; no new diagram, model, ADR index entry or parallel implementation map is warranted. The protected map stays change-local until explicitly published during integration.

## User documentation plan

Reuse `book-builder.toml`, `book.arc42.toml` and `book.user-doc.toml`: editable roots are `openspec/system-architecture` and `user-doc`; outputs are `build/books/arc42` and `build/books/user-doc` with configured Markdown export. Keep English prose consistent with the books.

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Author: first export with optional explicit design; existing installation prerequisites. | Entire user-doc/README.md and SUMMARY.md. | Update First export; link new user-doc/themes.md from README and SUMMARY. | Verify fallback behavior, preserve formatting/recovery sections and old anchors; review navigation and scope. |
| Author: apply a palette through an existing Design profile. | Native projection, resolver/theme conversion and emitted target data. | Explain actual supported fields and effective defaults in user-doc/themes.md. | Exercise example in isolated fixture for HTML/PDF; distinguish profile fields from developer file edits; verify labels before documenting UI actions. |
| Maintainer: customize markers/background in a custom catalog. | Declared artifact capture and config root behavior. | Add template README with theme.css/theme.typ options and include-path instructions; link from the guide with publication-safe links or include the necessary procedure in the book. | Exercise square marker and local background variants in a temporary copied catalog. Explain source versus generated builtin resources; keep capture warning at the action. |
| Upgrader/operator: retain saved defaults or adopt the neutral artifact. | Existing Configuration recovery and config.py. | Add concise opt-in/custom catalog guidance to themes.md; reuse recovery section by link. | Verify saved explicit config is retained; avoid promises that every custom catalog contains suite-default. |

Deterministic gates cover links, included navigation, missing targets and unfilled starters through existing tooling. Review signals cover duplication of field contracts, growth of the entry page and mixed author/maintainer prerequisites; resolve them with focused sections and recorded reasons, not a new size quota. Safe procedures use temporary catalogs/fixtures and generated outputs, without editing the user's live graph or shared store. Apply reviews whole affected units and records actual execution separately from inspection.
