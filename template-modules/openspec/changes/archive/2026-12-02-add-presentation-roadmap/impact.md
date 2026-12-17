# Impact of adding a Presentation roadmap

## Reviewed baseline

Read the Authoring ribbon baseline, suite foundation model, implementation map, glossary, contract ownership index and accepted ADR-suite-001 and ADR-suite-002. Use the active `modularize-presentation-appearance` template-shell design and `migrate-local-template-designs` catalog composition as integration overlays for the working checkout. Neither change introduces a chapter contents mode. Recheck current template names, qualification and contract projection hashes during Apply.

The suite's `app/authoring/contents.py::plan_contents` currently filters automatic chapter entries to Slides in that chapter and applies the current flag to every retained entry. `GeneratedContent.contents` renders one linked list with optional media. The legacy checkout's `app/renderer/slide_converter.py::_build_table_of_contents_items` records previous, current and following chapter positions. The scope accepted in this conversation keeps chapter roadmap membership independent of the slide-list inclusion control. Inspection and existing tests establish the current path. Browser navigation and mixed-version replay still need fresh evidence.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `presentation-contents` | Publishing feature contract | New requirement delta | Plan and render each presentation mode, including optional list headings, effective generated-slide transitions, navigation and compatibility. |
| `authoring-ribbons` | Authoring editor contract | Modified requirement delta | Integrate the optional headings alongside applicable Contents controls and preserve existing editing and reset behavior. |
| `suite-foundation` | Edit publication, Plan output and Publish generation | Reuse requirements and update supporting model and implementation map at integration | Existing process, target and commit boundaries are sufficient. |
| `neutral-default-theme` | Consumes the existing generated-slide surface | Implementation and verification | Render scoped contents inside the shared region, including with a composed Theme. No Theme feature or catalog entry is required. |
| `suite-distribution` and `suite-release-ci` | Package and verify matching producer and Publisher | Reuse requirements | Verify new projections through existing package and release gates. Historic qualification remains historical. |
| `slide-context-formatting` | Coexists with the typed Contents editor | Unchanged | No new contextual formatting or Slide types. |

## Boundary assessment

| Use case and owner | Driving adapter and boundary | Ports and consuming adapters | Disposition |
| --- | --- | --- | --- |
| Edit publication in Authoring | Outline and inspector use native schema, shared ribbon model and guarded field saves. | Existing injected Logseq SDK reads, typed writes, read-back, schema install/preview and graph-state guards. The Authoring contract in `apps/logseq-plugin/docs` publishes properties and choices. | Add optional scoped presentation fields and expose them in both editors. Reuse existing save and Schema Installer boundaries. |
| Plan output in Publishing | CLI and GUI drive `NativeProcessor`. `TargetSnapshotBuilder` acquires metadata and constructs the consumer's resolved, filtered TargetPlanner input. | Existing packaged schema decoding, settings precedence, planned occurrence anchors and generated-content interface. The snapshot adapter reads required assets from the completed target plan. | Add target-local projection and list planning. Reuse the graph gateway, asset capture and planner input. List and suppression computation need no I/O. |
| Publish generation in Publishing | `NativeProcessor` composes the presentation renderer and generation publisher. | Existing generated-content renderer, shared Reveal slide surface, Typst document renderer, and atomic output commit. | Add dual-list HTML rendering and verify real navigation. Reuse Typst's existing value shape and failure semantics. |

## Model, architecture, and documentation effects

- The owned foundation model and arc42 glossary need entries for Presentation roadmap and Chapter contents. Preserve existing process scopes and the distinction between native, planned and rendered content. Map old ribbon wording and legacy field aliases to their compatibility behavior.
- Check direct consumers in `config/editor-schema.js`, `config/authoring-semantics.js`, `src/ribbon-model.js`, `src/contents-settings.js`, the generated producer projections and packaged field/capability metadata. Existing controls include `chapter_contents`, its outputs/depth/highlight/image fields, explicit `contents.scope`, and Slide `include_in_toc` with the `p.toc` legacy alias. Preserve their stored identities. Plan only new field projections and applicable labels/help.
- Review Publishing `resolver.py`, `planner.py`, `contents.py`, `generated.py`, `target_snapshot.py`, HTML/Typst render consumers and the native generated, asset and snapshot tests. Validate the rendered anchor against the actual shell. Existing asset address and output visibility rules apply.
- Reuse the text field editor, draft markers and reset in both plugin surfaces. Extend the additive authoring extension and its matching producer projections for the heading fields. Review the renderer's generated-slide bridge because it currently forces `data-transition="none"` even when ordinary Slides use an animated transition.
- No new CLI option, YAML configuration or HTTP route. Existing compatibility consumers include saved native graphs, current DesignProfiles, old placed Contents scopes, installed Publisher wheel resources and prior signed or hashed evidence. Check the ownership index and public artifact inventory obligations if template bytes change.

## arc42 impact

Keep the system context, runtime flow, deployment view and decision index. The glossary and model view gain links to the published definitions. The owned implementation map gains the field-to-plan-to-render binding. The building-blocks view can continue linking to that map.

## User documentation impact

| Audience and task | Existing unit and gap | Action |
| --- | --- | --- |
| Authors setting up a publication or changing a chapter | `user-doc/README.md` covers first export, ribbon editing and upgrade prerequisites. It gives no procedure for orientation slides or placed lists. | Add one linked presentation-contents guide via the entry page and `user-doc/SUMMARY.md`. Keep installer guidance and glossary meaning in their current homes. |
| Authors using a DesignProfile | `user-doc/defaults.md` explains inheritance and resetting a local value. | Reuse it through a link. The contents guide gives feature-specific examples for Off, Use defaults, independent heading resets and the existing presentation transition setting. |
| Theme maintainers | The Themes guide covers customization and selection. The feature needs no new public Theme hook. | Reuse Themes guidance. Keep scope-local layout rules in Publishing and verify the existing shell contract. |
