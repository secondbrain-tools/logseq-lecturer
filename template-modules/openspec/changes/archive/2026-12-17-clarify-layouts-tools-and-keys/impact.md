# Impact: clarify-layouts-tools-and-keys

## Reviewed baseline

- Branch `fix-demo-graph-findings-2`, on top of the uncommitted changes `typeset-content-with-the-text` and `apply-settings-and-sources-as-authored`.
- **P4.** `config/schema.js` labels the Slide's `split-x` and `split-y`; `config/design-schema.js` derives every other label from the key (`pairs`), which yields Split-x, Split-y and Centered-stack. Fields: `slide_layout`, `layout_common`, `document_layout`, `default_slide_layout`, `default_block_layout` (read from `docs/authoring-contract.json` on 2026-12-13). `user-doc/README.md` names **Split-y** and **Centered stack**; `demo/graph/tour/04-layouts.yaml` says that a Block calls the layouts Split-x and Split-y.
- **P5.** `src/ribbon-view.js`: `.ll-ribbon-panel` has `align-items:flex-end`; `arrangeRibbonGroups` puts the media tabs' Size group into the panel and the other groups into `.ll-group-column` beside it.
- **A3.** `app/media/converters.py` raises `DRAWIO_TOOL_UNQUALIFIED` unless `tools.drawio.executable` names a file and `tools.drawio.version` is `32.6.1`, and `DRAWIO_BUNDLE_UNAVAILABLE` unless `resources/app.asar` lies beside the executable; `MEDIA_TOOL_UNAVAILABLE` when `tools.ffmpeg` (default `ffmpeg` on the path) is missing. `settings set` accepts any key below `tools` (`app/application/settings.py`).
- **A5.** `app/builtin_artifacts/plugins/{laserpointer,rectdraw,scalemenu}`: keys `q`, `r`, `c`, `^`; Suite Default lists these Plugins as defaults.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `authoring-ribbons` | Owner | Modified | Two added requirements. |
| `media-sizing` | Consumer: the Size group | Unchanged | Its fields and their placement stay. |

## Boundary assessment

- **Authoring contract.** A new extension revises the five layout fields (schema version 21); producer projections and `manifest.json` change.
- **Plugin view.** A style rule; no model change.
- **Demo graph.** Tour text only.

## Model, architecture, and documentation effects

- Domain model and glossary: not affected.
- `openspec/specs/authoring-ribbons/spec.md` gains two requirements during integration.

## Slide reference impact

- `openspec/changes/clarify-layouts-tools-and-keys/specs/authoring-ribbons/spec.md` no-impact — The delta names layouts and aligns groups; Outline references and presentation eligibility are unchanged.
- `apps/lecturer-app/app/contracts/layout-names-authoring-extension.json` no-impact — The extension changes only labels of layouts; stored keys, presentation eligibility and Slide references are unchanged.
- `apps/lecturer-app/app/contracts/manifest.json` no-impact — The manifest only adds the checksum and order of the extension of this change; the fields that decide Slide references and presentation eligibility keep their definitions.
- `apps/lecturer-plugin/config/authoring-semantics.js` no-impact — Only the version of the schema rises; defaults and conditions that decide presentation eligibility are unchanged.
- `apps/lecturer-plugin/config/design-schema.js` no-impact — Only labels of layouts change; stored keys, presentation eligibility and Slide references are unchanged.

## arc42 impact

No view changes.

## User documentation impact

`user-doc/README.md`: the sentence on presentation-only layouts uses the new names; § Preview and troubleshooting gains the tool settings; a new section names the presenting keys. `todo.md` P4, P5, A3, A5 are updated.
