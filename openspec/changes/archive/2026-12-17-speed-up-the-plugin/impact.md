# Impact: speed-up-the-plugin

## Reviewed baseline

- Branch `fix-demo-graph-findings-2`, on top of the uncommitted changes `typeset-content-with-the-text`, `apply-settings-and-sources-as-authored` and `clarify-layouts-tools-and-keys`.
- **P1.** `src/installer.js` `install()` awaits every step in turn. `GraphSession.write` (`src/api.js`) asks Logseq for the current graph before and after each write. `TagPropertyCompatibility.change` (`src/tag-properties.js`) asks again three to four times per field link and reads the Tag before and after it; `ChoiceRegistration.register` (`src/choices.js`) reads each choice five times one by one; `renameProperty` (`src/property-display.js`) reads all properties for each property; `plan()` and phase 5 read each missing choice by UUID. Counted with the real gateway against the SDK fixture: 14,831 calls, 12,704 reads, 6,305 of them `App.getCurrentGraph`, 2,127 writes.
- **P7.** `src/style-engine.js` reads the tagged blocks with `taggedNodes`, which pulls `[*]`. The styles decode only `block/uuid`, `block/tags` and the Lecturer fields.
- **P6.** No measurement of a long page exists; `tests/e2e/specs/startup-performance.spec.mjs` uses 84 blocks.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `authoring-setup` | Owner | Modified | Added "Install the schema with few reads". |
| `authoring-ribbons` | Owner | Modified | Added "Decorate a long page without reading its text". |

## Boundary assessment

- **Plugin gateway.** `LogseqGateway` counts its calls into the SDK and answers a graph check from the previous answer when it made no call in between; `taggedNodes` accepts the attributes to pull. A new module `src/graph-check.js` holds the shared checks, so `choices.js` and `tag-properties.js` do not import `api.js`.
- **Callers.** The installer, choice registration, tag field links and property labels read in batches or reuse a fresh read. Their writes are unchanged except the field links: phase 4 writes the field relation of a Tag once (`LogseqGateway.addTagProperties`) instead of once per field. In Logseq 2.0.2 every field link already went through `Editor.upsertBlockProperty`, because `Editor.addTagProperty` rejects a Tag made by `Editor.createTag` (observed on 2026-12-14).
- **Authoring contract and app.** Unchanged.

## Model, architecture, and documentation effects

- Domain model and glossary: not affected.
- The two spec files gain one requirement each during integration.

## Slide reference impact

- `openspec/changes/speed-up-the-plugin/specs/authoring-ribbons/spec.md` no-impact — The delta limits what the tag styles read; the meaning of an Outline reference is unchanged.
- `apps/lecturer-plugin/src/api.js` no-impact — The graph check is cached and a read can name its attributes. The Slide reference resolver names none and still reads every attribute.

## arc42 impact

No view changes.

## User documentation impact

None for readers of the guide; Setup looks and behaves the same, only faster. `todo.md` P1, P6, P7 are updated.
