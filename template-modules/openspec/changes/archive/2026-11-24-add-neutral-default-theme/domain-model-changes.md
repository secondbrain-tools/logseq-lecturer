# Domain model and language changes: add-neutral-default-theme

## Assessment

Reuse existing Publishing Publication input, Snapshot, Generation, Plan output and Publish generation meanings from `openspec/specs/suite-foundation/domain-model.md` and its specification. The new design specializes target composition/rendering; it does not change identity, process triggers, completion or atomicity. Authoring's Edit publication and existing Design profile fields remain unchanged, as evidenced by the native projection indexed in `contracts/README.md`.

## Changed meaning and terminology

No new domain concept, event, rename or deprecation is proposed. `suite-default` is a new exact template artifact ID, not a new domain type. “Default theme” is reader-facing design terminology for that artifact. Existing `standard`, `standard-vscode` and aliases keep their meanings. Feature behavior, including fallback selection and theme precedence, is owned solely by `specs/neutral-default-theme/spec.md` in this change.

## Consequences and open questions

Existing authored values remain valid. An absent selection may resolve to the new template, while a saved explicit default or selected artifact retains existing behavior. No graph write or native schema migration follows. The technical marker configuration does not redefine `presentation_bullets` or `document_bullets`: those fields continue to control visibility. Exact rendering and configuration details belong to design.md; no unresolved domain definition blocks implementation.

## Publication mapping

No model or glossary publication is required. Reuse `openspec/specs/suite-foundation/domain-model.md`, `openspec/system-architecture/domain-model.md` and `openspec/system-architecture/glossary.md` unchanged. Integrate the new capability separately; design.md maps implementation bindings and documentation. No empty model companion is needed.
