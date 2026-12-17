# Impact: add-slide-context-formatting

## Reviewed baseline

Reviewed the foundation specification/model/map and ADR-suite-001; native schema, authoring semantics and producer projections; `formatting-context.js`, `formatting-presentation.js`, `content-context.js`, `outline-fields.js`, `outline-controls.js`, `main.js`, field/ribbon helpers; and Publishing figures, table and general renderers. The 2026-11-20 user decision narrows the previously implemented menu. Existing verification documents the earlier implementation; the revised field filtering and routing are implemented, with current qualification recorded in verification.md.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| slide-context-formatting | Authoring owns the contextual editing specialization. | Revise the unsynced capability delta. | Select options from recognized own content, exclude general Block settings and avoid duplicate tagged editors. |
| suite-foundation | Owns Edit publication, preservation and context boundaries. | Unchanged requirements. | Native identities, values and explicit tagged editing remain supported. |
| suite-distribution | Packages the plugin and Publisher. | Unchanged requirements. | Qualify the new plugin with an installed consumer; no distribution migration. |
| suite-release-ci | Runs existing checks and qualification. | Extend affected tests only. | No new release mechanism or readiness claim. |

## Boundary assessment

Edit publication remains Authoring-owned. The outline and inspector drive the shared `outlineModel` / `saveOutlineField` application boundary. Reuse `resolveFormattingContext` and the native gateway/session ports for ancestry, graph identity, typed writes and read-back. Change the pure contextual field policy and entry routing so the displayed set and mutation guard agree. A generic schema association with Block is not authority to offer every Block property contextually.

`content-context.js` supplies local content evidence. `formatting-context.js` will select a contract-compatible field set from that evidence; `formatting-presentation.js`, ribbon/search, summaries and `main.js` consume the same set. Existing tagged editors retain their own fields and host identity. Ordinary descendants of an explicit Table are not themselves tables. No new outbound service or context is needed.

Publishing consumes the packaged authoring contract through `NativeAdapter`, `SettingsResolver`, `TargetPlanner` and renderers. `register_figures` uses general Figure metadata; `HtmlTableRenderer` calls `figure_content`, and Typst rendering has the corresponding figure wrapper. Reuse these boundaries and test actual caption/reference output rather than declaring table captions implemented merely because a field exists. No new listing representation or separately numbered table identity is proposed.

## Model, architecture, and documentation effects

The model assessment owns the meaning-preserving reuse. No keys, UUIDs, aliases, field definitions, default resolution, Figure semantics, glossary definitions or ADR status are renamed. Code highlight steps and diagram layer/viewport steps are content operations; whole-block fragments and child sequences stay in tagged editing. Existing general properties and old code captions remain data, not migration candidates.

Affected implementation modules are the ones above plus `ribbon-model.js` and relevant test fixtures. Affected tests include formatting-context, outline-fields, design-authoring, ribbon/native properties, dense/header UI smoke, the real Logseq harness and Publishing content/table/figure acceptance. Test ordinary text, own-content versus ancestor evidence, mixed content, forged/stale saves and the absence of duplicate table controls.

The earlier change-local `companions/implementation-map.md`, actual descriptive pages and current import-difference declaration require reconciliation during Apply. Apply refreshes the implementation/publication preparation and current evidence while retaining historical results separately. Current `verification.md` and pending `integration.json` identify the revised source basis; earlier input fingerprints are not reused as current proof.

Producer projections in `apps/logseq-plugin/docs/authoring-contract.json` / `schema-manifest.json` and packaged consumers are expected to be reused. Content-menu filtering is an Authoring application policy, not a global change to where native Figure or Block properties may be stored or exported. A detected wire-contract difference must be mapped and reviewed before scope expands.

## arc42 impact

Reconcile the already delivered `openspec/system-architecture/runtime.md` and `building-blocks.md` descriptions with detection plus content-field selection. Link the owned map, whose revised companion is prepared locally until integration. Preserve unrelated parallel views, deployment material and ADR navigation.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Authors discover options for code/media/tables inside Slides. | `user-doc/README.md`, Format content inside a Slide; current text still implies a broad menu. | Revise the whole procedure: recognized content only, excluded Block settings, content steps, captions, whole-block scope and native recovery. Keep current navigation unless it contradicts the procedure. |
| Authors edit explicit Table/Block roles. | The same guide and `apps/logseq-plugin/README.md`. | Explain the existing editor remains the single entry for tagged content; do not add a second table menu or imply descendants inherit its role. |
| Maintainers qualify and integrate the revision. | Existing verification, pending receipt and implementation-map companion. | Preserve old evidence; reopen affected tasks and refresh actual evidence/companions during Apply. No full new Setup procedure or schema migration is expected. |
