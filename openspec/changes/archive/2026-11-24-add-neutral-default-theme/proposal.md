# Proposal: add-neutral-default-theme

## Why and outcome

During Publishing's existing Plan output process, publications need a neutral starting design. The requested reference is `/home/st6ka8/Code/worktrees-Logseq-Publisher/unified-design-concept-bc9a8338/template-modules/templates/standard-vscode/`. Its suite counterpart already supplies native presentation and document entrypoints, layout, tables and semantic views. Its presentation styling embeds a university photograph, red brand chrome and literal `I` markers before headings and list items.

Provide a separately identifiable `suite-default` template that preserves the useful layout and rendering capabilities while starting with a plain background, restrained colors and conventional bullets. Make subsequent palette and marker changes local and predictable. The user confirmed on 2026-11-20 that this may initially become the fallback where no selection exists.

## Scope and acceptance

- A publication without a template selection resolves to `suite-default`; an explicit selection, including a preset's template, retains existing precedence.
- Presentation title and content slides have no bundled decorative photograph, no literal `I` heading/list markers and no institution-specific branding. Use a light neutral surface, dark text and a subdued accent.
- Existing Design profile theme fields affect the new template. A small documented template configuration controls marker appearance and optional decoration without editing renderers or multiple component stylesheets.
- Preserve explicit bullet visibility, authored slide backgrounds, semantic tones, layout, title metadata, chapter behavior and content exactly once.
- Include a coordinated neutral document shell, so the combined HTML/PDF fallback remains supported. The default document has no inherited dotted notes background or reserved notes column.
- Qualify development and packaged catalogs, real HTML rendering and Typst compilation. Verify appearance before acceptance.

Existing `standard-vscode`, `standard`, `native`, aliases and named presets keep their identities and designs. Saved explicit Publisher defaults are not migrated. No new Logseq fields, Theme editor UI, arbitrary CSS injection, theme marketplace, unrelated template cleanup or deployment is included.

## Owning contexts and architecture

Publishing owns template composition, resource capture, target rendering and installed resources. Reuse `TemplateCompositionResolver`, `NativeProcessor`, captured bundles and the existing renderer interfaces described by `openspec/specs/suite-foundation/architecture/implementation-map.md`. Authoring continues to own existing native Design profile fields and projections; no contract change is proposed.

The handbook needs only a focused description of template/default composition. User documentation serves publication authors choosing a design and template maintainers changing appearance. Planning remains in this change; protected baseline content and other active work remain untouched.

## Capabilities

### New Capabilities

- `neutral-default-theme`: Neutral fallback selection, presentation/document appearance, customization and captured resource guarantees within Publishing's existing processes.

### Modified Capabilities

None. The new capability specializes Plan output and Publish generation without restating foundation requirements.

## Decisions and risks

The design proposes `suite-default` as the new exact artifact ID because `standard` already identifies a document-only artifact. It preserves `standard-vscode` explicitly. Styling must bridge existing `--pub-*` theme values into inherited components; merely adding another CSS file would leave hardcoded colors in headings, tables and chrome. Marker settings remain template-local; existing bullet fields are visibility booleans, not glyph selectors.

The worktree is a design reference, not a runtime dependency. Compare it with suite sources before implementation and record intentional differences. Other active changes modify Authoring controls and documentation; this change must preserve their dirty work and recheck shared documentation before editing. Current validation is planning evidence only; visual and compiler qualification remains implementation work.
