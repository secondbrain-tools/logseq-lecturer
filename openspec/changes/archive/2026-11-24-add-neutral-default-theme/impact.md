# Impact: add-neutral-default-theme

## Reviewed baseline

Read the suite README, configured architecture/documentation policies, foundation specification/model, ADR-suite-001, contract ownership index, implementation map, handbook building-block/runtime/glossary pages and user guide/navigation. Inspected the requested reference and suite `standard-vscode` manifests, presentation/document shells, styles, composition resolver, native processor, theme conversion, native field projection and template tests. Existing theme fields include accent, background, text, font and semantic tones; bullet fields are target-specific booleans. `theme.extensions` already carries data. No new native key is needed.

The source tree already contains unrelated dirty Authoring code, handbook/user documentation and two active Authoring changes. Preserve all of it. The foundation baseline plus this change's new capability is the governing overlay for this work; the Authoring changes are coordination constraints, not an implicit dependency or publication authorization.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| neutral-default-theme | Publishing owns new behavior. | New contract delta in this change. | Define fallback selection, neutral rendering and appearance customization. |
| suite-foundation | Plan output and Publish generation are existing callers/processes. | Unchanged requirements; implementation specialization only. | Existing snapshot, target and atomic commit guarantees remain. |
| suite-distribution | Installed catalog is a transitive resource consumer. | Implementation and qualification only. | Ship the additional artifact through existing packaging, without new installation behavior. |
| suite-release-ci | Release checks consume packaged resources. | Unchanged. | No release workflow or publication authority changes. |
| Authoring native projection, indexed by contracts/README.md | Data contract consumed by Publishing. | Unchanged. | Reuse Design profile theme values, theme extensions and explicit bullet visibility. |

## Boundary assessment

For Plan output, the CLI/Tk adapters drive `NativeProcessor`, which binds `TemplateCompositionResolver` and target planning. Change the fallback wiring in `app/config.py`, `app/native_processor.py` and `app/template_architecture/models.py`; retain selection precedence and exact-ID validation in `resolver.py`. Reuse catalog discovery and manifest authoring defaults. No new port, core dependency or cross-context call is required.

For Publish generation, existing presentation/document renderers consume captured entrypoints and resource bundles, then the filesystem adapter commits a complete generation. Add a template adapter and its declared resources. Reuse `theme_values` validation and renderer theme data; template-specific extension interpretation, if needed, belongs to the template, not Authoring or canonical planning. Reuse Typst compiler, browser runtime and immutable materializer interfaces. Verify real rendered output and installed bundle closure, rather than only mocks.

## Model, architecture, and documentation effects

Publication, Snapshot, Generation, Plan output and Publish generation retain their foundation meanings. No native field, translation, existing alias or historical definition is renamed. `suite-default` is a technical artifact ID; `standard` is already occupied. Preserve explicit `standard-vscode`, `standard-vscode-app` compatibility behavior, other template IDs and preset declarations.

Affected implementation is in template-modules, packaged builtin resources, fallback composition and corresponding native/browser tests. Existing profile theme configuration remains authoritative in producer/runtime contracts. New template-local appearance options are owned by the new capability and documented by its template README. The exact mapping, including protected implementation-map preparation, belongs to design.md.

## arc42 impact

Add a short descriptive template/default composition paragraph to `openspec/system-architecture/building-blocks.md`. Reuse `runtime.md`: acquisition, planning and atomic generation flow are unchanged. Reuse glossary/model and ADR indexes because there is no new domain meaning or architectural decision. Prepare only the concrete resource/fallback binding addition to the protected implementation map as a change-local companion.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Publication author: export without choosing a template and retain an explicit design. | user-doc/README.md, First export, has no fallback explanation. | Update that section and link a focused theme guide; retain installation, contextual formatting and recovery procedures. |
| Publication author: change palette through a Design profile. | No dedicated theme procedure in the two-entry user book. | Create user-doc/themes.md and add it to SUMMARY.md; show actual supported fields and precedence. |
| Template maintainer: change markers and optional background. | Reference template has no concise customization guide. | Add a README to the new template and link it from the theme guide; separate developer file customization from graph-based profile editing. |
| Operator: upgrade an existing saved configuration/custom catalog. | Configuration recovery section already explains session recovery. | Reuse that procedure; explain in the theme guide that saved explicit defaults and restricted custom catalogs require deliberate selection/catalog updates. |

The current user guide is a short coherent entry page. A linked theme procedure keeps maintainer details out of First export. Do not split unrelated procedures or rewrite overlapping active-change documentation. Verify new page navigation and packaged customization examples against actual output during Apply.
