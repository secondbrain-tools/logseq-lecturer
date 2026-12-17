# Domain model and language changes: simplify-authoring-ribbons

## Assessment

| Scope | Disposition | Basis and reason |
| --- | --- | --- |
| Authoring Publication and Edit publication | Reuse existing. | The foundation model owns identities and the editing process. Moving controls does not create a new type or change the explicit-write/read-back lifecycle. |
| Publishing Plan output and visibility | Reuse existing. | The current contract declares `show` as the effective fallback and no ancestor default scopes for visibility. `SettingsResolver.candidates` and `TargetPlanner.plan` distinguish local setting resolution from subtree exclusion. The requested ordinary-parent non-inheritance is already compatible with this model. |
| Slide type and Block type | Reuse existing. | `slide_type` is an existing field. `block_type` represents selection synchronized with actual Block tags; changing its position does not turn it into an independent styling enum. |
| Contextual content formatting | Reuse existing. | The integrated `slide-context-formatting` spec owns the allowed field subset and single-editor scope. A contextual editor is not native Block membership. |
| Table, Contents and Figure semantics | Reuse existing. | Table output selection controls transformation, Contents output selection controls generated content, and general Figure captions belong to the whole node. None is replaced by the element visibility selector. |
| Native serialization, profiles, initial values and reset | Reuse existing. | Frozen presence and precedence rules distinguish missing, explicit values, type/profile defaults and installation/start values. No automatic value migration or new reset value is introduced. |
| Navigation and group labels | Not affected as domain meaning. | Presentation, Design and the proposed task groups are UI descriptions. They introduce no new entity, event, bounded context or named business process. |

## Changed meaning and terminology

No domain meaning change is required by the selected design. The display label Always represents the existing visibility value `show`; Presentation only, Document only and Hidden represent `presentation`, `document` and `hidden`. Native keys, choice identities and decoding stay unchanged. The unset control displays the normal Always fallback with its existing unset/local-value distinction, not an Inherit option. It does not claim that an element will render despite an excluded ancestor, a disabled output or an explicitly configured template/publisher default. The owning interaction requirements describe truthful contextual help for those limits.

Publication keeps its identity and Outputs meaning. Removing its ordinary visibility selector is a restriction of a new UI operation, not invalidation of a previously valid stored value. Existing restricted Publication visibility remains effective and inspectable/resettable through the existing native recovery path; the editor must disclose that restriction rather than silently claiming Outputs alone describe its current result.

The inspected renderer handles Bare slide in its frame/chrome logic: `slide.bare` participates in suppressing chrome and adds a presentation class. Expand content height affects whether children are bounded and adds a separate class. Keep these distinct settings and their established names/help; do not equate Bare slide with a generic size mode or promise new renderer behavior. Their proposed Presentation grouping is descriptive organization.

## Consequences and open questions

All feature obligations live in `specs/authoring-ribbons/spec.md`; existing process definitions remain at their foundation and contextual-formatting owners. The display-only translations belong in ribbon presentation metadata, not schema projections or a glossary definition. Review the full existing RIBBON guide because it currently describes mandatory first tabs, shortcut rows and the Inherit label.

Template/publisher-supplied defaults remain governed by the existing resolver. This change does not add an effective-provenance resolver to the plugin. A selector displaying the normal fallback must not be described as an effective-export preview. If future product scope requires visibility to ignore explicitly supplied template/publisher values, that would be a separate semantic/contract change requiring an explicit delta and requalification. It is not needed to remove parent inheritance or the Inherit UI label here.

No terminology question blocks this planning package. Apply must stop and revise the model/impact assessment if it discovers a required native semantic change; it may not silently rewrite frozen definitions to satisfy a visual test.

## Publication mapping

| Existing source / inspected basis | Proposed section or change-local draft | Maintained destination |
| --- | --- | --- |
| `openspec/specs/suite-foundation/domain-model.md`, current Edit publication and Plan output definitions. | This assessment records reuse; no model companion. | Unchanged. |
| `openspec/specs/slide-context-formatting/spec.md`, contextual field and preservation requirements. | New interaction delta references its scope; no replacement definitions. | Existing capability unchanged. |
| Plugin and packaged consumer authoring contracts, visibility semantics and identities; `app/authoring/{resolver,planner}.py`. | This assessment records display-only aliases and historical Publication compatibility. | Contract definitions unchanged. |
| `openspec/system-architecture/glossary.md`. | No new domain/process term or translation mapping. | Existing index unchanged; design.md maps feature navigation/publication separately. |

## Follow-up background assessment

The user retained individual slide colors. Inspection of `apps/publisher/app/authoring/backgrounds.py`, `planner.py` and `renderer/presentation.py` confirms that the scalar Slide background supports a color or legacy direct asset, while an independently tagged `lp.Slide.Background` block supplies media with its own settings. Existing planning rejects simultaneous scalar and role providers. These meanings remain unchanged; the ribbon adds guidance and a shorter visual label only. No model revision, wire change or contract regeneration is needed.

## Default-label and Inherit consolidation assessment

The approved follow-up changes presentation of existing default states, not their owned meaning. Missing, explicit values, inherit sentinels and concrete default/auto/none choices retain their native representation and packaged interpretation. The design requires per-property equivalence evidence before a menu combines missing and inherit; it does not authorize automatic normalization, native choice deletion or a new effective-provenance resolver. Existing source precedence, Start values and first-Slide initialization remain unchanged. If the audit exposes a required semantic change, revise the assessment and exact contract/model delta before implementation; a label change alone cannot establish equivalence.
