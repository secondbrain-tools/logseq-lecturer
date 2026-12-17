# Proposal: add-slide-context-formatting

## Why and outcome

Authors should discover options for the content they select inside a Slide without knowing property names or adding a Publisher Block tag. The Authoring process Edit publication remains owned by the foundation model and requirements. This revision narrows the contextual menu to content-specific operations; general Block configuration remains with explicit Publisher types.

Revision basis: on 2026-11-20 the user approved the content-driven proposal after reviewing the earlier broad implementation. That implementation and its evidence remain valid records of the previous scope, but they do not establish completion of this revised plan. The earlier implementation derived contextual fields from the entire generic Block field set and offered a generic Formatting fallback. Apply replaces both; verification.md records the revised source and acceptance evidence.

## Scope and acceptance

A selected/focused code, image, video, diagram or recognized table inside a Slide offers only applicable content options. Native code metadata, fenced code and supported media/table representations drive detection. An ordinary text block, heading, list item or unknown content has no new contextual formatting entry, even when inside a Slide or Table.

Code offers line numbers, highlighted lines and highlight steps, size and document code breaks. Images/videos/diagrams offer their applicable media controls; diagram layer/viewport steps remain available. Captions and references are offered for images, diagrams and tables using the existing general Figure semantics. An explicit `lp.Block.Table` keeps caption and table settings in its existing editor, without an additional contextual menu. Other explicitly tagged content likewise uses its existing editor; content groups can remain discoverable there without duplicating the entry point.

General layout, appearance/tone, backgrounds, spacing, typography, visibility, page/column breaks, whole-block reveal effects/order and child-block sequences are excluded from the new contextual menu. Their native definitions and explicit tagged editing remain unchanged. Many content properties are technically associated with the Block tag today: schema membership alone is not the distinction between general Block settings and content-specific options.

Slide containment, transparent ordinary containers, Publication boundaries, safe explicit saves, native-control preservation and block-wide setting scope remain as specified by the capability delta. Mixed content exposes the union of applicable content options through one entry; a caption belongs to the whole Logseq block rather than one contained asset. Reading an idle outline adds no empty helper rows or inherited Slide/Table labels.

Non-goals are document-only Chapter/Publication eligibility, automatic tagging or graph migration, per-item settings, separate Table/Figure numbering and code Listings. The user has deferred Listings to future work; no listing type, counter, reference namespace or export behavior is introduced here. Existing authored code captions and other previously supported values remain preserved and exportable under their current contracts.

## Owning contexts and architecture

Authoring owns detection, content-field selection, entry routing and guarded native editing. Publishing retains normalization, settings resolution, captions/references and HTML/PDF rendering through packaged contracts. Reuse the foundation implementation map, accepted context boundaries and `contracts/README.md`; Publisher does not import plugin source.

Apply reconciles the descriptive runtime/building-block views and `user-doc/README.md` with this interaction and refreshes the change-local implementation-map companion. Protected maintained definitions and the published baseline remain unchanged.

## Capabilities

### New Capabilities

- `slide-context-formatting`: content-specific discovery and safe editing inside a Slide, with no duplicate editor for explicitly tagged content and with caption/export acceptance.

### Modified Capabilities

None. The existing suite-foundation preservation and process/context rules continue to apply. This unsynced capability delta specializes Edit publication without rewriting foundation requirements.

## Decisions and risks

Prior local/native tests verified containment, typed persistence, keyboard interaction, clutter suppression and installed HTML export for code. They did not qualify this new field-selection boundary, the absence of a plain-text entry, unified tagged-table routing or revised caption acceptance. Reopened tasks identify the missing work; earlier passing evidence is not relabeled as a pass for the revision.

Captions are already general Figure metadata, not image-only metadata. Retain existing numbering/reference meanings and verify tables in HTML and PDF. Detecting a table from an ancestor or offering table-tag-only settings on an untagged Markdown block would be incorrect. Legacy fields must remain inspectable without keeping a universal Formatting menu. Producer/consumer projections should remain unchanged; any actual contract difference requires explicit change-local reassessment and separate publication/requalification.
