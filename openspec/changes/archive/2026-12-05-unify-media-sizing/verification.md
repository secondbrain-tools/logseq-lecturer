# Verification: Unify media sizing

## Current conclusion

Checked on 2026-12-05 against a dirty working tree based on HEAD `cd1c823`, on top of the applied but not integrated `add-slide-media-autoscale`. All Apply tasks are complete, and their checks pass. The new fields work in the plugin, the contract chain, the HTML renderer, the Fit slide content runtime and the Typst renderer:
- Presentation Media size: Fit to slide, Fill free space, Fixed size, Original size.
- Document Media size: Text width, Original size, Fixed size.
- Media cropping.
- Retirement of the replaced inputs.

Not run:
- The real Logseq read-back. The pinned host still cannot create its test graph, as recorded in `add-slide-media-autoscale`.
- `npm run test:e2e` and `html.spec.mjs`. Both need the real host and a release candidate, and their reviewed-input manifest is already stale on HEAD.

Integrated on 2026-12-05 with the user's authorization, directly after `add-slide-media-autoscale` (archived as `2026-12-05-add-slide-media-autoscale`). See [Integration and closure](#integration-and-closure) and [integration.json](integration.json).

## Checked basis

- **Code:** HEAD `cd1c823eed25828fe2025bf2cda51b7328a8cf3d` plus working-tree edits ([dirty-before.txt](evidence/dirty-before.txt)).
- **Concurrent sessions:** two other sessions edited the same checkout during Apply, under the change `polish-publisher-panel` and a Markdown table template change. Their files were not touched and are not declared in this change's migration entries: `apps/logseq-plugin/src/{api,async,defaults-ui,main,report}.js`, `src/ui.css`, `index.html`, four plugin tests, `tables.css`, the builtin manifest, template CSS and parts of `user-doc/README.md`. They rebuilt `dist/` at 12:27 after this change's config edits, so the bundle contains both.
- **Environment:** Linux 6.8, Node 24.15.0, CPython 3.13 (`apps/publisher/.venv`), Typst 0.15.0, Chromium 1228 via `PUBLISHER_TEST_CHROMIUM` / `CHROMIUM_PATH`, and Firefox 161 over WebDriver BiDi.
- **Contract revision:** schema version 18, `media-sizing-authoring-extension.json` (4 added fields, 9 revised fields), `app-component-authoring-extension.json` type properties (+4 keys), and producer projections regenerated with `npm run schema:export`.

## Results

| Behavior / boundary / mapped target | Command or review method | Actual result | Evidence |
| --- | --- | --- | --- |
| Field set, defaults, activation, retirement | Plugin `node --test tests/*.test.js` | Passed, 536 tests, including the media-size contract, relevance and cropping-activation test and the column-placement test | — |
| Contextual menu per size | `node tests/slide-context-ui-smoke.mjs` | Passed: sizes, preferred height and maximum height visible; width, cropping and retired fields hidden; Fixed size swaps in width and height; cropping appears with both dimensions and its new labels | — |
| Other UI smokes | `ribbon-details`, `ribbon`, `inline-save`, `outline-performance`, `setup` smokes | Passed. `ribbon-layout-ui-smoke` and `design-authoring-ui-smoke` fail identically on a clean HEAD worktree (`'Always (default)' !== 'Always'`; table views `0 !== 9`). Both are pre-existing, so the edited preferred-height part of the latter is not reached | — |
| Real Logseq read-back | Plugin e2e `slide-context-formatting.spec.mjs` | Not run: host failure, as before | — |
| Contract revisions | `pytest tests/native/test_contract_revisions.py` | Passed, 13 tests: retire, retire choice, relabel, reordered `allowedTypes`, forbidden identity and scope changes (7 cases), removed choice, unknown or same-layer field, duplicate, packaged chain | — |
| Contract check | `npm run contracts:check` | Passed. It now compares the final state of every added or revised field with the producer | — |
| Retired inputs | `test_native_adapter.py::test_media_inputs_replaced_by_media_size_are_retired` | Passed: one `RETIRED_INPUT` warning per value, no field, the stored value unchanged | — |
| HTML size attributes and validation | `pytest tests/native/test_media_sizing.py` (HTML part) | Passed: default Fit to slide with the preferred-height variable, the Fill and Fit attributes, Fixed and Original styles, cropping only for a complete frame, dimensions ignored unless Fixed, video, per-block values, five invalid-value codes, the Document unaffected, resolver settings | — |
| Document sizes | Same file, compiled with Typst 0.15 to SVG on a 160 mm × 240 mm body | Passed: 350×572 at Text width → 120 mm high, 73.4 mm wide; 2000×1000 → 160 × 80 mm; maximum height `60mm` and `25%` → 60 mm; Original 3000×1000 → 160 mm wide; Fixed width 60 mm → 60 × 45 mm; cropping only for a complete frame; invalid size and maximum height rejected | — |
| Distribution with maxima | `node --test tests/content_fit.test.cjs` | Passed, 15 tests, including maxima and 500 random cases (minimums, maxima, conservation, idempotence) | — |
| Fitting in a real browser | `playwright test --config production.config.mjs content-fit.spec.mjs preview-status.spec.mjs` | Passed, 11 tests. The new test covers a portrait beside text (281×500, scale 1, full group width), the growth stop at column width, Original size, left alignment and no scroll containers | — |
| Negative control | `maximumHeight` forced to return Infinity | 2 tests failed (*Columns converge…*, *Media size keeps frames proportional…*); the file was restored and compared with `cmp` | — |
| Firefox | WebDriver BiDi probe on the regenerated fixture at 1280×720 | Portrait beside text 281×500 at scale 1; growth stop 776×437 (ratio 1.776 of 1.778); left gap 0 px; no scrollable element. A first run used a fixture that still held the negative-control runtime and showed 776×753; after regenerating the fixture the result above was obtained | — |
| Regenerated real deck (task 5.4) | The user regenerated *Command Line Agents* on 2026-12-05 at 14:21 with Fill free space on Slide 18. Measured from `file://` in Chromium 1228 at 1280×720 with the scratchpad measuring script, compared with [before.json](evidence/before.json) | Passed. The export carries `data-pub-media-size` (6 × fit, 1 × fill) and no `data-pub-autoscale`. No slide has a scroll container. Slide 20 *Ralph Wiggum Loop*: 306×500, scale 1 (spec scenario). Slide 18: 567×714 with Fill free space, scale 1 (spec scenario). Slide 6: 772×428 at scale 1 (before 757×420 at 0.976). Slides 10, 13 and 14 now stay at scale 1, because their media start at the preferred height and shrink first; Slide 3 shows its picture at 500×500 instead of a 1568 px wide frame. Slide 15 has no media and changes from 0.61 to 0.641. Slide 22 has no media: its 871 px code block is now shown whole at scale 0.813, whereas the older generation-1 export cut it to a 703 px box with inner scrolling. This follows the *Fit slide content* rule without scroll containers and does not come from media sizing. Images and SVG diagrams use the same default alignment, Center | [after.json](evidence/after.json), [Slide 6](evidence/after-slide6.png), [Slide 18](evidence/after-slide18.png), [Slide 20](evidence/after-slide20.png) |
| Full Python suite | `pytest tests` | 600 passed. The failure in `test_slide_context_formatting.py` came from the retired `media_width` and was fixed by using Fixed size; that file then passed (31 tests) | — |
| Qualification | `proof_templates.py --template suite-default`, sealed as `media-sizing-a9ff9ed830e76da4.json` (sealing rule of `vendor_qualifications.py`; earlier receipts kept) | Passed, 12 cases; the neutral-theme capability tests pass with it | [template proof](evidence/template-qualification/) |
| Gates | `npm run check`, `npm run test:architecture`, `npx --no-install openspec validate --all --strict` (18 items), `./scripts/book.sh build`, `docs-check.py --source-only` and `docs-check.py` | Passed | — |
| Migration ledger | `npm run migration:check` | Fails only on the other sessions' files listed above. This change declared its files, including four whose entries were missing or stale until integration (`presentation-document-options.md`, both native e2e seeds and `html.spec.mjs`), and the four imported OpenSpec files changed by integration. `user-doc/README.md` is left for the last editor, because both changes edit it | — |

## Apply revisions

- **Contract operation.** ADR-suite-011 now names one operation, `reviseFields`, with complete records, instead of three. Retirement, choice retirement and relabelling are expressed through it. `allowedTypes` may be reordered but not changed. The decision itself is unchanged.
- **Cropping visibility.** The activation language supports `exists`, so cropping is active only for a complete Fixed size frame of the same output. The spec states this stricter rule again.
- **Default preferred height.** It is declared in `resources/native.css` instead of the Suite Default theme copies, and the Document default is declared in the Typst renderer. No CSS `aspect-ratio` is needed. See the design's notes.
- **Ribbon layout.** Media fields use Presentation, Shared and Document columns like the Layout tab, instead of collapsed size details.

## Semantic and boundary review

- No new imports cross context boundaries. The plugin changes stay in config, model and presentation. `app.contracts.extensions` has no renderer dependency. The renderers read `node.settings` only. `test:architecture` and `scripts/architecture.py` pass with their existing negative controls.
- The terms *Media size*, *Preferred media height*, *Media cropping* and *Fit slide content* are used consistently in the specs, code comments, tests and the user guide. The draft definitions are in [companions/model-and-glossary.md](companions/model-and-glossary.md).
- Animated diagrams have no intrinsic ratio. Their wrapper spans the column at the preferred height, and Fit slide content may change that height without a column maximum.

## Documentation review

The whole *Format content inside a Slide*, *Preview and troubleshooting* and *Updates* sections of `user-doc/README.md` were read in their current state, including the other session's edits. The subsection *Fit images on full slides* was replaced by *Size images and other media*. The Preview link points to the new anchor, and *Updates* names the retired inputs. Labels follow the placement test and the smoke test (**Presentation**, **Shared**, **Document**, **Size**, **Preferred height**, **Minimum height**, **Maximum height**, **Width**, **Height**, **Cropping**, **Show whole image**, **Fill frame and crop edges**). They are not yet confirmed in the real host. Two rows of `apps/publisher/docs/presentation-document-options.md` and `contracts/README.md` were updated. The book build and link checks pass.

## Apply write-boundary review

`openspec/specs/**`, `openspec/system-architecture/**` and `openspec/catalog.json` are byte-identical to the Apply start snapshot ([before](evidence/protected-before.sha256), [after](evidence/protected-after.sha256)). The maintained model, glossary, implementation map and ADR files were not edited; their drafts are in `companions/` and `architectural-decisions/`.

## Integration and closure

Integrated on 2026-12-05 after the user authorized the integration of `add-slide-media-autoscale` and then this change. The protected tree was clean in git and was snapshotted before the first write.

- **Requirements.** The ADDED `media-sizing` delta became the new main spec `openspec/specs/media-sizing/spec.md`; its Purpose links to the published model instead of `domain-model-changes.md`. The `slide-content-fitting` delta was merged by hand into the main spec published minutes earlier: *Select media autoscale for presentation media* was removed, and the two MODIFIED requirements replaced their blocks. The Purpose sentence that linked to *Media autoscale* now names the Presentation Media size and `media-sizing`. The native archive validation rejected the delta before this merge, because its MODIFIED block intentionally drops the *Off* and *Fill space* scenarios and the CLI has no scenario-removal operation. After the merge, strict validation passes and the change is archived on the skip-sync path.
- **Model and glossary.** In the Publishing section of `openspec/specs/suite-foundation/domain-model.md`, *Media autoscale* was replaced by *Media size*, *Preferred media height* and *Media cropping*, and *Fit slide content* received the revised paragraph. Two published deviations from the draft: *Fit slide content* keeps its unchanged closing sentences on the outcome and the owning specification, and *Preferred media height* names the declared 500 px default that a template can override, matching the Apply revision that moved it from the Suite Default theme to `native.css`. The glossary lost the *Media autoscale* row and gained the three new rows.
- **Implementation map.** *Fit slide content and Media autoscale* was replaced by *Fit slide content and Media size*. The draft's phrase "the rest of the process is unchanged" was replaced by the still-valid runtime trigger, `fitSlide` and Preview rows from the earlier section, so no binding was lost. Code paths are written in backticks, as elsewhere in the map. All named symbols were checked to exist.
- **ADR-suite-011.** Published as `openspec/specs/suite-foundation/architecture/ADR-suite-011.md` with status Accepted, with an include stub `openspec/system-architecture/adr-suite-011.md`, an index entry and a handbook navigation entry. Its References section cites the decisions in prose, like ADR-suite-009 and ADR-suite-010, because links into a change folder would break after the archive move.
- **Catalog.** `media-sizing` was registered (depends on `suite-foundation`; contracts README and extension; ADR-suite-001 and ADR-suite-011). `slide-content-fitting` now also depends on `media-sizing`. ADR-suite-011 was added to `suite-foundation`'s decisions. Each write used a preview hash.
- **Dependent references.** `contracts/README.md` links the published ADR instead of the change folder. No current user or handbook page referred to *Media autoscale*. The extension order (`slide-media-autoscale` then `media-sizing`, schemaVersion 18) has no competitor among the active changes.
- **Checks.** `openspec validate --all --strict --no-interactive` (19 items), `ddd.py check` (13 owners, no unlisted main spec), `check.py` (10 ADRs), `npm run contracts:check`, the book build and `docs-check.py` (rendered links and anchors, including the new glossary and ADR anchors) passed. A term search over the maintained specs, model, glossary, map, user guide and contracts finds *Media autoscale* only in the `media-sizing` retirement requirement and in the name of the earlier extension layer listed in `contracts/README.md`, which stays in the extension chain.

## Remaining limitations

- The real Logseq read-back is open.
- Existing Autoscale values are ignored after an export. On the real deck the author set **Fill free space** again on Slide 18.
- Images stored as `natural` show *Natural (retired)* only while selected; Publisher ignores the value with `RETIRED_CHOICE`.
- `migration:check` stays red until the concurrent sessions declare their files.
- `docs/migration/current-qualification/candidate.json` still describes the earlier release candidate. A new candidate is release work and is not part of this integration.
- The unchanged scenario *Returning to a Slide* in `slide-content-fitting` still speaks of an "autoscaled Slide". It means a fitted Slide; the wording was not changed, because the requirement had no delta.
- The Document maximum height has no template-level override yet.
