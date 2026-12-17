# Design for the short tour

## Approach and decisions
Add short-tour.yaml beside tour.yaml and append its ID to graph.yaml and group.yaml through their existing page and reference lists. Keep the Demo profile. Disable automatic Chapter openings. Move from prediction to experiment, then from the underlying blocks to two outputs and a repeatable first edit. Use diagrams for data and comparisons, speaker notes for prompts and Document children for the worked solution. Target four to six printable pages. Cite both output technologies and place the linked bibliography with the generation instructions. Use the split-figure-captions overlay to give a shared image a Document Caption. Reserve most of the text width for the Logseq and app screenshots and keep the theme controls with their explanation. Keep the long outline and its capture targets intact. Use a manual overlay on Slide 8 to compare the same outline without and with Lecturer inline controls. Capture both states through capture-plugin.mjs, restore the original setting and include only the compact view in the handout. Capture the full histogram Slide with capture-preview.mjs. Pair it with a rendered excerpt from the first PDF page. Keep those images static so the comparison also works without live rolls.

## Hexagonal realization
### Build the Demo graph and generate its Publications
Reuse demo/tools/source.mjs loadSource, build-graph.mjs buildGraph and host.mjs withDemoGraph to apply the Authoring contract. demo/tools/generate.mjs generateDemo uses the existing Publishing CLI, NativeProcessor and the built-in lecturer-demo module. See impact.md and the suite implementation map. Publishing’s renderer/resources/native.css places Reveal highlight copies in one grid cell. Only the last revealed copy should be readable, including after reverse navigation. The Slide transition applies only to the short tour. Exclude overlay cells from the flow layout margin so the two screenshots share one origin. Keep the introduction and vote together on Slide 2.

## Delivery slices and risks
Check group membership and next test the actual generated deck with demo/tools/deck.mjs. Keep all App Component occurrences in one window. Review PDF breaks, references and readable static alternatives separately. A short tour should not require any extra tool for generation.

## Publication and reconciliation mapping
At separately authorized integration, reconcile specs/demo-graph/spec.md with add-demo-graph, including its group scenario and output inventory. Recheck the two descriptive pages below. No companion changes.

## Verification strategy
Use source assertions and contract coverage, strict generation, the existing full-scale test and an interaction check on the real short deck. Inspect rendered Slides and all handout pages. Check book sources, links and rendering. Record limitations in verification.md.

## arc42 views
No new runtime relationship or architecture navigation is needed.

## User documentation plan
| Audience and need | Basis | Action | Check |
| --- | --- | --- | --- |
| Authors choosing a first example | Existing generation instructions | Update user-doc/demo.md with the title, paths and first interaction. | Compare with generated files and test the interaction. |
| Contributors maintaining examples | Existing demo tooling | Update demo/README.md with the fourth source and PDF review. | Check the inventory against the graph and review the whole page. |
