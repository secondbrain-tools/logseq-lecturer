# Verification of the short tour

## Current conclusion

The fourth Lecture keeps the three reference outputs. Reviewed all 18 slides, the paired handout, separate captions and the keyboard and image interactions against the merged Demo graph scenarios. The walkthrough is in demo/lessons.md. The guide now covers actual presentation controls in Present your slides. The built-in notices and release approval remain a separate release responsibility.

The maintainer authorized local integration and archival on 2026-12-21. The accepted scope is the reviewed local change. No release, external deployment or platform qualification is implied.

## Integration checks on 2026-12-21

Checked the merged requirements and scenario inventory against the change, then reviewed the affected references, symbols, catalog and handbook navigation. The repository checks passed with npm run check and npm run test:architecture, including 103 script tests. Both configured books built and both docs-check.py modes passed. Strict OpenSpec validation passed for 39 items before the moves. The closure receipt records the final targets. The isolated Logseq 2.0.2 demo runner passed all three selected tests for strict generation, slide fitting and the interactive short tour. All four website tests passed with the dependency controls.

The plugin and demo suites passed 636 and 73 tests respectively. On the host display, test_closing_remembers_the_window_geometry received 780 by 764 instead of the requested 1000 by 820. It passed unchanged in a separate 1440 by 1100 Xephyr display.
The full npm test command stopped at this one display-dependent failure after 1,355 passing app tests and 145 passing subtests. The remaining script suite ran separately under npm run test:architecture and passed. No test or product code was changed to obtain these results.

## Historical Apply record

### Apply conclusion
The short tour presents the dice lesson in 18 Slides and generates a six-page handout. Slide 17 and page 6 include both linked source entries. Slide 8 numbers the three Logseq views below the images. The handout keeps the compact view with its own caption. The manual comparison on Slide 8 and the Python steps on Slide 12 work in both directions. S opens speaker view in the browser. Slide 15 demonstrates the note below the timer. The three other Lectures were outside this review.

### Integration status at Apply
Local implementation and documentation are ready for review. The protected file snapshot taken before this revision still matches. Integration with add-demo-graph, acceptance and archive remain separate.

## Presenter documentation on 2026-12-21

- Moved the lesson walkthrough to demo/lessons.md. Both configured books built and source and rendered checks passed with the existing Mermaid version warning. Checked both generated guide trees for the new chapter, matching speaker screenshot and working anchors. No old chapter, link or search entry remained.
- Verified note destinations against the authoring contract and ribbon labels. The Logseq editing procedure was inspected, without creating a new note. Chromium exercised navigation, help, fullscreen, pause, overview and the scale menu. With focus on a scale slider, Escape left the menu open. The guide uses the Close button.
- All four website tests, JavaScript architecture controls and both active change validations passed. The protected snapshot was unchanged.

## Image size and zoom on 2026-12-21

- Rebuilt the short Lecture and refreshed both website outputs. Reviewed all five steps on Slides 8 and 9 in Chromium. The Logseq images grew from 731, 539 and 539 to 961, 776 and 776 layout pixels wide. Both images on Slide 9 now measure 820 pixels across a 963 pixel column. Before the change the chart measured 576 pixels across.
- The short-tour interaction checks and all four website tests passed. The browser test checked image and button bounds, clicked 12 pixels outside the chart, verified that no dialog opened and compared chart bounds after revealing the ribbon. The local HTTP server returned the refreshed HTML and stylesheet.
- All seven demo test files, the fitting distribution tests, 38 native media and template tests, npm run check and strict change validation passed. Pytest reported old temporary directory cleanup warnings. The pre-edit protected snapshot still matches.

## Speaker view on 2026-12-21

- Regenerated the short Lecture and refreshed the website pair. All 18 Slides retained scale 1. Reviewed Slide 15 and printed page 5. The six-page PDF includes the instructions and omits the presenter prompt.
- All four website tests passed. Chromium opened speaker view on Slide 15, checked the note and both previews, followed navigation in both directions between the windows and checked note clearing. The short-tour interaction assertions, seven demo test files and 28 targeted native tests passed. The native session tests required local sockets.
- The initial capture caught the upcoming slide in transition. Checked the replacement after the dice controls appeared. Disk space ran out during final browser validation. After clearing intermediate exports, repeated the slide checks separately and reran the website build and tests successfully.
- Review of the bundled notes plugin, Marked notices and updated inventory remains pending before release.

## Earlier tour revision on 2026-12-21

- The isolated Lecturer Demo copy used the pinned Logseq 2.0.2 and the current plugin. The first copy lacked the plugin setup record and timed out. A separate copy of the demo graph with its matching demo settings passed strict checking. The buildGraph and generateInto workflow selected only the short Lecture. Generation reported six expected print adaptations. The website refresh used refreshExample with the isolated output root, checked the matching fresh targets and replaced the example and inventory together.
- The Slide 8 comparison shows plain Logseq, compact controls and the Slide ribbon. The Slide 9 reveal shows the actual histogram Layout options. The visibility screenshot uses temporary markers over the three controls during capture. Reviewed the slide steps in Chromium, confirmed all 18 content scales were 1 and ran the short-tour assertions from demo/tools/tests/build.spec.mjs against the generated pair. The raw deck test server lacked the desktop session endpoint and favicon. The static website omits the session script and passed its browser checks without failed requests.
- The first PDF draft put the last sentence of the layout section on a separate page. Reducing the maximum height of the compact screenshot kept that section on page 3. Reviewed the six-page layout and checked the final page 5 text. The four pairs that sum to nine appear in the handout only. The website contains four hidden notes. Chromium confirmed that S opens no speaker window in this export.
- npm run website:check passed all four tests and the module controls. Browser assertions cover both roll controls, the illustrated steps, full-size image fitting at 390 by 844 and 1280 by 720, rectangle placement and clearing, the laser, shortcut help, dismissal and focus recovery after the viewport change. Reveal recreates buttons when leaving scroll view, so the opener is resolved again after that change.
- npm run check, the seven demo test files, the laser and rectangle synchronization tests, and 49 targeted native media, template and runtime tests passed. Pytest warned about cleanup of old temporary files. Both configured books and the source and rendered documentation checks passed with the existing mdbook-mermaid version warning. Protected files matched the contemporaneous add-product-website/evidence/protected-before-home.sha256 snapshot. The full graph mutation and release suites were outside this check. Release review of the revised first-party inventory is pending under LICENSES.md.

## Evidence from 2026-12-17

### Shared screenshots and aligned comparison
- With split-figure-captions, the compact Logseq view on Slide 8 is shared by the two outputs. Only the Document receives its Caption. The separate native screenshot illustrates the first Presentation step. This supersedes the earlier paired-block workaround. Recaptured both views in Logseq and refreshed the printed example on Slide 13 from the revised PDF.
- The new position assertion failed on the previous build. The second image started 16 px below the first because the ordinary flow margin also applied to overlay cells. After excluding overlays, both images kept the same origin when advancing and reversing. The screenshot contents still reflect the different controls in Logseq.
- Rebuilt the short Lecture in the isolated Logseq profile. Strict checking passed and generation reported six informational adaptations. All seven demo test files and 99 targeted native tests passed. The short-tour assertions in build.spec.mjs passed in Chromium on the served Presentation and the standalone HTML. Forward and backward Slide movement had opposite horizontal signs. All 18 Slides retained scale 1 at 1280 × 720.
- Reviewed the revised comparison, template explanation, request arrow and closing sequence. Neither output contained first-person plural narration in the extracted text. Reviewed the six rendered pages. PyMuPDF confirmed the four screenshots on pages 3–6 at 150, 158, 147 and 146 mm with their Captions and both external links on page 6. The full demo build suite and release checks were outside this pass.

### Earlier captions, sources and reading notes
- At this stage the shared figure caption had no Presentation override. The short tour used paired blocks with target visibility and the same asset. The existing Source for reveal.js and the new Typst Source supply the two citations. The PDF alone adds worked explanations of sample variation, the mean and the code highlights.
- Generated the short Lecture with the isolated Logseq buildGraph and generateInto workflow. Strict checking passed. The first layout left the second reference alone on page 7. A compact setup paragraph brought both entries onto page 6 without reducing the app screenshot further. Inspected rendered pages. PyMuPDF confirmed six pages with Figures 3–6 alongside screenshots 150, 158, 147 and 146 mm wide. Both URI annotations on page 6 were also confirmed with pdfinfo.
- Passed the seven demo test files and 53 native tests covering demo sources, web links, HTML and Document rendering. Ran the updated short-tour assertions from build.spec.mjs against the generated output and standalone HTML in Chromium. They check the source URLs, framed screenshots and caption visibility as well as the earlier interaction scenarios. All 18 Slides retained scale 1. The protected path snapshot matched. No other Lectures were generated in this revision.

### Earlier output links and print sizing
The earlier revision used direct links on Slide 17 and page 6. The closing recap remains Presentation only to keep the large Publish screenshot with its instructions. Strict checking and generation of the short Lecture passed after the revision. The seven demo test files and 20 native demo source and web link tests passed. The short-tour browser assertions passed for the served and standalone outputs, including the Typst destination. All 18 Slides retained scale 1. PyMuPDF confirmed six pages, both external URLs and screenshot widths of 154, 158, 148 and 148 mm on pages 3–6. Reviewed rendered pages and checked link annotations with pdfinfo.

### Initial walkthrough revision
- Built the Demo graph with the isolated Logseq 2.0.2 harness and plugin fe92771409c4aff7. Ran generateInto for the short Lecture with strict checking. The final run reported six informational PDF adaptations. During iteration, a reused image failed to upload and an earlier table identity caused TABLE_DATA_REQUIRED. Recapturing the outline and assigning a distinct identifier to the image on Slide 14 resolved these problems.
- Captured both states of the first question and the histogram outline with capturePlugin. Captured the histogram Slide with capturePresentation. Inspected the rendered PDF pages and used the first page for the printed illustration. The installed pdfinfo reported a Suspects metadata warning. All six pages rendered with pdftoppm.
- Ran the short-tour assertions from demo/tools/tests/build.spec.mjs against the generated Presentation with withDeck and against the separate local offline HTML export. Both passed. Chromium showed opposite horizontal offsets on forward and backward navigation and scale 1 on all 18 Slides at 1280 × 720. Reviewed both outline states. The earlier Python listing and its next step had different offsets and were simultaneously visible before the CSS fix.
- Passed node --test demo/tools/tests/*.test.mjs (seven files), the app's native test_demo_graph_source.py and test_html_renderer.py (24 tests), npm run test:architecture (90 tests and both module scans), strict validation of this change, the book build and both docs-check.py modes. The Mermaid preprocessor reported its existing version warning. The full demo:check, npm test and release qualification were not run.

## Evidence from 2026-12-16
Basis was 1bf0c86 with this change, Node 24.15, Logseq 2.0.2 in the lecturer-demo-check harness, plugin build 976d75ebc4a0fd1e, and Lecturer 0.10.0.

- The new membership test failed before the Publication existed. After implementation, `node --test demo/tools/tests/*.test.mjs` passed all six files. In apps/lecturer-app, `.venv/bin/python -m pytest -q tests/native/test_demo_graph_source.py` passed 11 tests. The explicit Standard variant following Inverse resolved an initial coverage failure.
- Invoked demo/tools/generate.mjs generateDemo with the isolated profile and output/short-tour. The graph read-back and CLI check --strict and generate passed for all four Publications. After adjusting placement and the reveal order, ran buildGraph with startHttpApi and generateInto for just the short Publication. One startup failed in Editor.getBlock. A fresh run completed read-back, strict checking and generation with six informational Document adaptations and no reported problems.
- Ran the new build.spec.mjs interaction assertions directly with the project's withDeck helper. Roll 100 on Slide 3 yielded 100 samples and eleven probability marks in Shares on Slide 4, then 100 samples and expected mean 7 on Slide 6. visitSlides checked the entire short Presentation. Inspected all rendered Slides. Only the expected preview session and favicon were missing on the static server. The outline example is a labeled sketch. The Publish tab illustrates the existing reference tour.
- Direct file navigation to the generated index in Chromium left the App unavailable. The user guide describes local HTTP serving. For this delivery only, bundled the generated resources and module imports as data URLs in a separate offline HTML copy under output/short-tour. Chromium opened that file directly, passed the interaction assertions, retained the 100 rolls on Slide 13, loaded all images and the font, and activated code highlighting. The standalone copy is a local convenience export. Normal generation still produces a directory.
- Checked the short PDF with pdfinfo, pdftotext and rendered pages from pdftoppm. The first page carries the prepared run and the second the six pairs. The printed counts sum to 300 and their weighted sum to 2,159. Inspected layout and content across all five pages. No full reread of the unchanged reference works was performed.
- npm run check, npm run test:architecture (72 tests plus both dependency scans), npm run migration:check and the project-pinned `npx --no-install openspec validate --all --strict` passed (52 items). The separate global CLI 2.3.0 rejects 46 existing items under its stricter rules. It accepts this change individually. The full npm test and demo:check suites were not run.
- ./scripts/book.sh build and the schema docs-check.py with --source-only and without it passed with access to the build toolchain. The existing Mermaid preprocessor reported a version warning. Reviewed both descriptive units and their navigation. The source and rendered checks cover local links, not external websites. The existing guide entry point suffices.
