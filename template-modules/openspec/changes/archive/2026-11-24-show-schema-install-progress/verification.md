# Verification: Show schema install progress

## Current conclusion

Apply added an inline phase progress bar to Install / update. The progress bar indicates a wait, preserves progress on failure in the current graph and completes after the installer has verified and stored the schema. Tests use the production installer and compiled panel with an SDK fixture. Native Logseq Desktop was not used for this check.

## Integration review on 2026-11-24

The progress requirement is integrated alongside the current Install schema
read-back requirement. The Updates guide matches the wait, failure and Preview
changes recovery behavior observed in the recorded compiled panel acceptance
fixture. Source review traced SchemaInstaller phase reporting to
setInstallProgress, including checkpoint completion. The current installer test
file passed. Native Logseq Desktop was outside the progress fixture.

Strict OpenSpec validation passed. Both configured books were rebuilt with
cached mdBook tools and passed source and rendered link and anchor checks.
Architecture, producer contract and migration checks passed.

## Checked basis

The working tree was based on Git revision `aa65953`, the suite foundation, and the active `extend-installer-property-readback` overlay. The final unpacked bundle is `664cf61d5fd7c31c`. Checks used Node 24.15.0, the pinned TypeScript bundler and headless Chromium.

## Results

| Behavior or boundary | Method | Result |
| --- | --- | --- |
| Application progress | `npm --workspace logseq-plugin-publisher test` | Passed in all 43 test files. The installer regression observed seven ordered phase entries, actual attachment detail and six completed phases until final verification. |
| Compiled Setup behavior | Chromium and the existing SDK fixture, with controlled query settlement | Passed on the final bundle. On a held field check the named progress bar remained at three of seven phases, and a wait message appeared after eight seconds. The 30-second timeout showed recovery. Preview and a new attempt started at zero. A held final verification left the bar at six, and settlement completed the bar. A graph-change event cleared the completed result. |
| Presentation and accessibility | Chromium screenshots and accessible roles | Inspected the 910 px light and 375 px dark waiting states and narrow failure and completion states. The current step remained readable, the accessible progress name and values were present, and the narrow panel had no overflow. |
| Bundle and project checks | Plugin `build` and `check:build`, `npm run check`, `npm run migration:check` | Passed. The final bundle matched its 67 inputs, and the migration checker verified 3872 paths. |
| Boundary and specification checks | `npm run test:architecture` and strict OpenSpec validation | Passed. The architecture checks resolved 65 JavaScript and 114 Python modules, exercised their negative controls and passed 17 script tests. Strict validation passed for 19 items. |
| Guide | Source and render checks using cached mdBook tools | Passed. The rendered Updates section describes the phase count, waiting and recovery. Local links and anchors passed. |

## Semantic and documentation review

Completed phases are observable milestones of the existing Install schema operation. The bar does not measure elapsed time. The observer reads phase transitions and current step labels. Setup controls presentation and the delayed status. Graph changes hide progress for the previous graph. The existing installer still owns session checks, order of mutations and stored verification.

Reviewed the guide's Updates and Install and connect units. The labels and recovery path match the compiled Setup panel. The recovery procedure was exercised in the SDK fixture. No personal graph was modified.

## Apply write-boundary review

The initial and final inventory and SHA-256 snapshots matched for `openspec/specs`, `openspec/system-architecture` and `openspec/catalog.json`. The pre-existing dirty runtime handbook was preserved. The rebuilt unpacked plugin, scoped guide update and migration fingerprints reflect the active working tree.
