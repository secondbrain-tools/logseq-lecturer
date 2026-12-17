# Design: clarify-layouts-tools-and-keys

## Approach and decisions

- **Layout names (P4).** `config/design-schema.js` gets one table `LAYOUT_LABELS` (`split-x` Side by side, `split-y` Top and bottom, `centered-stack` Centered stack; the others as before). Every layout field takes its labels from it; `config/schema.js` uses it for `slide_layout`. `npm run schema:export` regenerates the projections; `layout-names-authoring-extension.json` (schemaVersion 21) revises the five fields with the projected records.
- **Media tabs (P5).** `src/ribbon-view.js`: a group placed directly in the panel beside `.ll-group-column` gets `align-self:flex-start`, so Size starts at the top of the panel like the column beside it. Other tabs keep their alignment.
- **Guide (A3).** § Preview and troubleshooting gets a subsection "Set up Draw.io, FFmpeg and Chromium" with the keys, the required Draw.io version, the requirement of `resources/app.asar` beside the executable, the `settings set` commands and the problem codes.
- **Guide (A5).** A new subsection "Keys while you present" under § First export names `q`, `r`, `c`, `^` and that they belong to the default Plugins of Suite Default.

## Hexagonal realization

### Authoring configuration and contract

- Producer: `apps/lecturer-plugin/config/design-schema.js`, `config/schema.js`, `config/authoring-semantics.js` (schema version); projections in `apps/lecturer-plugin/docs/`.
- Consumer: `apps/lecturer-app/app/contracts/` (new extension, `manifest.json`).

### Ribbon view

- `apps/lecturer-plugin/src/ribbon-view.js` (style); `dist` rebuilt.

## Delivery slices and risks

1. Tests first: a plugin unit test of the labels; a Chromium smoke of the Image tab; a contract test of the loaded labels.
2. Labels, projections, extension; style rule; `dist`.
3. User guide, Demo tour, `todo.md`; receipt if the inputs change; checks.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/authoring-ribbons/spec.md` | Add two requirements | `openspec/specs/authoring-ribbons/spec.md` | `openspec validate --all --strict` |

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| One name per layout | Plugin unit test over every layout field of the schema; app contract test of the loaded labels | — |
| Names in the ribbon | Plugin unit test of the gallery model for a Block and a Slide | The pictogram tooltip uses the label |
| Media tab alignment | `tests/media-tab-ui-smoke.mjs`: the built bundle in Chromium with the browser fixture, tops of Size, Align and Effects | Fixture, not Logseq |
| Guide | `docs-check.py`, book build, reading the sections whole; the keys and settings are compared with the sources named in `impact.md` | Inspection, not a procedure test |
| Demo graph | `npm run demo:generate`, demo tests | Isolated Logseq |

## arc42 views

No view changes.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Author choosing a layout | `user-doc/README.md`, sentence on presentation-only layouts | Use **Top and bottom** and **Centered stack** | `docs-check.py` |
| Author with Draw.io diagrams or videos; reads the settings file | `converters.py`, `native-config.example.yaml`, `settings.py` | New subsection in § Preview and troubleshooting | `docs-check.py`; the keys match the sources |
| Presenter | the three Plugin sources, Suite Default manifest | New subsection "Keys while you present" | `docs-check.py`; the keys match the sources |
| Maintainer | `todo.md` P4, P5, A3, A5 | Add **Implemented** lines and table rows | — |
