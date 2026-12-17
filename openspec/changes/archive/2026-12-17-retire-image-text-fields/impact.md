# Impact: retire-image-text-fields

## Reviewed baseline

- Revision `83ecac6` on branch `fix-demo-graph-findings`, with the uncommitted work of `refresh-suite-default-slides` in the checkout.
- `openspec/specs/presentation-contents/spec.md`: "Place and compose presentation contents" and its neighbours do not define the image of a placed Contents block.
- Unsynced delta of `refine-content-ribbons`:
  - `presentation-contents`, "Retire the chapter overview inputs": retires `chapter_contents_image` and its position with the existing handling; its last sentence says that "placed Contents blocks with their own image" remain.
  - `authoring-ribbons`, "Disclose retired inputs without offering them for editing": a retired field is not offered; one notice lists stored retired values; nothing is written.
- `openspec/specs/authoring-ribbons/spec.md`, "Explain constrained input and background setup": the Slide background help "SHALL retain the existing color and legacy asset capability".
- `openspec/specs/suite-foundation/spec.md`: "Capture snapshot and plan output", "Report actionable diagnostics" and "Navigate from a diagnostic to its source". No requirement owns the meaning of the Slide background field.
- ADR-suite-011: a revision may retire a field or a choice and change labels; it never removes a field or changes its identity or scope.
- Unsynced delta of `add-demo-graph`: the Demo graph uses every implemented field and choice or excludes it with a reason; an outdated exclusion fails the coverage test.
- Code read on 2026-12-14:
  - `apps/lecturer-plugin/docs/authoring-contract.json`: `contents_image` and `contents_image_position` are implemented on the type Contents; `slide_background` is implemented on Slide without a validator; `chapter_contents_image`, `chapter_contents_image_position` and `background_size` are retired.
  - `apps/lecturer-app/app/logseq/assets.py`: the values of `contents_image`, `slide_background` and `bibliography_style_custom` are read as addresses; a web address with an image ending is downloaded.
  - `app/authoring/contents.py`, `app/renderer/generated.py`, `app/renderer/resources/native.css`: a placed Contents block gets `image` and `imagePosition`, rendered as `pub-toc-image` in five arrangements.
  - `app/authoring/resolver.py`: a special case for `contents.image` and `contents.imagePosition`.
  - `app/renderer/presentation.py`: `slide.background` is tried as a colour and otherwise looked up as an asset; a missing asset fails with `SNAPSHOT_BACKGROUND_ASSET_REQUIRED`.
  - `app/authoring/native_adapter.py`, `boundary.py`, `diagnostic_text.py`: a stored value of a retired field yields the warning `RETIRED_INPUT` with the field's key; all `RETIRED_` codes share one general text.
  - `app/authoring/planner.py`, `app/renderer/block_renderer.py`: a Block background belongs to its parent content block; Publication, Chapter, Slide, output note and background blocks cannot own one.
  - `demo/graph/tour/01-what-it-is.yaml` and `09-contents-sources.yaml`: three Contents blocks set `contents_image` with the positions left, right and background; `demo/graph/exclusions.yaml` excludes the positions above and below.
- Evidence gaps:
  - Whether a Block background under a Contents block is rendered today was read from the planner's owner rule and not run.
  - Whether the retired-values notice of the ribbon is already in the plugin's code, or only planned by `refine-content-ribbons`, was not checked.
  - What the browser pane's `icon` field accepts was not established.
  - How many Slides of real graphs use an image address is unknown.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `presentation-contents` | Owner of placed Contents blocks | Contract delta | One added requirement retires the two image inputs and admits a Block background. |
| `suite-foundation` | Owner of Plan output, of diagnostics and of the architecture records | Contract delta and companion publication | One added requirement on the Slide background field; ADR-suite-019; one sentence in the implementation map. |
| `authoring-ribbons` | Owner of the ribbons and of field help | Contract delta | One modified and one added requirement. |
| `media-sizing` | Owner of the size of media, including background blocks | Unchanged | Background blocks keep their settings. |
| `neutral-default-theme` | Consumer: "an explicitly authored slide background retains precedence" | Unchanged | A colour and a Slide background block remain authored backgrounds. |
| `command-line-automation` | Consumer: `check` reports diagnostics | Unchanged | The new warnings are reported by the existing rule. |
| `demo-graph` (unsynced delta of `add-demo-graph`) | Consumer bound by its coverage rule | Unchanged requirement; changed source | Three Slides and the exclusion list are updated so the coverage test passes. |

## Boundary assessment

- **Edit publication (Authoring).** Two fields change their status to retired; one field changes its label, help and control. Changed: the plugin's schema definition, help, ribbon model, the exported projection.
- **Contract Authoring → Publishing.** A new revision file `image-reference-retirement-authoring-extension.json` with three revised field records; under ADR-suite-011.
- **Capture snapshot (Publishing).** `app/logseq/assets.py` stops reading the two fields as addresses; the driven adapter for remote files is used for one field less.
- **Plan output (Publishing).** The authoring boundary reports a stored image address of the Slide background as a retired value and drops it; the contents planner no longer passes an image; the planner admits a Block background under a Contents block.
- **Publish generation (Publishing).** The renderer of generated contents loses the image arrangements; the Slide renderer loses the asset lookup of the Slide background.
- **Demo graph.** Source files and exclusion list.

No port is added or removed.

## Model, architecture, and documentation effects

- Domain model and glossary: not affected (`domain-model-changes.md`).
- `openspec/specs/suite-foundation/architecture/`: new record ADR-suite-019 (`architectural-decisions.md`).
- `openspec/specs/suite-foundation/architecture/implementation-map.md`, "Contract revision": the list of revisions and one sentence on retired values.
- `contracts/README.md`: the list of Authoring-owned revisions gains "Image reference retirement".
- `apps/lecturer-app/app/authoring/diagnostic_text.py`: texts that name the replacement.
- `todo.md`: no entry covers this change; nothing to update.

## Slide reference impact

- `openspec/changes/retire-image-text-fields/specs/authoring-ribbons/spec.md` no-impact — The delta changes the Slide background control and its help; Outline references and presentation eligibility are unchanged.
- `openspec/changes/retire-image-text-fields/specs/presentation-contents/spec.md` no-impact — The delta retires the image of a placed Contents block; placement, membership and suppression, which decide each Chapter-start reference, are unchanged.
- `openspec/changes/retire-image-text-fields/specs/suite-foundation/spec.md` no-impact — The delta limits the Slide background field to a colour; the numbering of Slide references and presentation eligibility keep their requirements.
- `apps/lecturer-app/app/contracts/image-reference-retirement-authoring-extension.json` no-impact — The extension retires two image fields of Contents and revises the help of the Slide background; none of them decides presentation eligibility.
- `apps/lecturer-app/app/contracts/manifest.json` no-impact — The manifest only adds the checksum and order of the extension of this change; the fields that decide Slide references and presentation eligibility keep their definitions.
- `apps/lecturer-plugin/config/authoring-scope.js` no-impact — Two image fields of Contents are retired; they take no part in Slide references or presentation eligibility.
- `apps/lecturer-plugin/config/design-schema.js` no-impact — Only the help of the Slide background changes; Slide references and presentation eligibility are unchanged.
- `apps/lecturer-plugin/src/main.js` no-impact — Values of retired fields leave the edited values and stay in the notice; the presentation of Slide references is unchanged.
- `apps/lecturer-plugin/src/outline-controls.js` no-impact — The notice for retired values is derived from the stored values; the Outline keeps its Slide reference labels.
- `apps/lecturer-plugin/src/outline-fields.js` no-impact — Values of retired fields leave the edited values; the Slide reference context reads its own fields as before.
- `apps/lecturer-app/app/authoring/contents.py` no-impact — Contents lists lose their image; their entries, membership and suppression, and so each Chapter-start reference, are unchanged.
- `apps/lecturer-app/app/authoring/resolver.py` no-impact — The activation rule for the two retired image settings is removed; presentation eligibility is unchanged.
- `apps/lecturer-app/app/logseq/target_snapshot.py` no-impact — Files named by retired image values are no longer captured; the planned Slides and each Slide reference are unchanged.

## arc42 impact

- `openspec/system-architecture/`: a handbook page for ADR-suite-019 and its entries in the decision index and the summary, delivered with the record at integration.
- No view changes: the contract, the snapshot and the renderers keep their structure.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Author who wants a picture beside a contents list | `user-doc/presentation-contents.md`: describes placed Contents blocks; says that the Chapter overview image is retired | Add: an image beside, above or below the list is an image block in the Slide's layout; behind the list it is a Block background; the two fields are retired. One worked example. |
| Author whose Slides lost a background | `user-doc/README.md`, the passage on the Slide tab and its background | Update: the field takes a colour; an image or video is a Slide background block; how to move an existing image; where the warning leads. |
| Author who sees the retired-values notice | The unit on retired values, if `refine-content-ribbons` adds one | Review: name the three fields there; add nothing if the unit is general. |
| Reader of the demo | `user-doc/demo.md` | Review the passages on the three contents Slides against the changed Demo graph. |
