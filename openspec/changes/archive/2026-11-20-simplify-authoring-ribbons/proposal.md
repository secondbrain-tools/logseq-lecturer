# Proposal: simplify-authoring-ribbons

## Why and outcome

The Authoring process Edit publication currently exposes a tabbed editor whose content still behaves like a loosely grouped property form. The supplied Slide and Publication screenshots show stacked groups, fields wrapping inside groups despite unused space elsewhere, and shortcut buttons competing with the settings. In the Slide screenshot, the group “Slide · Presentation” combines background, content inclusion, visible slide elements and sizing without a clear task structure.

Authors should be able to identify the selected element, set its type and output visibility, and find each setting in a predictable task-oriented ribbon. Related controls should sit side by side when their combined content fits the available editor width. The outcome is clearer organization and less vertical intrusion into the Logseq outline, rather than merely smaller controls or hidden overflow.

This proposal records the conversation's agreed direction and the questions raised during discovery. The complete planning package now resolves those questions in design.md; tasks.md and verification.md own the current Apply status and evidence. The proposal itself does not authorize baseline reconciliation, protected contract publication, graph migration or deployment.

## Scope and acceptance

### Agreed direction

- Remove the additional ribbon shortcut row. “Use columns” currently opens the existing layout field rather than setting Columns, and “Add figure caption” opens a caption field rather than inserting a figure. These duplicate entries do not earn a separate row. Keep the underlying settings at their primary task-oriented locations. This decision does not remove necessary save, discard or other distinct actions.
- Place Slide type or Block type beside the element heading in the header, together with output visibility. Show only the type control that actually applies. Remove the corresponding duplicate field from the tab content. Preserve the distinction between these field choices and structural tags; moving a control does not authorize automatic tag conversion.
- Do not offer Publication visibility in the ribbon. Publication Outputs determine which outputs are enabled. Existing stored Publication visibility requires an explicit compatibility decision before implementation; hiding its control must not silently delete or reinterpret data.
- Offer the visibility labels “Always”, “Presentation only”, “Document only” and “Hidden” for applicable elements. “Always” is the default. Do not offer “Inherit” or inherit an ancestor's visibility value as the element's own setting. These labels concern export visibility, not hiding authored content in Logseq. Ancestor exclusion and disabled publication outputs remain separate questions, not an assertion that Always can override either.
- Organize tabs and groups by author tasks and closely related settings. Do not retain an undifferentiated “Slide · Presentation” collection solely because fields have the same schema group and output target. Offer prominent controls because they fit the current context, not merely because a property is technically available.
- Lay out field units horizontally whenever space permits. A label above its control is acceptable; unnecessary stacking of separate controls or groups is the problem. Use widths suited to actual controls and concise group labels, align controls consistently, and avoid large empty group areas caused by premature internal wrapping.

### Accepted improvement directions for other ribbons

The user endorsed the following improvement directions after the source-level review. They extend the same organization principles beyond Slide and Design. Exact field placement and detail interactions remain design work; the directions do not establish a second completed field map.

| Context | Observed organization | Accepted improvement direction |
| --- | --- | --- |
| Table | The type tab combines structure, output transformation, density, width, spacing, row/column combination and image handling. | Separate Structure, Dimensions and Images. Assess which settings belong under Layout; retain table View and Tone under Design. Keep output transformation distinct from element visibility: another output may retain an outline instead of a table. |
| Spacing | Margin and padding each expose a shorthand plus four side fields, for ten fields together. | Form Outer spacing and Inner spacing groups, each led by its shorthand with a deliberate entry to side-specific editing. Keep authored side overrides discoverable. Opening or collapsing details must preserve shorthand/side precedence and stored values. |
| Image and Video | Size, fit, alignment, border, shadow, output-specific dimensions and playback share the content tab. | Distinguish Size and fit, Appearance and applicable Playback controls. Treat each output's width/height overrides as a coherent pair. Preserve the distinction between content media and background-role blocks. |
| Diagram | The content tab combines general media controls with layer reveal, viewport, zoom limits, duration and easing. | Separate visual presentation from Layers and viewport. Offer viewport details in the appropriate task context rather than one undifferentiated group. Retain the existing activation conditions. |
| Chapter and Contents | Chapter headings/numbering and generated overview controls can accumulate in the type tab. Explicit Contents blocks have their own scope, output, depth, highlight and image controls. | Separate chapter appearance from Contents configuration. Group contents controls by Scope, Output and Image as applicable. Distinguish automatic document contents, automatic chapter overviews and explicitly placed Contents blocks. |
| Composition | Nine controls combine template selection, asset policy and app/plugin/runtime lists. | Distinguish Template and assets, Apps, Plugins and Runtimes. Use a deliberate detail editor for long lists, preserving explicit empty lists and add/remove semantics. |
| Theme | Font, base colors, tone colors, spacing, radius and additional JSON tokens share one tab. | Group Typography, Colors and Dimensions. Treat additional tokens as a distinct detail-editing task rather than forcing long JSON into a single ribbon row. |
| Source | The Publication tab means bibliographic publication information; Identifiers also includes the accessed date. | Clarify the bibliographic publication label and distinguish Identifiers from Web address and access information. Preserve the distinction from the suite's Publication entity. |

Review the first type tab in every context after moving the applicable type selector into the header. The current fallback routing sends otherwise unmapped groups there. Keep that tab only when it has a coherent editing task; a sparse or empty catch-all tab does not justify its own place. A proposed Presentation tab must not absorb every presentation-targeted field: typography, media sizing and content reveal still need task-oriented primary homes.

### Existing contextual formatting as the starting point

The integrated `slide-context-formatting` capability already provides content-derived editing for eligible untagged Slide descendants. It offers supported own-content options for code, images, videos, diagrams and Markdown tables; ordinary text and unsupported content have no generic formatting entry. Explicitly tagged content uses its existing single editor. Mixed content combines applicable fields at whole-Logseq-block scope. These established scope rules remain unchanged.

Source inspection shows targeted ribbon adaptations rather than a general redesign. `formattingEntry` chooses the initial content tab and labels the entry. `codeDetail` keeps line numbers/highlights direct while disclosing size/presentation and document options separately. `ribbonModel` labels the contextual first tab Formatting, but still includes that tab even when it has no fields. The shared tab ordering, primary routing and editor-group/output-target grouping remain in use. Inspect empty or redundant contextual tabs as part of this change; preserve the useful code detail separation while aligning it with the final group design.

Apply the accepted Image, Video and Diagram improvement directions to both tagged editors and contextual formatting where their existing eligible field sets overlap. Do not restore generic Block controls such as layout, spacing, visibility or type selection to the restricted contextual menu. Its header represents content formatting, not a newly assigned Block type. Keep the existing single tagged Table editor, the narrower Markdown-table caption/reference scope and whole-block general Figure semantics. A Figures tab appearing for table captions does not imply a Table transformation editor for ordinary Markdown tables.

### Acceptance examples for the completed concept

1. Editing a Title Slide shows its applicable type selection beside the heading and the visibility menu. The tab content contains no second Slide type selection and no “Use columns” or “Add figure caption” shortcut row.
2. Choosing Columns happens through the layout setting in its assigned tab. Discovering or opening that setting alone changes no graph value.
3. A Publication exposes its Outputs controls and no visibility selector. An applicable element with no local visibility uses the agreed Always default, rather than an inherited visibility field value. The finalized specification must distinguish this default from exclusion caused by an ancestor or a disabled output.
4. At an editor width sufficient for all six controls, the Design controls for shared View/Tone, Presentation View/Tone and Document View/Tone appear as three coherent adjacent groups in one control row. A group does not stack its two controls while sufficient usable width remains in the ribbon. This is a layout example; the final ownership of output-specific controls remains open below.
5. Background settings, visible slide elements, content inclusion and sizing have explicit task-oriented homes. Authors do not need to search an unstructured Slide/Presentation field collection for them.
6. A contextual code editor opens on Code, keeps line numbers/highlights readily available and retains an explicit route to its existing size/document details. Its navigation has no empty Formatting tab. It does not gain generic Block fields through the ribbon revision.
7. An eligible untagged image and an explicitly tagged image expose the same primary locations for their overlapping media settings. The tagged editor can retain additional legitimate fields; the contextual editor does not gain them merely to make the two editors look identical. A tagged Table retains one editor, and an untagged Markdown table retains only its existing eligible caption/reference editing scope.

The scope includes the outline ribbon and its shared organization with More settings/the inspector where applicable. Keyboard access, focus, contextual field relevance, unsaved drafts, explicit writes and preserved unknown or inactive values remain part of the editing workflow. The exact narrow-width fallback and supported verification widths are not yet decided. A fixed-height ribbon, overflow menu, forced truncation or horizontal scrolling is not an accepted substitute for completing the conceptual partitioning.

Non-goals are a visual rebrand, adding new formatting capabilities, per-media-item editing, changing ordinary content eligibility, or removing fields because they do not fit. Except for the explicitly proposed visibility changes, rearranging the editor is not permission to change export behavior or native identities.

## Agreed documentation follow-up

The user requested an explanation of where property defaults originate and how authors create and assign a DesignProfile. Include this in the change's user documentation deliverables. Explain export precedence separately from graph-scoped Start values and native initialization, with concrete examples and the actual supported profile selection path. This documents existing behavior. The user subsequently approved the Default-label alternatives and consolidation of equivalent Default/Inherit entries, as mapped in design.md; an effective-value preview is not introduced. The additional delivery and procedure checks remain open in tasks.md.

## Agreed Default-label refinement

Replace ambiguous Default labels with a concrete normal fallback or an accurate contextual description, following the approved alternatives in design.md. Slide Type should normally display Standard, while existing Title and configured defaults retain their meaning. Consolidate Default and Inherit only after establishing equivalent behavior for that property. Keep explicit values, missing values, stored legacy inherit values and reset distinguishable without rewriting native data on opening. This UI refinement is newly planned, not part of the already verified build.

## Owning contexts and architecture

Authoring owns the ribbon organization, applicable type controls, native editing and explicit choice presentation within Edit publication. Publishing owns effective output planning and visibility evaluation within Plan output. The proposed visibility default and absence of field inheritance must be assessed across both contexts; UI labels alone do not establish matching export behavior.

Reuse the context/process owners in `openspec/specs/suite-foundation/domain-model.md`, the implementation map in `openspec/specs/suite-foundation/architecture/implementation-map.md`, and contract ownership in `contracts/README.md`. Existing boundary ADR-suite-001 remains the architecture basis. Current implementation evidence is in `apps/logseq-plugin/config/ribbon.js`, `src/ribbon-model.js`, `src/ribbon-view.js`, `src/field-ui.js`, `src/outline-controls.js` and `src/main.js` under the plugin root. Both group and outer control containers currently allow wrapping; ribbon grouping combines schema editor group and export target. These are observed mechanisms, not the proposed information architecture.

The `add-slide-context-formatting` change is now integrated as `openspec/specs/slide-context-formatting/spec.md` and archived under `openspec/changes/archive/2026-11-20-add-slide-context-formatting/`. Use that current baseline and `src/formatting-context.js` / `src/formatting-presentation.js` under the plugin root, rather than the superseded active-change assumption. Preserve its eligibility, restricted content scope, single-editor routing and write safeguards. The archive remains historical evidence and is not edited by this change. Preserve concurrent unrelated checkout work.

Potential descriptive documentation targets are the whole ribbon guide `apps/logseq-plugin/docs/RIBBON.md` and the relevant author procedures in `user-doc/README.md`. Assess `openspec/system-architecture/building-blocks.md` and `runtime.md` for any actual boundary/runtime consequences of visibility changes; no handbook rewrite is proposed. Later artifacts must map needed documentation and any protected contract/model companions explicitly. All baseline specs, maintained definitions, ADR records and catalog remain unchanged during this proposal work.

## Capabilities

### New Capabilities

- `authoring-ribbons`: Contextual ribbon organization, header type/visibility controls, primary setting locations and content-aware horizontal grouping. The capability will own the feature-specific visibility requirements across Authoring and Publishing, with contract references rather than duplicate definitions.

### Modified Capabilities

None identified at proposal stage. The foundation's Edit publication preservation and packaged-contract boundary obligations still apply. The proposed visibility changes require an explicit delta and, where needed, change-local model/contract companions in the later artifacts; they must not be treated as a cosmetic exception to existing contracts.

The integrated `slide-context-formatting` capability remains authoritative for contextual eligibility, allowed fields, preservation and export semantics. No changed obligation to that capability is currently proposed; any later change to those obligations requires an explicit delta rather than an incidental consequence of navigation work.

## Decisions and risks

### Concept questions raised on 2026-11-20, resolved in design.md

The following bullets preserve the discovery questions. They are not a competing current design or pending implementation decisions; design.md records their selected resolution.

- A Presentation tab parallel to Document is a candidate, not an agreed final structure. Decide which slide/output controls it owns and how it differs from Layout, Design and Animation. Avoid introducing overlapping homes for the same setting.
- Determine the remaining role of the Slide/Block tab after moving type selection into the header. The suggested homes for content inclusion, bare slide, content height, background and visible elements remain design candidates. In particular, establish Bare slide's actual effect before assigning its home or replacing its label.
- Decide whether Design keeps output-specific View/Tone overrides or delegates them to Presentation/Document. The six-control layout example above demonstrates the desired space use, not a second authoritative field map.
- Determine group decoration, concise group labels and output-scope cues. Full fieldset frames versus lighter separators is still open. Removing repeated output labels must not make a control's effect ambiguous.
- Finalize the conceptual partition first, then define behavior at widths where the remaining controls genuinely cannot fit. The requirement is to avoid unnecessary wrapping when space is sufficient, not to promise that arbitrarily narrow editors can hold all controls.

### Compatibility and evidence needed before implementation

Current schema choices use existing values such as `show`, `presentation`, `document` and `hidden`; Always is a display label, not an agreed new wire identity. Current documentation and field metadata expose unset/default/inherited behavior, and Publication currently declares a visibility field. The new default and non-inheritance direction is a deliberate behavior change, not an established property of the current exporter. Resolve unset values, ancestor exclusion, existing explicit Publication visibility, type/profile defaults and legacy values against the producer and packaged consumer contracts before implementing it. Preserve authored data and do not perform automatic graph migration on reload. Any migration or contract publication requires explicit planning and separate authorization as applicable.

The screenshots and source inspection establish the current clutter, duplicate entry points and layout mechanisms. The extended review also inspected schema field associations and derived representative tab inventories with the current ribbon model; those inventories are not real-host captures or exhaustive effective-state layouts. They do not establish measured usability, exact browser width allocation, a complete supported-width matrix or live export acceptance. Later verification must inspect rendered representative Slide, Block, Publication, Table, media, Contents, Source and profile ribbons, long labels and narrow widths, exercise keyboard editing and draft preservation, and demonstrate the changed visibility behavior through the real packaged consumer path. Include contextual code/media/Markdown-table editors, mixed content and the absence of ordinary-text entries. Existing contextual-formatting qualification does not qualify the new ribbon arrangement. Source/link/render checks alone are insufficient for those conclusions.
