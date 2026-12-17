# Design: treat-linked-assets-as-media

## Approach and decisions

- **One test for "captioned asset block".** An entity is a native asset block when it carries `:logseq.property.asset/type`. It is captioned when it carries a non-empty value of the Lecturer field `figure_caption` (native ident from the authoring contract's `apiKey`). Both programs use exactly this test.
- **App, reference.** `ContentParser.parts` returns a reference part (target UUID, authored label) for a reference token whose target is a captioned asset block; `register_figures` already turns such a part into the figure's reference text and link. An uncaptioned asset target stays a media part, as today.
- **App, caption.** `TargetPlanner.plan`/`build` plans the caption from the raw row without its asset attributes (every key that starts with `:logseq.property.asset/`), so the parser reads the caption text as Markdown. The figure itself is still the asset row's own media part.
- **Plugin, references.** `outlineModel` pulls the entities of `block/refs`, without the block's own tags, for every block, not only for backgrounds. The content context receives those that are asset blocks without a caption, plus everything it received before. `withContentContext` is unchanged: it adds the media kind of every asset entity it receives.

## Hexagonal realization

### Plan output (Publishing)

- Entry point: `TargetPlanner.plan` through `NativeProcessor.plan` and `export`.
- Domain rules: `app/authoring/content.py` (`ContentParser.parts`, new helper `captioned_asset`), `app/authoring/planner.py` (caption row).
- Ports and adapters: none change; the parser reads the captured Snapshot.
- Dependency direction: `app/authoring` uses `app.logseq.native_identity.field_ident` and the packaged contract, as `app/logseq/decoding.py` does.

### Contextual fields in Logseq (Authoring)

- Entry point: `outlineModel` in `apps/lecturer-plugin/src/outline-fields.js`, called by `outline-controls.js`.
- Port: the gateway's existing `pullMany`.
- Domain rule: the filter of linked entities in `outlineModel`; `withContentContext` in `content-context.js`.

## Delivery slices and risks

1. App: caption row and reference rule, tests first.
2. Plugin: references in the outline model, tests first.
3. Demo graph and documentation.

Risk: more reads in the plugin for blocks with many page references. The pull covers the block's own references once per model build, as for backgrounds; `tests/outline-performance.test.js` runs unchanged.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/slide-context-formatting/spec.md` | Add the requirement | `openspec/specs/slide-context-formatting/spec.md` | `openspec validate --all --strict` after merge |

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Caption of an asset block is text; media once | `tests/native/test_linked_assets.py`: plan a captioned asset row for the Presentation and the Document with the real settings resolver and `prepare_generated` | Planner with a Snapshot fixture; the renderers are covered by the Demo graph run |
| Reference to a captioned asset shows "Figure 1" | Same module: `ContentParser` on a reference token, and the planned reference text "Figure 1" | — |
| Link to an uncaptioned asset is media | Same module: a Markdown link to the asset block, and an asset block whose caption is only spaces | — |
| Plugin offers image fields on a linking block | `apps/lecturer-plugin/tests/outline-fields.test.js` with the memory gateway | Model level; the rendered ribbon is covered by existing ribbon tests |
| Plugin gives no media fields for a link to a captioned asset | Same test file | — |
| Demo graph | `npm run demo:generate`; the tour's figure "The plugin edits the graph" | Needs the built Demo graph |
| Whole suite | `npm test`, `npm run check`, `npm run test:architecture`, `openspec validate --all --strict` | — |

## arc42 views

No view changes.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Author who uses one file on several Slides | `user-doc/README.md`, paragraph on captions | Add a paragraph: link the asset block; a caption on the asset block makes the link a figure reference | Read the section as a whole; `docs-check.py` |
| Maintainer | `todo.md` A7, P3 | Add **Implemented** lines and table rows | — |
