# Dice animation design

## Approach and decisions
Keep exact faces in order alongside the existing statistics. Commit every batch synchronously. Each controls occurrence presents additions in sequence, follows the tallest stack and retains a readable last roll. Keep the plot inside a fixed aspect ratio. Snap to current data on hide or reduced motion. Discard pending animation on reset and disposal.

## Hexagonal realization
### Display the experiment in Publishing
Reuse the runtime bindings in the suite map. Under template-modules/apps/lecturer-demo/app, createExperiment owns the bound and random draws. include.js forwards mount visibility and synchronizes its existing interval. renderComponent in views.js drives the local plot. Browser timing stays outside the experiment. No new port to the product is needed.

## Delivery slices and risks
Exercise the limit before wiring the controls. Avoid replaying an old batch after navigating. Verify content fit at native size for both tours and refresh the local short-tour output.

## Publication and reconciliation mapping
Reconcile the delta with add-demo-graph at integration. Review the two guide pages. The reviewed public inventory and vendored files under apps/lecturer-app are implementation assets. No protected companion needs publication.

## Verification strategy
Run the demo tests including the isolation negative control, generated App Component browser tests, catalog verification and the architecture checks. Inspect the offline deck at rest and in motion and compare recorded counts with the histogram.

## arc42 views
The built-in App bundles Three.js locally. The existing App Component runtime and its hosting boundaries stay unchanged.

## User documentation plan
Authors using the built-in experiment need the updated controls in user-doc/app-components.md. New viewers need the first-roll instructions in user-doc/demo.md. Keep the existing navigation and check the rendered books and the actual interaction.

## Production integration
Both tours use the existing Publishing entry points. The tray animates the final throw of a batch while the plot represents every roll. In the stacked layout the selector and tray use 46% of the available row space and the plot uses 54%. Reset sits beside the counter.

The distribution starts with observed results. Replay and seek read ordered prefixes without adding rolls. Viewers can independently display the fair model and an equal-tailed binomial prediction range for a single sum at a fixed sample size. This interval cannot establish the fairness of the dice.

The built-in App owns tray.js, comparison.js and the pure distribution.js. Scope DOM lookups, CSS, replay and disposal to each host. Keep one Automatic timer and the roll history at deck scope. Stop Automatic when inspecting the distribution so replay has a stable sample. Keep the two units available through the table headings. Bundle the used Three.js r160 exports locally with their MIT notice and verify the existing no-network check. Retain the canvas fallback. Update the reviewed inventory and installed catalog together. Exercise both tour sources, the side-by-side placement and the documented procedure. The graph content and the two descriptive guides are mapped deliverables. No runtime, public contract or maintained model change is needed.
