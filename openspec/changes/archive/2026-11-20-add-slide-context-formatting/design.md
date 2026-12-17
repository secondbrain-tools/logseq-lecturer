# Design: add-slide-context-formatting

## Approach and decisions

The previous source derived `contextualFieldKeys(schema)` from all generic Block fields. The revised implementation uses a pure, local-content-derived selection. Keep ancestry eligibility separate from field eligibility and from actual tag membership. Native Block schema membership remains storage metadata; it is not a UI category. Apply implements this selection without migrating existing native data.

The capability delta is the behavioral authority. Reuse its existing containment, persistence and preservation guarantees, and the corrected exact-block activation/idle-clutter behavior. Remove the generic Formatting fallback for plain/unsupported content. An explicit Publisher content role always uses its existing tagged editor; the new menu is not a second editor for it.

### Field and routing realization

| Own content / route | Existing keys offered by the new contextual policy | Treatment |
| --- | --- | --- |
| Code, native metadata or code fence | `code_line_numbers`, `code_highlights`, `code_width`, `code_max_height`, `code_break_lines` | Common controls first; `code_highlights` keeps its existing `|` step grammar. Size/document details retain output labels. |
| Image | `media_*`, `presentation_media_width/height`, `document_media_width/height`, `lightbox` | Only existing applicable fields/activation conditions; custom border/shadow remain conditional. |
| Video | Applicable media keys above plus `video_loop`, excluding image-only lightbox | No new playback or caption representation. |
| Diagram | Applicable image/media keys plus `drawio_*` | Preserve existing layer/viewport dependencies and target restrictions. |
| Image, diagram or recognized table | `figure_caption`, `figure_label`, `figure_reference` | Existing whole-node Figure meaning; dependent reference fields follow caption presence. New menu excludes general spanning/layout controls such as `figure_all_columns`. |
| Untagged Markdown table | Existing caption/reference keys | Do not offer table-tag-only fields by pretending the canonical node has a Table tag. |
| Explicit Publisher Table/Block or specialized content role | Its existing editor and inherited native contract fields | Integrate applicable content/caption groups into the existing editor, retaining general tag-owned settings there and mounting no second content menu. |
| Plain text, heading, list item, math-only/unsupported content | None | No contextual entry, even if an ancestor is a Table or generic properties were stored earlier. |

The new menu excludes `block_type`, layout/placement/tracks, view/tone/background, spacing, typography/bullets, visibility, page/column layout, `reveal_*`, `child_reveal`, `sequence_mode`, `advance_*` and general `animation_duration`. Diagram timing such as `drawio_duration` remains content-specific. This table maps existing keys to the capability's field-classification rule; it does not redefine their wire meaning or add schema links.

Mixed content selects a union of applicable sets through one entry. Do not parse apparent image/table syntax inside code, infer a table from its ancestor, or infer one from arbitrary child lists. Captions wrap the whole Logseq block, whereas size/highlight options affect matching content within it. Preserve the existing generic Figure name/numbering; separate Table numbering and Listings are non-goals.

## Hexagonal realization

### Edit publication / Authoring

- Driving adapters: update `apps/logseq-plugin/src/outline-controls.js` and `src/main.js` to route untagged supported content to one content-only surface and explicit Publisher types to their existing editor. Reuse existing theme controls and exact selected/focused-block activation.
- Application boundary: retain `outlineModel` / `saveOutlineField` in `src/outline-fields.js`. Both outline and inspector consume the same permitted contextual set. Search, presets, ribbon tabs, summaries and mutation guards must not reconstruct a broader set independently.
- Pure policy: revise `contextualFieldKeys` in `src/formatting-context.js` to take local content evidence and schema information, independently of `resolveFormattingContext` ancestry resolution. Reuse `withContentContext` / `detectContent` in `src/content-context.js` and `fieldIsRelevant` for existing field conditions. `formatting-presentation.js` returns no new entry for an empty set and respects the existing-editor route for tagged content. No fake Block/Table type is inserted into `types` or graph state.
- Outbound ports/adapters: reuse injected gateway `pull`, `block`, `graphToken`, property/tag reads, typed writes and installer sessions from `src/api.js`. Display reads retain `outlineReadSnapshot` caching; save validation uses fresh reads. No new external capability or port specification is needed.
- Composition: `src/main.js` binds the actual gateway/installer and shares the new policy between inspector and outline saves. Native field inspection remains a fallback for excluded/inactive legacy data, without mounting a generic menu solely because such values exist.
- Source dependencies: the pure policy imports pure model/schema helpers only; application resolution uses supplied read capabilities; DOM adapters depend inward on that application/policy. Preserve existing TypeScript-resolution checks for real imports/re-exports/type/generated edges and their deliberately forbidden-import controls, including the context-to-API negative control. Publisher imports no plugin modules.
- Runtime/consistency: activation → local content plus bounded ancestry → routing/field subset → view-only draft → explicit save → fresh graph/schema/ancestry/content/permitted-field/decoded-value checks → typed write → read-back → content-only summary. A stale broad-menu request is rejected, not merely hidden. Stable native value-node IDs do not bypass decoded-value conflict detection. Host ambiguity never triggers speculative retry/rollback. Existing multi-call SDK race limits remain; no atomic database transaction is claimed.
- Verification: extend existing formatting-context, outline-fields, design-authoring, ribbon-model and native-properties tests; dense/header/slide-context UI smoke; actual Logseq 2.0.2 tests. The matrix below owns the planned checks.

### Plan output / Publishing

Reuse `NativeAdapter`, `SettingsResolver`, `TargetPlanner`, `register_figures`, `HtmlTableRenderer`, the Typst table renderer and figure wrappers. No production Publishing change is presumed. Current table rendering already calls the generic figure wrapper; demonstrate actual HTML/PDF results including caption/reference identity rather than inferring correctness from field availability. Preserve interpretation of excluded old fields, ordinary outside-Slide exclusion and existing code captions. Expand production scope only after a reproduced requirement gap and corresponding impact/design reassessment.

## Delivery slices and risks

1. Narrow the pure contextual field set and enforce it on every new-menu save, retaining containment and native-data recovery.
2. Route entries by own content and explicit role, remove ordinary-text helpers and keep one tagged-table editor with captions.
3. Qualify content steps, table captions/references and preservation through fixtures, actual native persistence and installed HTML/PDF output; reconcile descriptive docs and publication preparation.

No graph migration, new property/choice UUID, native schema association, Listing type or numbering model is planned. Rolling back code does not delete stored values. Highest risks are filtering only the visible ribbon while leaving broad search/save paths, mistaking parent context for content, duplicate table entry points, lost access to excluded old values and mistaking previous evidence for revised acceptance.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| Revised capability delta plus latest foundation | Merge only during separately authorized integration; retain the new capability's Purpose and Requirements structure. | `openspec/specs/slide-context-formatting/spec.md` | Strict validation and scenario/ownership review. |
| Existing owned map and realization above | Refresh existing change-local `companions/implementation-map.md` during Apply for content-policy/routing/shared-save bindings, then publish separately. | `openspec/specs/suite-foundation/architecture/implementation-map.md` | Actual module/symbol links, dependency checks and negative controls. |
| Already delivered descriptive runtime/building-block pages | Apply reconciles broad-editing wording to content-specific selection and tagged-editor reuse; preserve parallel changes and existing map links. | `openspec/system-architecture/runtime.md`, `openspec/system-architecture/building-blocks.md` | Meaning, source links and rendered output checked separately. |
| Existing producer and consumer projections indexed by contracts/README.md | Expect reuse unchanged; any necessary difference requires an exact change-local companion and reassessment before changing protected meaning. Never rewrite frozen import evidence. | `apps/logseq-plugin/docs/authoring-contract.json`, `apps/logseq-plugin/docs/schema-manifest.json`, `apps/publisher/app/contracts/authoring-contract.json`, `contracts/README.md` | Projection/contract checks and real producer/consumer acceptance. |
| Current import-difference declarations | Update only imported files changed by the revised Apply, preserving other work. | `docs/migration/destination-changes.json` | `npm run migration:check` and scoped review. |
| Domain/ADR assessments | Reuse unchanged definitions, glossary and accepted status; no new model/ADR companion. | Destinations in domain-model-changes.md and architectural-decisions.md | Semantic/identity/link review. |
| User procedure mapping below | Deliver during Apply, then reconcile after protected publication. | Exact targets below | Actual safe procedure plus source/link/render checks. |

Apply snapshots protected paths and current dirty work afresh, delivers the mapped descriptive docs and refreshes the change-local implementation-map companion. Current `verification.md` and `integration.json` identify the revised implementation and authorized local integration basis; previous evidence remains historical. The requirement delta, companion and dependent references are now integrated. The unrelated global validation failure remains recorded; archive/release/deployment are not implied.

## Verification strategy

| Behavior / boundary / risk | Concrete test and command | Scope / limitation |
| --- | --- | --- |
| Reused containment | Retain direct/nested, reference-only, Publication boundary, ambiguous/cyclic/missing ancestry, caching/bounds and graph checks. | Previous passing coverage is reusable if unaffected; new runs establish current source compatibility. |
| Field selection | Pure tests cover exact content sets, empty plain/unknown content, native/fenced code, Markdown tables, own versus ancestor types and mixed unions. Assert excluded generic fields cannot enter search, presets or summaries. | Do not change native associations to make tests pass. |
| Guarded saves and recovery | Extend `outline-fields.test.js` for permitted code/caption saves, stale generic-field requests, content replacement, false/reset, unchanged value-node-ID conflicts, graph/schema moves and no retry. Verify excluded old settings stay stored/native-editable. | Exercise the shared outline/inspector application boundary, not only UI filtering. |
| Routing and clutter | Compiled UI smoke verifies no plain-text helper even when active; no inherited labels; exact-block activation; relevant unset groups; one mixed entry; one existing tagged Table editor with caption; preserved open drafts and native controls. Review light/dark/narrow/dense captures. | Fixture success is not actual-host acceptance. |
| Native host | Build the plugin, then run `npm --prefix apps/logseq-plugin/tests/e2e test -- --grep 'contextual code'` with isolated Logseq 2.0.2; extend scenarios or their selected test filters for plaintext/tagged tables/captions. | No personal graph writes; missing host/display is pending, not a pass. |
| Installed export | Extend native harness/installed-export helper using `PUBLISHER_CONTEXT_INSTALLED` and `PUBLISHER_CONTEXT_PYTHON`. Verify code highlights/steps and image/diagram/table caption/reference output, including actual PDF for a table and existing Figure labels. | Requalify the exact rebuilt plugin and matching installed wheel. Previous code-only HTML evidence does not establish the revision. |
| Publishing regression | Extend `tests/native/test_slide_context_formatting.py` and relevant table/figure/rendering tests for native/Markdown tables, whole-node mixed captions, retained old settings and outside-Slide exclusion. | Fixture additions remain explicitly synthetic. No Listing or separate Table counter assertion. |
| Architecture and compatibility | `npm run test:architecture`, `npm run check`, `npm run migration:check`, `npm test`, strict own/all OpenSpec validation. | Include real production modules and deliberately forbidden imports; preserve historical and concurrent work. |
| Documentation | Build only configured books with `./scripts/book.sh build`; run selected-schema docs-check.py source-only and rendered. Execute the revised author procedure in isolation. | A green book does not prove product behavior or acceptance. |

## arc42 views

Use the publication mapping for the exact current pages and protected map. Explain the policy/adapter relationship without duplicating field contracts or asserting publication of the staged map. Preserve unrelated theme/deployment material and actual ADR status.

## User documentation plan

| Audience / need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Authors select code/media/table content within an installed native DB Slide. | `user-doc/README.md`, Format content inside a Slide, First export and troubleshooting. | Replace broad/generic-menu guidance with content-only options, content steps versus Block animation, caption scope, explicit Table route, excluded-value recovery and actual labels. Preserve installation/update warnings. | Execute keyboard/pointer save/reset, plain-text absence, tagged-table caption and export; review the complete workflow and overlap before deciding whether to split. |
| Authors reach the procedure from the plugin or existing book navigation. | `apps/logseq-plugin/README.md`, `user-doc/SUMMARY.md` and parallel theme pages. | Reuse navigation; minimally reconcile the plugin overview if it implies every Slide descendant has a menu. Preserve unrelated edits/anchors. | Source and rendered links, no new universal page layout or duplicate property reference. |
| Authors/maintainers inspect books and runtime explanations. | `book-builder.toml`, native book configurations and mapped handbook pages. | Keep existing configured roots/outputs; reconcile descriptive pages during Apply only. | Current source meaning, links, rendered output and review signals with explicit exceptions. |
