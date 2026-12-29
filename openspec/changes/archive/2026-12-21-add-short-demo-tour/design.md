# Design for the short tour

## Approach and decisions
Add short-tour.yaml beside tour.yaml and append its ID to graph.yaml and group.yaml through their existing page and reference lists. Keep the Demo profile. Disable automatic Chapter openings. Move from prediction to experiment, then from the underlying blocks to two outputs and a repeatable first edit. Use diagrams for data and comparisons, speaker notes for prompts and Document children for the prepared experiment. Target four to six printable pages. Cite both output technologies and place the linked bibliography with the generation instructions. Use the split-figure-captions overlay to give a shared image a Document Caption. Reserve most of the text width for the Logseq and app screenshots and keep the theme controls with their explanation. Keep the long outline and its capture targets intact. On Slide 3, invite a prediction and offer individual rolls or a batch. Compare the guess with the histogram on Slide 4. Use a manual overlay on Slide 8 to compare plain Logseq, compact controls and the Slide ribbon with a numbered Presentation Caption below each view. Give the prepared sample a Document Caption so the comparison starts at Figure 1. Capture all three through capture-plugin.mjs, restore the original settings and include only the compact view in the handout. Reserve room for the Layout options below the histogram on Slide 9. Use the same width for both screenshots so the chart stays in place. Use Slide 11 to practice pointing, drawing, clearing and returning to the slide. Explain the live component and custom printed chart on Slide 13. Match the three numbered controls in the Slide 14 screenshot to their output settings. Show the captured speaker window on Slide 15 and invite presenters to open it and find the note. Capture the full histogram Slide with capture-preview.mjs. Pair it with a rendered excerpt from the first PDF page. Keep those images static so the comparison also works without live rolls.

## Hexagonal realization
### Build the Demo graph and generate its Publications
Reuse demo/tools/source.mjs loadSource, build-graph.mjs buildGraph and host.mjs withDemoGraph to apply the Authoring contract. demo/tools/generate.mjs generateDemo uses the existing Publishing CLI, NativeProcessor and the built-in lecturer-demo module. See impact.md and the suite implementation map. Publishing’s renderer/resources/native.css places Reveal highlight copies in one grid cell. Only the last revealed copy should be readable, including after reverse navigation. The Slide transition applies only to the short tour. Exclude overlay cells from the flow layout margin so the screenshots share a center line and top edge. Keep the introduction and vote together on Slide 2.

### Enlarge a Presentation image

Publishing’s existing Image lightbox uses a native dialog in renderer/resources/runtime/native-runtime.js. Fit the opening button to the image and center it. Measure the available width outside the button in content-fit.js so Fill free space can still grow. Open the source asset without slide styling. Fit it to the viewport in native.css. Keep the optional pointer above the backdrop. Rectdraw uses the modal bounds while open and retains its normal slide coordinates and synchronization outside the modal. Discard local highlights on dismissal. The packaged plugin comes from template-modules/plugins/rectdraw through builtin-public-inventory.json. No new port or authored field is needed.

### Open speaker view

Publishing’s renderer/runtime.py stages the bundled Reveal 5.1.0 notes plugin and its notices. The browser runtime registers it alongside Highlight. The plugin opens the presenter window and synchronizes navigation through Reveal. Keep the notes in the existing exported HTML and explain their visibility. The website ships the same files through browser-files.json. Capture the prompt on Slide 2 once the speaker previews have settled.

## Delivery slices and risks
Check group membership and next test the actual generated deck with demo/tools/deck.mjs. Keep all App Component occurrences in one window. Review PDF breaks, references and readable static alternatives separately. A short tour should not require any extra tool for generation.

## Publication and reconciliation mapping
At separately authorized integration, reconcile specs/demo-graph/spec.md with add-demo-graph, including its group scenario and output inventory. Recheck the mapped documentation below. No companion changes.

## Verification strategy
Use source assertions and contract coverage, strict generation, the existing full-scale test and an interaction check on the real short deck. Inspect rendered Slides and all handout pages. Check book sources, links and rendering. Record limitations in verification.md.

## arc42 views
The presenter window runs inside the existing browser boundary. No architecture navigation changes are needed.

## User documentation plan
| Audience and need | Basis | Action | Check |
| --- | --- | --- | --- |
| Authors choosing a first example | Existing generation instructions | Move the walkthrough to demo/lessons.md, link it from DEVELOPMENT.md and demo/README.md and remove lesson references in user-doc/first-lecture.md, app-components.md and presentation-contents.md. | Compare with generated files and test the interaction. |
| Contributors maintaining examples | Existing demo tooling | Update demo/README.md with the fourth source and PDF review. | Check the inventory against the graph and review the whole page. |
| Presenters reading notes or using enlarged images | Presentation runtime and Rectdraw | Keep export actions in user-doc/present.md. Link the new user-doc/present-live.md from that page, README.md and SUMMARY.md in the guide. Show the speaker window in images/speaker-view.png and cover plugin selection, shortcuts and note outputs. | Check the rebuilt website guide and the absence of the old lesson page. Check notes and navigation in both windows. Exercise image fitting, drawing and keyboard dismissal in the website browser test. |
