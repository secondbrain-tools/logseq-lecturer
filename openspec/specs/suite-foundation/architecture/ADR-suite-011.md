# ADR-suite-011: Retire and revise authoring fields through versioned extensions

Status: Accepted  
Date: 2026-12-05  
Scope: Authoring and Publishing contract

## Context

Authoring and Publishing communicate through the frozen authoring contract and an ordered chain of authoring extensions (`apps/publisher/app/contracts/manifest.json`, applied by `app.contracts.extensions.extend_authoring`). The chain accepts only additions:
- new types and fields;
- new allowed types and new choices for new types.

It rejects any change to an existing field. `contracts/README.md` describes these revisions as additive.

Retiring a field is already an established concept. The frozen contract contains five fields with `semantics.status` `retired`. The plugin keeps retired values and shows them as retired inputs, and the Publisher ignores them with `RETIRED_INPUT`. However, no extension can retire a field that an earlier layer introduced, and none can change a field's labels, help, placement or activation.

The change `unify-media-sizing` needs to:
- retire three fields and one choice;
- relabel `media_fit`;
- change where and when four output-specific width and height fields appear.

The user decided on 2026-12-05 that backwards compatibility of stored values is not required.

## Decision

Extend the authoring extension format with one ordered operation, `reviseFields`. It applies after an extension's additions and only to fields of earlier layers. Each entry is the complete new field record from the producer projection, and it replaces the earlier record. A revision expresses:

- retiring a field: `semantics.status` becomes `retired`, and the field remains in the contract;
- retiring a choice: the choice is marked `legacy` and remains readable, so stored values are diagnosed instead of being unknown;
- changing labels, help, UI placement and activation.

The extended contract keeps every field and choice ever introduced. Identity, storage and scope properties (`key`, `apiKey`, `path`, `target`, `type`, `cardinality`, `allowedTypes`) can never be revised; scope still grows only through `extendFields`. A field is revised at most once per extension. Violations raise contract errors. `npm run contracts:check` compares the final state of every added or revised field with the producer projection.

## Alternatives

- **Issue a new frozen base contract** that omits or rewrites the fields. This resets the extension chain and the archived freeze, and makes historical vectors and qualification receipts harder to reproduce.
- **Delete fields from the contract.** Stored values would become `UNKNOWN_PUBLISHER_FIELD` without a retirement reason. The plugin could no longer show them as retired inputs.
- **Keep the contract additive and add parallel fields only.** The replaced fields would stay active, and the overlapping concepts that the change removes would remain visible.

## Consequences

- Contract layers are no longer purely additive. Readers must apply the manifest order to know a field's current status.
- The contract still never forgets a field, so retired values remain diagnosable, and identities stay stable across versions.
- Rolling back an extension restores the earlier status.
- The extension rules gain cases for revising unknown fields or fields added by the same extension, revising a field twice, removing a choice, and revising identity or scope properties.
- `contracts/README.md` must describe the revised rule.

## References

The user decided on 2026-12-05 that the replaced media inputs need no backwards compatibility, and accepted this record on the same day. The *Contract revision* row of the owned implementation map, `contracts/README.md` and the media-sizing requirements define the maintained behavior and bindings. The existing retired-input handling is in `apps/logseq-plugin/config/authoring-scope.js` and `apps/publisher/app/authoring/native_adapter.py`.
