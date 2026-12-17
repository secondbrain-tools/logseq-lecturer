# Impact: treat-linked-assets-as-media

## Reviewed baseline

- Branch `fix-demo-graph-findings`, on top of change `report-only-real-generation-problems`.
- `openspec/specs/slide-context-formatting/spec.md`: "Limit contextual fields to detected content" (Authoring) derives the fields from detected content; "Preserve export behavior and general captions" (Publishing) gives images, diagrams and tables the general Figure semantics. Neither names native asset blocks or references to them.
- Code:
  - `apps/lecturer-app/app/authoring/content.py`: `ContentParser.parts` returns the media part for every row with `:logseq.property.asset/type`, and for every reference whose target is an asset;
  - `apps/lecturer-app/app/authoring/planner.py`: `build` plans the caption from the raw row with a replaced title (`caption={**raw,'title':…}`), so the caption of an asset row is the asset again;
  - `apps/lecturer-app/app/authoring/figures.py`: `register_figures` turns a reference part whose target has a caption into the figure's reference text;
  - `apps/lecturer-plugin/src/outline-fields.js`: `outlineModel` pulls `block/refs` only for Slide and Block backgrounds;
  - `apps/lecturer-plugin/src/content-context.js`: `withContentContext` adds the media kind of every pulled asset entity.
- Demo graph: `demo/tools/plan.mjs` writes every medium as a linking text block and marks the one asset block of the tour with `native: true`; `demo/tools/capture-plugin.mjs` takes the **Image** scene on that asset block.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `slide-context-formatting` | Owner of contextual fields and caption export | Contract delta | Adds "Treat a link to a native asset block as its media". |
| `media-sizing` | Consumer: media settings of the linking block | Unchanged | The settings of the linking block apply to the media as before. |
| `generation-notices` (change `report-only-real-generation-problems`) | Unrelated | Unchanged | — |

## Boundary assessment

- **Content parts (app).** A reference to a captioned asset row becomes a reference part instead of a media part. A caption row loses its asset attributes. The plan of every other block is unchanged.
- **Outline model (plugin).** An untagged or tagged block reads the blocks that its text refers to; the extra entities only add media kinds. Stored values and writes are unchanged.
- **Template receipts.** No renderer file changes, but `app/authoring/content.py` and `app/authoring/planner.py` are inputs of the sealed Suite Default receipt; a new receipt is sealed.

No cross-context contract, port of another context or shared kernel changes.

## Model, architecture, and documentation effects

- Domain model, glossary and process definitions: not affected; see `domain-model-changes.md`.
- `openspec/specs/slide-context-formatting/spec.md`: one requirement added during integration.

## Slide reference impact

- `apps/lecturer-app/app/authoring/planner.py` no-impact — The caption of an asset block no longer repeats the asset; presentation eligibility and Slide references are unchanged.
- `apps/lecturer-plugin/src/outline-fields.js` no-impact — A link to an asset block selects the media controls; the Slide reference context is read as before.

## arc42 impact

No view changes.

## User documentation impact

The user guide does not describe captions of native asset blocks or links to them. `user-doc/` gets one paragraph where pictures are described; `todo.md` A7 and P3 and the Demo graph notes are corrected (design).
