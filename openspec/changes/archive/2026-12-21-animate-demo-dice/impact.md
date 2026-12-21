# Impact of animating the dice

## Reviewed baseline
At 1bf0c86 plus add-demo-graph and the local add-short-demo-tour, the experiment module records counts and statistics. The controls precede the histogram. The screenshot tool takes three batches of 100.

## Owners and consumers
| Capability | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| interactive-app-components | Publishing owns the built-in App. | Contract delta | A bounded sample history drives visible stacks. |
| demo-graph | The tours mount the App. | Example and checks | Keep the three-batch capture and both existing PDF fallbacks. |
| suite-distribution | Packages the reviewed files. | Implementation only | Update hashes and vendored copies. |

## Boundary assessment
The existing native runtime calls include.js through initializeApp and mountComponent. experiment.js owns sampling with injected randomness. views.js owns browser drawing. The browser test uses the real exported deck and the static boundary scan rejects imports outside the App. The existing authoring and publishing APIs need no edits.

## Model, architecture, and documentation effects
No configuration, translation or maintained glossary term changes. Check both tours and the packaged inventory. The release build remains outside this change.

## arc42 impact
No cross-context process or architectural view changes.

## User documentation impact
The existing built-in example in user-doc/app-components.md and first run in user-doc/demo.md need the new limit and interaction. Existing navigation suffices.
