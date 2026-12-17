# Verification: Native App Components

## Integration review and acceptance on 2026-11-24

The maintainer approved ADR-interactive-app-components-001. The accepted record,
owned model definitions, implementation bindings and glossary are published.
The approved producer projections match the exact reviewed App Component
candidate digests. The versioned browser interface is maintained in the
Publisher catalog guide. The contract index links it alongside the frozen
capability and materialization contract, whose vectors remain reproducible.
The native editing and export evidence below covers isolated examples. It
does not assert migration of the maintainer's live Logseq publication.

Integration checks passed for strict OpenSpec validation, both rendered books,
the dependency graph and its negative controls, all 68 public catalog files,
the migration ledger, approved producer projections and the archived contract
freeze with its 24 shared vectors.

The focused Publisher run passed 35 tests. The two large-resource Preview
cases could not open loopback sockets in the sandbox. Both passed when rerun
with local loopback access.

## Apply conclusion

Both local App Presets produced committed native Reveal presentations with
authored app placements. The application uses the existing Publisher deck.
The initial Architecture interaction, repeated placements, static fallback,
and isolated app startup failure were exercised. The inference-dependent
components were exercised with the model-unavailable fixture. With the local
model and tokenizer available, the LLM Explainer also tokenized the initial
prompt and produced ONNX logits on the opening Slide before any interactive
host mounted. Architecture and Model Parameters observed updates to the
same model metrics in the shared deck state.

The native Presentation export captured and committed the local 624 MiB
LLM model as an immutable cache object. In the captured-row fixture, the
exported file matched the manifest's size and SHA-256. The author's live
LLM Grundlagen publication was outside the fixture.

The Logseq outline and inspector now edit artifact lists as individual IDs,
suggest App IDs from saved graph composition, and show the readable component
name as the primary title. The **Document fallback** cue identifies the static
child content and explains output-specific visibility. The existing storage
and export semantics apply.

The current Architecture layout passed committed Esslingen Reveal checks at
1151 × 642 and 1440 × 1000. The lower frame edge is visible before and after
interaction. The Transformer details are centered under the full stack, and
the stack keeps the same position and size. The Head details are centered
under the Head card.

The Feed-Forward WebGL canvas is visible in Firefox using the corrected
app stylesheet. The 640 CSS pixel scene fits the current Esslingen slide
at both tested viewport sizes.

The default LLM Explainer prompt produced shared embeddings, attention,
layer coordinates, and next-word predictions before any component mounted.
The four affected views showed the prepared results on first open.

Integration evidence follows.

## Integration review on 2026-11-24

This entry records the earlier requirements-only integration.

Strict OpenSpec validation passed.

## Evidence from 2026-11-23

- The Chromium production spec served native committed closures from a
  captured Logseq fixture with all ten LLM and five ANN component IDs. It
  exercised the Architecture popup and revisit, the LLM parameter panel,
  missing-inference fallback, independent ANN tab state, focus handling,
  and continued navigation when the LLM entry failed to load.
- The NativeProcessor fixture verified a node-specific diagnostic and a
  stable committed generation when the selected App Preset omitted the app.
  The captured-entry tests rejected an absent module in NativeProcessor and
  a resource assigned to another owner during staging.
  The Document-only export compiled with authored fallback content, omitted
  the placement without fallback, and contained no LLM app resources.
- Both Tk App Preset selections were exercised with the real export flow
  in an isolated virtual display. The Esslingen Presentation Theme remained
  selected in both exports. This supplies the real-app mount evidence for
  the separate local catalog acceptance item.
- A Publisher wheel was built in a disposable copy and unpacked into an
  isolated import path. The installed Python module and its packaged
  resources generated both presentations with the local catalog. The
  candidate wheel SHA-256 is
  `0f4dd41d33bf6293aa1500ecd1ccf1ce70645b607aea317ad461aea23d80b336`.
- The first official Logseq 2.0.2 check used an empty disposable graph.
  Setup preview listed the new type and fields. Full installation timed out
  while writing the wider schema. The installer regression tests covered
  complete installation and verification. The scoped Logseq test passed
  with the rebuilt extension. It saved both IDs through the native outline
  controls, reloaded them from the graph, and verified the fallback child.
- The suite-default proof executed 12 cases with the real HTML renderer and
  Typst compiler. A Poppler metadata warning occurred during extraction,
  while output and text checks passed. The fresh receipt is
  `native-app-components-401ebf3ee77277a2.json`. Prior receipts were retained.
- The actual Python and JavaScript dependency graph checks passed with
  their forbidden-import controls. The frozen contract checks passed with
  24 shared vectors. The producer contract check matched the candidate
  projection hashes and runtime fields. Both books were built with cached
  mdBook tools and their source, rendered links, and anchors were checked.
- The protected specs, maintained model, glossary, decision index, and
  catalog were compared with their pre-Apply hashes. App and feature
  companions remain in the change. Integration and the user's graph
  migration are pending separately.

## Commands

- `UV_OFFLINE=1 npm test` exited successfully with 483 plugin tests, 474
  Publisher tests with 25 subtests, and the suite checks. The separate
  missing-entry regression also passed.
- `npm run contracts:check`, `npm run test:architecture`,
  `npm run migration:check`, and strict OpenSpec validation passed.
- `npm --prefix apps/publisher/tests/e2e test -- --config production.config.mjs app-components.spec.mjs`
  passed with all declared components and a forced app-entry startup failure.
- `npm --prefix apps/logseq-plugin/tests/e2e test -- app-component.spec.mjs`
  passed in the isolated Logseq 2.0.2 virtual display.
- `sh scripts/book.sh build --no-install` and both modes of the schema
  documentation check passed with the locally cached toolchain.

## Evidence from 2026-11-24

- The compiled Chromium layout fixture exercised list edits and ordered
  persistence, rejected invalid and duplicate additions, and distinguished
  explicit empty from inheritance. It exercised the local App ID suggestion,
  the referenced Design Profile suggestion, explicit empty suppression, and
  a manually typed ID in the guarded editor. Both surfaces showed
  **App Component · Slide architecture** with the exact Component ID still
  present. The rendered list and headings were inspected in both editor surfaces.
- The 493 Logseq plugin unit tests passed, including the artifact list and
  suggestion precedence tests. The full Chromium ribbon smoke suite passed
  through its six compiled UI fixtures. The dependency graph, negative controls,
  candidate producer projection check, migration checksum check, and source
  and rendered book checks passed.
- The plugin was rebuilt as `eaab4b7470d577a5`. The bundle verifier checked
  the compiled bytes and all 70 build inputs. This refinement was tested
  with the compiled SDK fixture and did not require a new schema revision.

### Document fallback cue

- The compiled Chromium layout fixture verified the cue in the outline and
  inspector. It checked placement before the native child area, relocation
  on collapse and expansion, and removal after a type change. The outline
  and narrow inspector renders were inspected.
- All five native App Component tests passed. The combined fixture compiled
  a PDF and checked the output sources. The Document-only child was present
  in the Document source and absent from Reveal, the Reveal host remained,
  and the Always child was present in both sources.
- The 67 targeted plugin tests, dependency checks and negative controls,
  candidate projection check, migration check, and source and rendered book
  checks passed. The rebuilt plugin passed bundle verification as
  `76010358fa56ee6f` with 70 checked build inputs. The protected baseline
  snapshot still matches.

### App Component title hierarchy

- The compiled Chromium layout fixture verified the primary name, plug
  glyph, secondary label, and exact ID in the outline and inspector. It
  exercised a long name in the narrow outline and inspector. Both titles
  wrapped within their bounds. The light and dark captures were inspected.
- The 67 targeted plugin tests, architecture and candidate projection
  checks, migration check, and source and rendered book checks passed.
  Bundle verification passed for build `f45f53d4e7a45b06` with 70 checked
  build inputs. The protected baseline snapshot still matches.


### Architecture diagram layout

- The production Playwright spec regenerated both local presets on Linux and
  served their committed presentations to Chromium. At both viewport sizes it
  checked lower-frame clearance, separation of Head and Output, panel bounds
  and alignment, and unchanged Transformer stack bounds. It also checked
  keyboard activation and Escape, then revisited the original placement and
  verified retained state. Screenshots of the Esslingen fixture were reviewed.
- The checkout contains a local ONNX model that makes an unfiltered fixture
  exceed the resource snapshot budget. The fixture now stages the LLM app
  without local inference downloads, which makes its model-unavailable
  assertion reproducible and leaves the local files in place. This run did
  not exercise inference or the author's LLM Grundlagen publication.
- The five focused native App Component tests passed. The source, build,
  contract, architecture and documentation source checks passed under
  `npm run check` using the existing Python environment and a writable UV
  cache. `npm run test:architecture` passed including 17 script tests. Strict
  OpenSpec validation passed for all 19 items. The migration record includes
  the two changed app files and passed `npm run migration:check`.
- The full `npm test` run passed the 44 Logseq plugin tests and 460 native
  tests. Five native tests were skipped. Seven failures and four setup errors
  came from tests requiring local sockets, including one detached Preview
  server. The five affected test files all passed in a separate run with
  loopback access. The full suite was not rerun in that environment.

### Large app resources

- On Linux at checkout HEAD `aa65953` with this Change applied, the
  `app_component_fixture` ran `NativeProcessor.export` with the real local
  LLM app and `hs-esslingen-llm` preset in symlink asset mode. The committed
  `presentation/apps/llm-explainer/models/gpt2_de_attn.onnx` dependency was
  653,694,873 bytes with SHA-256
  `0e2388b49c8bb89837aae78161dd7e055ded4296ef266e7bd36d26d3b91b7d7e`.
  The published file matched that digest. A guard rejected whole-file
  `Path.read_bytes` calls for the model. `/usr/bin/time -v` reported
  120,172 KiB maximum resident memory for the Python process.
- `npm run migration:check` verified 3,872 imported files and 166 reviewed
  changes. The pre-Apply and post-implementation inventory of 50 protected
  paths matched. The Python and JavaScript architecture checks passed,
  including 17 control and script tests. Strict OpenSpec validation passed
  for all 19 items.
- The focused native tests verified copy and cache-link publication, a
  manifest exclusion, changed-only export after same-size replacement with
  restored modification time, the previous Generation's SHA-256, a retained
  copy, Preview byte ranges, and rejection of a source that changed during
  capture. The first combined run passed 70 tests before stopping at a
  template test helper that expected a mutable bundle. The helper was
  adjusted to build its own overlay. The presentation template and watcher
  rerun passed all 20 tests. The isolated materialization and watcher run
  passed 15 tests with one deselected.
- The Template Monitor scanned the actual local model directory and returned
  the same signature on a second poll. On this checkout the initial scan
  took 2.234 seconds and the unchanged poll took 0.003 seconds.
- `npm run check` passed, including the public inventory, producer and
  consumer contract checks, architecture graphs and documentation source
  checks. No rendered book or installed desktop build was required for the
  changed runtime paths.
- The full `npm test` run with loopback access passed all 493 plugin tests,
  475 Publisher tests and 25 subtests. Five Publisher checks failed with the
  original mutable test helper or stale renderer hashes. After updating the
  helper and running `proof_templates.py --template suite-default`, all five
  passed in the 42-test targeted rerun covering neutral templates, presentation
  templates and capability checks. The full suite was run once.
- The proof rendered HTML and compiled a three-page PDF whose expected
  content was verified by Poppler. Poppler reported the existing document
  metadata warning. All 12 cases were packaged in
  [the current receipt](../../../../apps/publisher/app/qualifications/large-app-resources-0b88c6c6472c010c.json).
  Prior receipts remain available.


### Shared app startup

- The Chromium production spec used committed Esslingen LLM and Standard ANN
  decks. It observed LLM startup and one model resource probe on the opening
  Slide with no mounted placements. Architecture and Model Parameters
  displayed the same changed layer count. An injected initialization failure
  ran once, preserved authored fallback, and allowed navigation to continue.
  The Architecture bounds test waits for the Reveal transition before
  recording the collapsed position.
- A separate captured-row Esslingen fixture used the real local German GPT-2
  ONNX model and tokenizer. Publisher Preview returned the model range probe
  and full model from the same captured URL. Chromium had eight initial
  tokens and ONNX logits on the opening Slide before mounting a host.
  The Tokenization view then mounted with the prepared state. This was an
  isolated fixture, not the author's LLM Grundlagen graph.
- The 49 focused native tests passed with local socket access. The earlier
  sandbox-only run passed five App Component tests and the two
  Preview-dependent cases failed to open local sockets. Architecture checks,
  source checks, migration verification, and strict OpenSpec validation passed.


### Feed-forward layout in Firefox

- The current LLM Grundlagen export reproduced a zero-width WebGL canvas
  in Firefox 160.0.1 on Linux. The collapsed hint reported 2,704 pixels of
  scroll height and the native Reveal fit reduced the content scale to
  approximately 0.00000246.
- A temporary local Preview served the same committed presentation and
  runtime with the updated source stylesheet. At 1186 × 1125 and
  1280 × 800, the hint contributed no scroll overflow and the native
  content scale stayed at 1. The WebGL canvas remained fully within the
  slide content area. Its visible height was approximately 449 and 485
  pixels respectively. The committed generation was not changed.
- Source checks, migration verification, strict change validation, and
  protected path comparison passed.


### Initial demo results

- A local Preview of the committed LLM Grundlagen generation served the
  updated app modules with the real German GPT-2 model and tokenizer.
  Chromium observed eight tokens, Attention data, 13 sets of layer
  coordinates, and five next-word predictions on the opening Slide with
  no mounted App Component hosts. Both first-open Plotly views showed all
  eight points. The Attention matrix and five prediction chips were visible,
  and Layer Progression advanced to the next layer. The text remained
  unchanged and the final run reported no app errors. The committed
  generation was left intact.
- The first startup probe found that the letter filter dropped the leading
  punctuation candidates after cutting the ranking to five, leaving no
  results. The browser regression loads the captured prediction module and
  checks that filtering fills the requested count while the unfiltered
  ranking retains its original order. A later probe identified a signal
  cycle in the Layer Progression refresh callback. The final run passed
  after removing that callback's redundant write to shared state.
- The App Component Playwright regression, source checks, migration receipt,
  strict change validation, and architecture checks with 17 script tests
  passed. The protected OpenSpec files matched the pre-Apply inventory.
