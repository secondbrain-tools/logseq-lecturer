# Verification of the animated dice experiment

## Current conclusion

The built-in selection remains explicit. The experiment retains at most 300 samples per deck while each histogram controls its own replay and overlays. Reviewed the local App modules, artifact boundary tests, shared history, reduced motion and distribution checks against the merged demonstration requirement. The existing browser interface and component IDs are unchanged.

The maintainer authorized local integration and archival on 2026-12-21. The accepted scope is the reviewed local change. No release, external deployment or platform qualification is implied.

## Integration checks on 2026-12-21

Checked the merged requirements and scenario inventory against the change, then reviewed the affected references, symbols, catalog and handbook navigation. The repository checks passed with npm run check and npm run test:architecture, including 103 script tests. Both configured books built and both docs-check.py modes passed. Strict OpenSpec validation passed for 39 items before the moves. The closure receipt records the final targets. The isolated Logseq 2.0.2 demo runner passed all three selected tests for strict generation, slide fitting and the interactive short tour. All four website tests passed with the dependency controls.

The plugin and demo suites passed 636 and 73 tests respectively. On the host display, test_closing_remembers_the_window_geometry received 780 by 764 instead of the requested 1000 by 820. It passed unchanged in a separate 1440 by 1100 Xephyr display.
The full npm test command stopped at this one display-dependent failure after 1,355 passing app tests and 145 passing subtests. The remaining script suite ran separately under npm run test:architecture and passed. No test or product code was changed to obtain these results.

## Historical Apply record

### Apply conclusion
Both generated Presentations include the graphical dice selector, Three.js tray, animated stacks and interactive distribution. The built-in App supplies these files directly to demo generation. The independent study under preview/ remains available for design experiments.

A batch adds every result to the shared history and animates its last throw in the tray. The experiment stops at 300 rolls. Distribution opens on observed results with Expected and the 95% range off. Replay uses existing rolls. The range concerns one sum at one sample size.

### Integration status at Apply
Apply has prepared the local implementation and descriptive guides. The protected file list and hashes match evidence/protected-snapshot-before.sha256. Integration with add-demo-graph, acceptance and archive remain pending.

## Evidence from 2026-12-17
The basis was 1bf0c86 with the local add-short-demo-tour and animate-demo-dice changes.

- The new history assertions failed before implementation. After implementation, `node --test demo/tools/tests/*.test.mjs` passed all six files, including the isolation controls. The vendor refresh and builtin inventory check covered 79 files.
- In apps/lecturer-app, the native test_demo_graph_source.py and test_app_components.py suites passed all 22 tests with local sockets enabled. The production Playwright run for app-components.spec.mjs passed four tests. Coverage includes roll faces, stack scaling, reset during animation, navigation, the upper bound, changing dice and reduced motion.
- Using the isolated lecturer-demo-check profile, buildGraph, startHttpApi and generateInto rebuilt the two tours under output/short-tour. Strict checking and generation completed with 30 informational Document adaptations. The standalone HTML copy was refreshed separately for direct local viewing.
- Chromium exercised Slide 106 of the 123-Slide tour and Slide 3 of the 18-Slide tour through withDeck and the latter again via the standalone file. Each run checked the transition from falling to settled, counted 100 rows, filled the plot to 300 rows, checked that Roll was disabled and read 300 samples from the following histogram. The plot stayed within the 1280 × 720 viewport. Inspected the falling and completed layouts.
- npm run check, npm run test:architecture (72 tests), npm run migration:check and the project-pinned OpenSpec strict validation of all 53 items passed. The full npm test and demo:check suites were not run.
- ./scripts/book.sh build and the schema docs-check.py with and without --source-only passed. The existing Mermaid preprocessor version warning remains. Reviewed the controls and first-roll guidance in the two guide units and checked the rendered App Component instructions. The existing navigation still reaches both pages.

## Isolated controls study on 2026-12-17
The study uses the same working tree basis as the earlier experiment. From the repository root, run `node openspec/changes/animate-demo-dice/preview/build.mjs /path/to/three.module.js` with Three.js r160. The local input came from the older AppImage build's llm-explainer/vendor/three directory. The builder checks the module hash and embeds the library, existing demo modules, fonts and license notices in the standalone file. No dependency is installed in the product.

- Inspected the two-die start and a completed three-die batch in Chrome through Playwright CLI over loopback. The CLI blocked file navigation. The separate browser check used direct file navigation. The initial local HTTP check reported a missing favicon, so the preview now declares an empty icon.
- `node openspec/changes/animate-demo-dice/preview/check.mjs` passed in Chromium with WebGL and with a forced Canvas fallback. An initial deterministic test changed Math.random after the experiment had already captured its source. Installing the test source before page startup fixed the fixture. The check compares the upward face of the transformed geometry with the recorded pips and sum, covers all six faces, quick successive rolls, reset during a batch, automatic pause, reduced motion, widths from 320 to 1280 pixels and the 300-roll limit. It rejects HTTP requests from the file. The motion is choreographed to the sampled outcome. It does not simulate collisions. A batch animates its last roll in the tray while the chart represents every roll.
- `node --test demo/tools/tests/experiment.test.mjs` and strict validation of animate-demo-dice passed. Hashes of the protected paths, the existing controls source files, both generated Presentation entry points and the short standalone export were unchanged. No generation, full suite, book build, integration or packaging was attempted for this isolated iteration.
- After removing the preview title row, rebuilt the standalone file and reran preview/check.mjs. Both renderers passed the layout assertions for the named Reset button beside the counter at all five widths and the reset interactions during a batch and at 300 rolls. Strict change validation passed. Protected paths, existing App sources and Presentation entry points retained their previous hashes.
- Directly opening preview/preview.html exposed an unpopulated template. The new local entry check timed out before the fix. The builder now reads preview.html.in. The original preview.html path opens the generated study. After rebuilding, the standalone SHA-256 digest was unchanged. The Chromium check passed through the original path with WebGL and the direct output path with Canvas. Strict validation passed and the protected paths and Presentation hashes were unchanged. The in-app browser did not allow inspection of the local tab.
- Rebuilt the standalone study with a 46% upper row and a 54% plot row at widths up to 940 pixels. The tray uses its full height, with the last roll available as an accessible label. The Chromium preview/check.mjs run passed for WebGL and Canvas at nine widths from 320 to 1280 pixels. It checked the row proportions, wide layout and agreement between the upward faces and highlighted sum. Inspected rolls in motion and at rest. Strict validation passed and the protected paths, App sources and Presentation entry points retained their previous hashes.

## Distribution study on 2026-12-17
The build used the same local experiment and Three.js input as the controls study. The generated index includes both views. The small distribution.html shortcut points to the distribution fragment of the adjacent index.

- The initial unit run lacked the new distribution module. After implementation, running Node with --test on preview/distribution.test.mjs and demo/tools/tests/experiment.test.mjs passed. The cases cover recorded prefixes, tied leaders, theoretical modes and integer prediction intervals. Independently summed binomial probabilities with Python math.comb for seven in 100 and 300 rolls and the rarest sums of three dice.
- The first extended browser run exposed a test selector that matched both a dice radio and the timeline. Scoped the selector to the dice group and reran preview/check.mjs. Chromium passed in WebGL and Canvas modes. Checked the distribution at eight widths, navigation with 300 recorded throws, selected counts, range lookup, pause and seek, new batches and reset. The recorded sequence matched after replay. A separate direct-file check opened distribution.html, completed playback, paused Automatic on a view change and checked one die. Inspected empty, populated and shaded views on desktop and narrow screens.
- The protected file list and hashes, the original App source files, generated Presentation entry points and standalone short tour were unchanged. Strict validation of animate-demo-dice passed. This iteration did not run release qualification or change the published App.
- Rebuilt the preview with Expected off initially. The distribution unit tests and both renderer paths in preview/check.mjs passed. The browser check covers the initial hidden curve, markers and comparison rows, the independent range control, removal of the heading and prediction, and the short explanation for eight. Inspected both toggle states and observed-only layouts from 320 to 1280 pixels. Strict change validation passed. Protected paths, App sources and Presentation entry points retained their previous hashes.

## Generated tours on 2026-12-17
The final integration checks used the local working tree, including the short tour and concurrent presentation keyboard work.

- The built-in inventory check covered 85 files. The demo Node suite passed 69 tests. The native demo graph and App Component suites passed 28 tests. The production app-components.spec.mjs suite passed all five tests. One intermediate run timed out on the simulator keyboard check. The suite passed again without a code change.
- `npm run demo:generate` generated four publications. Compared the App files in both generated Presentations with the built-in source. Chromium exercised Slides 3, 4, 6 and 13 of the short tour and Slides 106 through 109 of the full tour over HTTP and again as separate standalone HTML exports. At 1280 × 720 the slides retained scale 1. The checks followed 100 rolls through the distribution and summary, verified the initial Expected state, enabled both overlays, checked the 10–24 range for seven and exercised seek and replay.
- The project check, architecture suite (72 tests), migration check and strict OpenSpec validation of all 54 items passed. Both documentation checks and the configured book build passed with the existing Mermaid version warning. Reviewed the rendered App Component guidance. The full npm test and demo:check suites were outside this verification run.
