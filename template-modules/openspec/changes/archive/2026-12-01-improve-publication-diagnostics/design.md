# Design: Actionable publication diagnostics

## Approach and decisions

Diagnostics stay structured values until they reach a driving adapter. Plan output attaches a Source location derived from the captured Snapshot. A pure message catalog turns code, parameters and location into English text. The Tk GUI and the CLI only render that text. Slide references are computed by a pure function in each deployment from the full outline, and shared vectors keep the Python and JavaScript implementations equivalent. The choice of outline-position numbering over rendered numbers is recorded in [ADR-suite-005](architectural-decisions/ADR-suite-005.md).

## Hexagonal realization

### Slide reference rule (shared)

- **Publishing:**
  - The pure module `apps/publisher/app/authoring/slide_reference.py` provides `number_slides(root, children, is_slide)`. It walks ordered children depth-first, counts Slides, and numbers each node once in a malformed outline. `format_slide_reference` renders `S<n>`.
  - `SnapshotAcquirer._slide_references` in `app/logseq/snapshot.py` calls the rule during Capture snapshot on the full native page outline (`page_outline`), before target filtering. This is necessary because a target snapshot omits branches with an explicit local Visibility for another output. Children are sorted by native `order`, and a Slide is a row whose kinds include `slide`, resolved by `NativeRepository.kinds`.
  - The result is stored in the new `NativeSnapshot.slide_references` field, which defaults to empty. It is not part of the snapshot fingerprint.
- **Authoring:**
  - The pure module `apps/logseq-plugin/src/slide-reference.js` provides `slideReferences(candidates)`, which sorts candidates by their native order paths and returns `null` when the order is ambiguous or missing.
  - `structure-context.js:createFirstSlideResolver` already collected all Slides of a Publication with their order paths. It now delegates sorting to `slideReferences` and returns `reference` next to `firstSlide`. The first-slide behavior is unchanged.
- **Shared vectors:** `contracts/slide-reference-vectors.json` sits at the suite level, beside the contract ownership index. Its cases cover Chapters, a Slide with Visibility Document only, a Title Slide, Contents and Bibliography blocks, nested ordinary content, content outside Slides, the insertion case and an empty Publication. `tests/native/test_slide_reference.py` and `tests/slide-reference.test.js` both run every case. The runtime does not need the file, so there is no packaged copy and no `contracts:check` step.

### Plan output: Source locations and error collection (Publishing)

- **Value types:** `app/authoring/diagnostics.py` defines the frozen `SourceLocation` with these fields: `node_uuid`, `publication_title`, `chapter` (`(number, title)`), `slide` (`(reference, title)`), `relation` (`inside` or `after`), `excerpt`, `field_key` and `field_title`. `Diagnostic` gains `location=None` and `params={}`. Existing positional construction and the `PreflightError` text are unchanged.
- **Locator:** the pure module `app/authoring/source_location.py` provides `SourceLocator(snapshot, kind_of)`.
  - Kind resolution is injected. The boundary passes `NativeAdapter.kind`, so the locator imports no decoder.
  - The locator uses the snapshot's ordered children for the depth-first order and its parent links.
  - Chapter numbers are positions among the snapshot's Chapters.
  - For content outside any Slide, the locator finds the nearest preceding Slide in that order.
  - Excerpts collapse whitespace, remove control and bidirectional-override characters, and are cut at 60 characters.
  - Field titles come from the native property entity title in `snapshot.schema.properties`, with the field key as fallback. This was verified with the real fixture schema.
  - `attach` never raises.
- **Attachment:**
  - `boundary.locate_all` attaches locations to every diagnostic returned or raised by `validate_model`.
  - `NativeProcessor._located` attaches locations to converted target errors and renderer diagnostics, using each prepared target snapshot.
  - `boundary.native_diagnostic` translates normalization notices. It names an unknown attribute by its native property title, or by the ident's local name, in `params.field`, and keeps the ident in `params.attribute`. Retired inputs carry their contract key as `field`.
  - Profile diagnostics from `target_snapshot.py` concern the Design profile outside the Publication outline and keep `location=None`.
- **Error collection:**
  - `TargetPlanner.plan` catches `NativeDataError` at each child boundary of the outline build. A caught error is recorded when its code is not in the explicit `FATAL_PLAN_CODES` set and its node lies inside the failing child's branch. The planner then omits that branch and continues.
  - Fatal codes are cycles, missing parents, depth and node limits, a nested publication, cancellation and snapshot instability. These re-raise.
  - Up to `PLAN_ERROR_LIMIT = 50` errors are kept per target, and the rest are counted.
  - After the outline build, the planner raises `PlanErrors`, so reference and citation stages do not run on an incomplete plan.
  - `validate_model` unpacks `PlanErrors` into diagnostics and adds one `DIAGNOSTICS_TRUNCATED` info diagnostic with the parameter `omitted`.
  - Generation commit behavior is unchanged because `raise_if_errors` still runs before any commit.

### Describe diagnostics (Publishing)

- **Module:** the pure module `app/authoring/diagnostic_text.py` provides:
  - `MESSAGES`: explicit entries, each checked against its raise site;
  - `FAMILIES`: ordered patterns for related codes, such as retired inputs, internal integrity/lifecycle/runtime codes, references, citations, themes, media, tables, backgrounds, app components, invalid values, unsupported features, required values and native read problems;
  - a generic fallback that names the code;
  - `describe`, `format_location`, `view_data`, `location_text`, `support_text` and `summary_line`.
- **Text:** all text is English. Parameters are filled with `format_map`, and a missing parameter becomes `?`. The outcome sentence depends on severity: the output was not generated, or was generated with a fallback.
- **Coverage:** `CatalogCoverageTests` scans every code raised in `app/authoring`, `app/logseq`, `app/renderer` and `app/media` (242 codes) and fails when one falls back to the generic text.

### Report problems in the desktop GUI and CLI (Publishing)

- **GUI panel:** the driving adapter `app/ui/problem_list.py` provides `ProblemList`, shown as a **Problems** notebook tab.
  - `ordered_problems` groups the entries by Publication and output, puts errors first, keeps outline order, and hides info entries except truncation notices.
  - The panel shows a summary line, details (Where, Why, What to do, outcome) and an optional Technical details line.
- **Actions:**
  - **Open in Logseq** always copies `((uuid))` and, when a graph name is known, opens `logseq://graph/<name>?block-id=<uuid>`.
  - **Copy location** copies the readable problem text.
  - **Copy for support** copies only identifiers.
- **GUI composition:** `app/gui.py` injects `webbrowser.open`, the Tk clipboard, the installed package version and `UiCalls.logseq_graph_name`. That method derives the graph name from the session's `graph_path` on a best-effort basis. `PresentationApp.generate` shows `PreflightError` reports in the panel and selects its tab. After success, it shows any warnings. The previous raw message path remains for other exceptions.
- **UI calls:** `UiCalls._generate` no longer appends raw notes. It logs one readable line per error.
- **CLI:** `app/cli.py` adds `problems` (`view_data` per error, warning and truncation notice, with the Publication included in the location) to both the success JSON and the failure JSON. The `diagnostics` key now also carries `location` and `params`.

### Show Slide references (Authoring)

- **Model:** `outline-fields.js` stores `$slideReference` next to `$firstSlide` in the outline model of a Slide. The post-save refresh in `outline-controls.js` preserves both.
- **Badge:** `slideReferenceBadge` in `outline-controls.js` renders a `span.lp-slide-reference` with the text `S<n>`, the `aria-label` "Slide reference n" and an explanatory title, in front of the type label of the inline outline controls. The style is in `ribbon-view.js`.
- **No guessing:** the badge is absent when the setting is off, when the element is not a Slide, or when no reference could be established.
- **Recomputation:** references are recomputed per data revision through the existing `outlineReadSnapshot` invalidation. The model signature includes the value, so a reorder re-renders the controls.
- **Setting:** `startup.js` declares the plugin-local setting `showSlideReferences` (default `true`). `main.js` includes it in the defaults and invalidates the outline when it changes. It is not a graph field.

## Source dependencies and composition

- The core modules `slide_reference`, `source_location` and `diagnostic_text` import only `app.authoring` modules and the standard library.
- The adapter `app.logseq.snapshot` imports the core rule.
- The application module `app.authoring.boundary` composes the locator with `NativeAdapter`.
- The composition modules `app.native_processor`, `app.gui`, `app.cli`, `app.ui.ui_calls` and `app.ui.problem_list` use the core text.
- No new entries were added to `architecture-exceptions.json`.
- In JavaScript, `slide-reference.js` is in the pure core set. `structure-context.js`, `outline-fields.js` and `outline-controls.js` consume it.

## Failure handling and compatibility

- **Failure atomicity:** collecting errors does not weaken failure atomicity. The lifecycle failure record still stores only `code` and `message`.
- **Serialized diagnostics:** `DiagnosticReport.to_dict` gains `location` and `params`. Its consumers are the CLI JSON and no other production code. The `generation-job` lifecycle diagnostics are unchanged.
- **Degradation:** a missing location, field title or graph name degrades to less detail and never raises during reporting.
- **Rollback:** reverting the GUI adapter restores the log-based error path, and reverting the planner change restores fail-fast behavior. No stored data changes.

## Publication and reconciliation mapping

| Source or inspected basis | Action | Maintained target | Required check |
| --- | --- | --- | --- |
| Both change-local spec deltas | Merge at integration | `openspec/specs/suite-foundation/spec.md`, `openspec/specs/authoring-ribbons/spec.md` | Review scenarios against implementation and current baseline. |
| `domain-model-changes.md` § Proposed definitions | Publish model definitions | `openspec/specs/suite-foundation/domain-model.md` (Publishing; new Shared section) | Semantic review and anchors. |
| `domain-model-changes.md` § Publication mapping | Add glossary entries | `openspec/system-architecture/glossary.md` | Alphabetical order and links in the rendered book. |
| `companions/implementation-map.md` | Publish bindings | `openspec/specs/suite-foundation/architecture/implementation-map.md`, § Boundaries and composition and new § Diagnostics and Slide references | Modules and symbols exist; architecture scan covers them. |
| `architectural-decisions/ADR-suite-005.md` | Publish record and index entry | `openspec/specs/suite-foundation/architecture/ADR-suite-005.md`, `openspec/system-architecture/adr-suite-005.md`, `openspec/system-architecture/architectural-decisions.md` | Identity collision check against ADR-suite-004 work in progress. |
| `contracts/slide-reference-vectors.json` (delivered in Apply) | Add one ownership sentence | `contracts/README.md` | Link check. |

## Verification strategy

| Behavior or boundary | Concrete check | Scope |
| --- | --- | --- |
| Slide reference rule | `test_slide_reference.py`, `slide-reference.test.js` (vectors, ambiguous order, resolver order) | Pure modules and the real resolver with a fake gateway. |
| References on the full outline | `test_snapshot.py::SlideReferenceSnapshotTests`: a Slide filtered out of the target snapshot keeps S1 and the next Slide is S2. | Real `SnapshotAcquirer` with the native fixture host. |
| Source location and collection | `test_diagnostic_locations.py`: two errors located after S1 and S2; error limit with `DIAGNOSTICS_TRUNCATED`; valid Slides plan; native field title; excerpt sanitizing. | Real `validate_model`, planner and contracts. |
| Catalog | `test_diagnostic_text.py`: spec texts, generic fallback, support text without titles, summary line, coverage of 242 raised codes. | Pure. |
| GUI and CLI | `test_problem_list.py`: real Tk `ProblemList` with injected URL and clipboard fakes, and a `PresentationApp.generate` composition test that selects the Problems tab. `test_cli_problems.py`: failure JSON from `cli.main`. | Real Tk display; CLI without host. |
| Outline badge | `slide-reference.test.js` badge test, plus e2e `tests/e2e/specs/slide-reference.spec.mjs` (badges, insert, move, no graph writes, setting). | Plugin module and isolated Logseq 2.0.2. |
| Architecture | `npm run test:architecture`, with new Python negative controls (tkinter, gateway and UI imports into the three core modules) and JS negative controls for `slide-reference.js`. | Python and JS module graphs. |
| Logseq navigation | e2e spike in `slide-reference.spec.mjs` (deep link delivered to the running host). | Isolated Logseq 2.0.2; OS protocol registration not covered. |

## arc42 views

The building-block and runtime views remain valid. The implementation-map companion adds the bindings above. The glossary and ADR index updates are staged for integration because their targets are unpublished.

## User documentation plan

| Audience and need | Inspected basis | Action and maintained target | Checks |
| --- | --- | --- | --- |
| Authors resolving an export failure | `user-doc/README.md` § Preview and troubleshooting; implemented GUI labels | New subsection *Read and resolve export problems* covering the Problems tab, severity, Source location, the four actions and the CLI `problems` key. The existing paragraph is kept. | Whole-section review; labels match `problem_list.py`; build the books; run `docs-check.py`. |
| Authors navigating Slides | `user-doc/README.md` § Edit publication settings | A paragraph on Slide references, outline-order numbering, the difference from footer numbers, and **Show slide references**. | Labels match `startup.js`; rendered check. |
