# Design: retire-image-text-fields

## Approach and decisions

The change uses the retirement that the contract already has. A revision marks two fields as retired; the authoring boundary then reports their stored values and drops them without new code. For the Slide background, whose field stays, the boundary gains one check: a value that is not a colour is reported and dropped in the same place. Everything behind the boundary that read image addresses from these fields is removed. The Demo graph moves to the block-based ways and proves them.

### Contract revision

New file `apps/lecturer-app/app/contracts/image-reference-retirement-authoring-extension.json`, registered last in `manifest.json`, with `reviseFields` for three records:

| Field | Revision |
| --- | --- |
| `contents_image` | Status `retired`. |
| `contents_image_position` | Status `retired`. |
| `slide_background` | Help as the modified ribbon requirement states. Key, path, target, type, allowed types and the field's name "Slide background" unchanged. |

- The plugin marks the two fields as it marks the other retired fields (`deprecated` in the schema definition, which the projection turns into the status `retired`), changes the help of `slide_background`, raises the schema version and exports the projection with `npm run schema:export`.
- `npm run contracts:check` compares the final state of the three records with the projection.
- No validator is added to `slide_background` in the contract. The colour rule is applied by Publishing and by the ribbon's control; the record states it in its help.

### Publishing

| Place | Change |
| --- | --- |
| `app/authoring/native_adapter.py` | After reading `slide_background`, test the value with the colour parser of `app/authoring/styling.py`. A value that is not a colour is left out of the settings and reported as `NativeDiagnostic('RETIRED_VALUE', <slide uuid>, 'warning', 'slide_background')`. The two retired fields yield `RETIRED_INPUT` by the existing rule. |
| `app/authoring/boundary.py` | `RETIRED_VALUE` joins the codes that carry a field key. |
| `app/authoring/diagnostic_text.py` | Texts by code and field key, in `FIELD_MESSAGES`: for `contents_image` and `contents_image_position` the advice "place an image block next to the Contents block, or give the Contents block a Block background"; for `RETIRED_VALUE` of `slide_background` the advice "add a block with the image, and give it the type Slide background". Other retired fields keep the general text. |
| `app/logseq/assets.py` | `contents_image` and `slide_background` leave the list of fields whose values are read as addresses. `bibliography_style_custom` stays. |
| `app/renderer/presentation.py` | The Slide background is a colour; the asset lookup and the failure `SNAPSHOT_BACKGROUND_ASSET_REQUIRED` for this field are removed. |
| `app/authoring/contents.py`, `app/renderer/generated.py`, `app/renderer/resources/native.css` | The members `image` and `imagePosition` of a placed contents model, their five arrangements and their styles are removed. |
| `app/authoring/resolver.py` | The special case for `contents.image` and `contents.imagePosition` is removed. |
| `app/authoring/planner.py`, `app/renderer/block_renderer.py` | No change: a Contents block already owns a Block background, and the background layer already wraps the rendered lists. Slice 1 established this; a native and a browser test now prove it. |

Because the dropped value never reaches the settings, the existing rule against two background providers on one Slide does not see it. A Slide with a stored address and a Slide background block therefore shows the block's media.

### Plugin

- The two retired fields disappear from tabs, search and summaries by the existing rule for the status `retired`; their stored values appear in the notice for retired values.
- `src/ribbon-model.js`: the Slide background keeps its text input, as Block background does, with the short label "Background color". The input accepts colours only and shows no value while a stored value is not a colour.
- The notice gains one source: a stored `slide_background` that the plugin's colour test (`isColor`) rejects. The outline editor now derives the notice from the stored values each time it draws, so that the notice disappears as soon as a colour replaces the value. The plugin's test accepts what the control can produce and what the app's parser accepts; `tests` hold a shared list of example values for both sides.

### Demo graph

| File | Change |
| --- | --- |
| `demo/graph/tour/01-what-it-is.yaml` | The contents Slide becomes a Columns layout with the lectern image as a block before the Contents block, in the Presentation only, as before. |
| `demo/graph/tour/09-contents-sources.yaml` | "right": Columns layout with the portrait after the Contents block, in both outputs. "background": a Block background child with the paper image and an opacity. |
| `demo/graph/exclusions.yaml` | The two exclusions under `contents_image_position` are removed. |
| Demo documentation and tracked demo outputs | Updated as `npm run demo:check` requires. |

### Established during Apply

- The plugin already has the retired-values notice, in the outline editor and in the Lecturer panel.
- `RETIRED_VALUE` is raised in the native adapter, where the Slide's uuid and the field key are both at hand.
- The browser test of the five retired positions (`generated-layouts.spec.mjs`) is removed with its subject. `presentation-templates.spec.mjs` gains a test of the two block-based ways.

## Hexagonal realization

### Edit publication (Authoring)

- Driving adapter and entry point: the ribbon of the Lecturer plugin.
- Implementation: status of two fields, label, help and control of one, one more source for the notice.
- Outbound contract: the authoring projection; three revised records.
- Verification: the plugin's unit tests and compiled ribbon harness.

### Capture snapshot, Plan output and Publish generation (Publishing)

- Driving adapters and application entry points: unchanged.
- Domain rule: "is this value a colour" already exists in `app/authoring/styling.py`; the authoring boundary applies it to one field.
- Application implementation: the table under "Publishing".
- Outbound ports: none added. The remote-file adapter is called for fewer fields.
- Source dependency direction: `app.authoring.native_adapter` imports `app.authoring.styling`, inside one package. `app.logseq.assets` loses two field names and gains no import. `npm run test:architecture` proves that no edge was added.
- Representative runtime and failure flow: `check` captures a Publication in which Slide 12 stores `../assets/hall.jpg` as its Slide background. The asset reader does not look for the file. The native adapter finds that the value is not a colour, leaves it out and records `RETIRED_VALUE` for `slide_background` at Slide 12. Planning continues; the result lists the warning with the Slide's location, and nothing fails although the file was deleted long ago.
- Verification locations and commands: see "Verification strategy".

## Delivery slices and risks

1. **Foundation.** Protected snapshot; establish whether a Block background under a Contents block renders, and whether the plugin has the retired-values notice.
2. **Publishing.** Contract revision, boundary check, warnings and texts, removal of the address reading and of the image arrangements, Block background on a Contents block. Result: the scenarios of `presentation-contents` and `suite-foundation` hold.
3. **Demo graph.** The three Slides and the exclusion list. Result: `npm run demo:check` passes and the demo shows the block-based ways.
4. **Plugin.** Status, label, control, notice.
5. **Documentation.**

Slice 3 follows slice 2 directly, because the coverage test fails as soon as the fields are retired and still used.

Risks:
- **Existing decks lose backgrounds and contents images.** Stated in the proposal as the main cost. `check` lists every case before an author generates anything.
- **A colour form the test rejects.** A colour that works today and is not recognised would be reported as retired. The colour test is the parser the renderer already uses for this field, so the accepted set does not change.
- **Removed styles are used by a local Template.** A template copy may style `pub-toc-image`. The classes disappear from the output; such rules become unused and do no harm.
- **Rollback.** The contract revision stays (ADR-suite-011). Restoring the behaviour would need a further revision that sets the status back; the removed code would return from version control.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| `specs/presentation-contents/spec.md` of this change | Merge one added requirement | `openspec/specs/presentation-contents/spec.md` | Integration only |
| "Retire the chapter overview inputs" (from `refine-content-ribbons`) | Remove the words "placed Contents blocks with their own image," from its last sentence, with that change's owner | `openspec/specs/presentation-contents/spec.md` | Read both requirements together; integration only |
| `specs/suite-foundation/spec.md` of this change | Merge one added requirement | `openspec/specs/suite-foundation/spec.md` | Integration only |
| `specs/authoring-ribbons/spec.md` of this change | Replace "Explain constrained input and background setup"; merge one added requirement | `openspec/specs/authoring-ribbons/spec.md` | After `refine-content-ribbons` is merged, because the added requirement refers to its notice; integration only |
| `architectural-decisions/ADR-suite-019.md` | Publish the accepted record | `openspec/specs/suite-foundation/architecture/ADR-suite-019.md`; handbook page `openspec/system-architecture/adr-suite-019.md`; entries in `openspec/system-architecture/architectural-decisions.md` and `SUMMARY.md` | Status Accepted (2026-12-14) is kept; number still free; integration only |
| Implementation map, "Contract revision" | Append: "A stored value that a revision has retired, or a retired form of a value, is reported at the authoring boundary (`RETIRED_INPUT`, `RETIRED_CHOICE`, `RETIRED_VALUE`) and never reaches the settings." | `openspec/specs/suite-foundation/architecture/implementation-map.md` | Symbols exist as named; integration only |
| `contracts/README.md` | Add "Image reference retirement" to the Authoring-owned revisions | The same file | Apply; `npm run contracts:check` |
| `user-doc/presentation-contents.md`, `user-doc/README.md`, `user-doc/demo.md` | See "User documentation plan" | The same files | Apply; `docs-check.py` |

No model or glossary file is mapped.

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Retired Contents fields: no image, two warnings with their advice, values untouched | Native tests in the present contents test files, through real snapshot decoding, planning and both renderers | Real application path |
| No lookup and no download for the three cases | Native test of the asset reader with a file-system double and a remote double that fail when called; the scenario with a web address and no network | The doubles prove that no call is made |
| Slide background: colour kept, address dropped with one warning, missing file does not fail, block plus stored address shows the block | Native tests, new `apps/lecturer-app/tests/native/test_slide_background_color.py` | Real boundary, planner and `PresentationRenderer` |
| `check` lists the warnings with locations | `tests/native/test_slide_background_color.py`: three Slides yield three located warnings in the report that `check` prints; the printing is covered by `tests/native/test_cli_check.py` | Real planning; the command-line adapter with a planner double |
| Picture beside the list; picture behind the list | Browser test in the present contents spec of `tests/e2e/production-specs/`: bounding boxes of image and list in a Columns Slide; the background layer behind the list with its opacity | Real Template and runtime in Chromium |
| Contract revision | `npm run contracts:check`; the app's contract tests for the three final records | Packaged revision against the plugin's projection |
| Demo graph | `npm run demo:check`, including the coverage test and its check for outdated exclusions | Real demo source and generation |
| Ribbon: fields not offered, colour control, notice for a stored address, explicit replacement, nothing written on opening | The plugin's unit tests (`npm test`) and compiled ribbon harness (`npm run test:ribbon`) | Real ribbon code against the harness's graph double |
| Same colour test on both sides | One shared list of example values, read by a plugin test and a native test | Guards against the two tests drifting apart |
| Existing behaviour | The present background, contents, Template and fitting tests | Expectations change only where a test used a retired field; each such test is rewritten to the block form or to the warning |
| Source dependencies | `npm run test:architecture` | No new edge |
| Documentation | `./scripts/book.sh build`, `docs-check.py --source-only`, `docs-check.py`; whole-page reading | Links and rendering |

Not covered: the lecturer's own graphs. Before the change is closed, the lecturer runs `check` on them and reads the list of warnings.

## arc42 views

No view changes. The handbook gains the page for ADR-suite-019 at integration (`impact.md`, "arc42 impact").

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Author who wants a picture with a contents list | `user-doc/presentation-contents.md` | Add a unit with the two ways and one example each, taken from the Demo graph; state that the two fields are retired and what the warning says | The examples are the Demo graph's Slides |
| Author whose Slides lost a background | `user-doc/README.md`, the Slide tab passage | Update to "a colour"; add the three steps to move an image into a Slide background block and to remove the stored value in Logseq's property editor | Follow the steps once in the ribbon harness or a real graph |
| Author who wants to find all affected Slides | `user-doc/command-line.md` or the passage on diagnostics | One sentence: `check` lists them | Run the command once |
| Reader of the demo | `user-doc/demo.md` | Review the passages on the contents Slides | Read against the generated demo |
