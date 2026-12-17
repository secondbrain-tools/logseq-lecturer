# Verification: add-slide-context-formatting

## Current conclusion

The content-only revision is implemented, qualified for the tested isolated authoring/export workflow, and locally integrated after the user clarified continuation of `add-slide-context-formatting`. Apply is **12/13 tasks complete**. Task 4.2 remains open because global strict OpenSpec validation rejects the unrelated `simplify-authoring-ribbons` change, which has no delta. This change validates successfully. Product tests, architecture, contracts/source checks, migration declarations and both rendered books pass. No exception to the global planning check is claimed.

Untagged supported content inside Slides receives a content-derived field set. Plain text, headings and ordinary Table descendants receive no new surface. General Block settings are excluded from contextual display, search, presets, summaries and direct application saves. Existing values remain stored. Explicit Publisher types retain their one existing editor, including Table caption/reference controls. Code/diagram steps keep existing meanings; code Listings and separate Table numbering remain outside scope.

## Integration status

Local requirement integration, companion publication and dependent-reference reconciliation are complete. The new main capability contains the seven approved requirements and every scenario; the owned implementation map includes the reviewed contextual binding, and the catalog registers the capability with its foundation dependency. The receipt records final local target hashes. The only changed protected owners are the new capability, the implementation map and the catalog. Models, ADR status, glossary and native contract projections are reused unchanged. No archive, release or deployment was performed. Native tests wrote only the harness's explicitly checked disposable graph/profile.

The independent proposal-only Ribbon change still fails global strict validation. Task 4.2 remains open, so the selected change is not declared ready for closure/archive. Its requirement/companion integration is not a claim that the repository-wide planning gate passes.

## Local integration verification

The user clarified on 2026-11-20 that continuation applies to `add-slide-context-formatting`, after being offered integration versus Ribbon concept work. This authorizes the local integration recorded here; it does not authorize changing the Ribbon proposal, archive, release or deployment.

Re-read the foundation model/specification, current implementation map, owned contracts, current schema rules, glossary/navigation and exact capability delta. The baseline map had no intervening changes: its reviewed diff contained only the contextual binding row and section. Published those additions and preserved every other map section. The new main spec changes only the delta title/operation header into the main-spec form; its Purpose, seven requirements and all scenarios are identical to the approved delta. The catalog adds one entry depending on suite-foundation. The handbook's stale contextual-map staging statement was reconciled; unrelated neutral-theme staging language is intentional and remains untouched.

Reviewed process ownership and definition references: Edit publication remains Authoring-owned; Publishing consumes packaged native semantics. Content-only classification adds no domain term or identity. The existing glossary remains alphabetically grouped and points to unchanged owners; no definition translation or alias changes are needed. Code symbols in the published map exist at their stated application/policy boundaries. Searched current docs/specs for obsolete generic-menu/staging statements, separating negative requirement wording and independent theme work from stale guidance. The guide, native recovery instructions, plugin overview, runtime, navigation and map inclusion agree with the integrated capability.

`evidence/local-integration/` records the fresh architecture/negative-control check, source/contract check, migration check, both rebuilt books/rendered local links, owner snapshots and global validation result. All affected checks pass. Strict validation of all four main specs and this selected change passes. Long-requirement messages are informational: each retained paragraph expresses one cohesive eligibility, discovery, save or preservation policy with concrete scenarios; splitting solely at a character threshold would fragment those guarantees.

Global validation passes seven items and fails only the untouched proposal-only `simplify-authoring-ribbons`, which explicitly defers its remaining artifacts until concept refinement. This is an unresolved external planning limitation, not a suppressed pass or permission to complete its design. Task 4.2 remains unchecked. The read-only `closure.py --root . check --change add-slide-context-formatting` check returns exit code 1 specifically for that unchecked task (`evidence/local-integration/closure-check.json`); no archive move was attempted. Product code, the qualified plugin build and every bundled source input are unchanged by integration; the existing full/focused/native qualification remains the product basis and was not rerun for documentation-only owner publication.

Before/after owner comparison verifies exactly three authorized changes: the new capability, its implementation-map companion and the catalog. Existing model/glossary/ADR bytes and other specs are unchanged. Imported-file declarations were updated only for the integrated maintained targets. Historical evidence and unrelated dirty work remain preserved.

## Basis and boundary review

The tested plugin is version 0.9.0, build `abf8fb68c6e8d665`, bundle SHA-256 `8d47457d57e52ef3221245834ef5ed2b1d24fa14ddd6a9424f203b3d94e19174`. `evidence/content-only/build.json` records exact bundled sources. Publishing production code was not changed by this revision; a fresh wheel from the current checkout was installed into `/tmp/content-only-installed`. Its hash and dependency-only Python runtime are recorded in `evidence/content-only/wheel.json`.

The pure contextual policy accepts own-content evidence and existing schema keys. `outlineModel` uses it after decoding current content; `saveOutlineField` obtains a fresh model before admitting a field. Both driving adapters share that boundary. The inspector no longer injects legacy general visibility fields into contextual content. Tagged editors keep their existing native contract fields. Native identities, meanings and schema associations were not changed to implement UI filtering.

Reviewed actual imports/composition and the change-local implementation-map companion. Existing source checks resolve the real Python/JavaScript module graphs and reject deliberately forbidden imports, including formatting-context to API. This establishes the checked dependency graph, not an I/O sandbox. Existing multi-call SDK race limits remain; saves do not promise an atomic native transaction or retry ambiguous writes.

## Executed checks

Apply evidence below is under `evidence/content-only/`; the subsequent integration evidence is under `evidence/local-integration/`. Earlier evidence elsewhere in this change is historical and is not relabeled as proof of the revision.

| Check | Actual outcome and limits |
| --- | --- |
| `npm run build --workspace logseq-plugin-publisher` | Passed; 61 bundled modules. Exact build manifest saved. |
| `node --test apps/logseq-plugin/tests/*.test.js` | Passed: all 42 test modules. `javascript-tests.txt`. Includes own-content sets, plain-content absence, rejected generic requests, decoded-value conflicts, preserved native data, search/preset/summary boundaries and existing tagged editing. |
| `node apps/logseq-plugin/tests/outline-fields.test.js` | Passed: 25 cases. `editing-tests.txt`. These are application tests with the existing memory gateway, not real-host persistence evidence. |
| Focused pytest for `test_slide_context_formatting.py`, `test_media_rendering.py`, `test_diagrams.py` | Passed: 68 tests. `publishing-tests.txt`. Native/fenced code with `1|2`, false defaults and old code captions; native/Markdown table captions/references in HTML and compiled PDF; one whole-node mixed caption; existing media/diagram steps. Synthetic fixtures are explicitly identified. |
| `npm run test:architecture` | Passed: 109 Python modules, 64 JavaScript modules, 14 wrapper tests and invalid-import controls. `architecture.txt`. |
| `node apps/logseq-plugin/tests/slide-context-ui-smoke.mjs` | Passed with isolated Chromium outside the restrictive process sandbox. `fixture-result.txt`, `ui/`. No ordinary-text surfaces even when focused, no idle rows/inherited roles, relevant unset code fields, excluded general controls, no presets, keyboard/drafts/read-back, one tagged Table editor saving captions, mixed content, inspector fallback and stale-move rejection. |
| Official Logseq 2.0.2 native test with `LOGSEQ_E2E_PROFILE=content-only`, `PUBLISHER_CONTEXT_INSTALLED=/tmp/content-only-installed`, `PUBLISHER_CONTEXT_PYTHON=/tmp/content-only-runtime/bin/python` | Passed: one complete test, 57.1 seconds (59.0 seconds including runner). `native-result.txt`, `slide-context-formatting.json`, `slide-context-export.json`, screenshot. Actual SDK/native DB persistence for direct/nested code, table caption/reference and image width/caption; plain-text absence; one Table editor; reparenting removes the stale editor and preserves the stored value. No SDK methods were replaced. |
| Installed Publisher HTML/PDF export within that native test | Passed against the exact built plugin and fresh installed wheel. Both code blocks/languages/highlights survive; the image width is 70%; table/image captions and general Figure numbering appear in HTML and compiled PDF. Namespace-root assertions prevent mixing another installed/editable application's resources. This is isolated workflow qualification, not full release/platform qualification or a user study. |
| `UV_CACHE_DIR=/tmp/slide-uv-cache UV_OFFLINE=1 npm test` outside the restrictive process sandbox | Passed: 473 individual JavaScript tests at that execution basis, 537 Python tests with 13 subtests, and 14 wrapper tests. Five existing cleanup warnings did not fail the run. `full-suite.txt`. The final test-only additions are covered by the final 42-module JavaScript run and focused 68-test Python run; no production change followed the complete run. |
| `UV_CACHE_DIR=/tmp/slide-uv-cache UV_OFFLINE=1 npm run check` | Passed: source, packaged contract/projection and architecture/documentation-source checks. `suite-check.txt`. No protected projections were regenerated. |
| `npm run migration:check` | Passed: 3872 imported files, 59 reviewed differences. `migration.txt`. Updated hashes only for this revision's imported files and preserved unrelated declarations. |
| `./scripts/book.sh build` and selected-schema `docs-check.py` | Passed outside the restricted network/process sandbox: both configured books rebuilt and local rendered links/anchors verified. `books-and-links.txt`. Existing mdbook-mermaid version warning is advisory. Source checks also passed through `npm run check`. |
| `openspec validate add-slide-context-formatting --strict` | Passed; current result recorded separately. |
| `openspec validate --all --strict` | Six items pass; unrelated `simplify-authoring-ribbons` fails because it has no delta. `all-validation.txt`. Task 4.2 is not complete. |
| Scoped `git diff --check` and protected-path comparison | Passed. `protected-before.json` equals `protected-after.json`, including spec path membership. Existing dirty/untracked work was backed up before Apply and preserved. |

## Visual, documentation and language review

Inspected the rendered light and narrow dark fixture captures. Code offers only its content controls and progressive size/document details; ordinary descendants have no helper rows. Existing native Add property controls remain accessible. Also inspected the installed-export PDF rendering (`evidence/content-only/export-pdf.png`): table data, Figure 1 caption and the image/Figure 2 caption are visible without duplicate captions. The system Poppler binary was used after the bundled binary required a newer glibc. The actual native test exercises pointer/keyboard flows and the table's single editor. Fixture output is deliberately synthetic; its bordered host scaffolding is not claimed as the native Logseq design.

Reviewed the whole user procedure and surrounding installation/export/recovery sections, plus navigation and mapped handbook pages. The short workflow stays coherent in the current guide; no split or new book is justified. It distinguishes content detection, whole-block captions, existing tagged editing, content steps, generic Block animation and native recovery. Actual safe code/media/table procedures were executed in the disposable host. Book/link checks are separate evidence from those executions. Existing theme material and its navigation were preserved.

Figure, Slide/Block and Edit publication retain their owned meanings. No new model term, translation, alias, glossary entry or ADR status is introduced. The glossary remains an unchanged owner index. Concrete symbols are reviewed in the now-published implementation-map companion; dependent references were reconciled during local integration.

## Execution corrections and retained history

Early sandbox runs could not launch Chromium/local HTTP services or download the pinned book tools. Repeating the existing checks with the necessary isolated execution access produced the results above. An initial wheel build without isolation lacked setuptools; the cached isolated `uv build` succeeded.

Initial table renderer fixtures omitted the pipeline's existing Figure-registration stage; adding that real stage made HTML/PDF caption/reference tests pass without a Publishing implementation change. The compiled UI fixture now focuses the table before keyboard opening, avoiding an unstable pointer/focus setup; actual native pointer opening passes. After the table workflow, the native reparent check explicitly reactivates the code block before opening its contextual editor.

Early installed PDF attempts exposed namespace-resource mixing with the development environment or another installed application. The test helper now asserts that all app namespace roots belong to the chosen wheel, and the successful run uses a fresh dependency-only environment. No production resource handling was changed or weakened. These failed attempts do not establish acceptance; the complete final native run supersedes them.

The previous verification conclusion is retained in `history/2026-11-20-before-content-only-apply.md`. The pre-Apply dirty-file byte backup is `/tmp/content-only-work-before.tar.gz`; durable protection hashes are included above. No unrelated change, protected owner, personal graph or shared store was overwritten.
