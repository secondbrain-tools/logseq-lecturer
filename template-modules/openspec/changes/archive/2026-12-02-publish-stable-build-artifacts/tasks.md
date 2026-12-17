# Tasks for stable build artifacts

## 1. Publish generation through the existing boundary

- [x] 1.1 Snapshot protected sources and existing dirty work. Capture the warm repeat-build baseline from the design. Add a focused lifecycle regression for a content edit followed by a second export. Bind the filesystem writer at NativeProcessor. Verify changed files are installed at stable paths, unchanged resources keep their file identities, and carried and withdrawn targets follow the lifecycle requirements.
- [x] 1.2 Enforce path ownership, generation ordering and cleanup after replacement installation. Verify pre-commit failures, destination conflicts, interruption and changed-only retries against the design's real-adapter cases, including an existing generation store.
- [x] 1.3 Wire the selected desktop Output Directory and CLI destination resolution through the common export entry point. Verify manual, group and automatic paths, the additive report and incomplete-export feedback. Desktop composition, installed-wheel CLI smoke and the native release-candidate checks passed on Ubuntu 22.04. The user reports manual product verification; no additional platform environment is required for this change.
- [x] 1.4 Run the actual Python architecture graph and add a negative control for a concrete build-writer import from the application layer. Prepare the revised change-local architecture map based on actual dependencies.
- [x] 1.5 Compare warm export timings and write volumes against the baseline. If isolation-safe compiler input reuse is needed to realize the intended savings, qualify it using the real compiler as mapped in the design. Record which copies were eliminated and whether overall Generate time improved.
- [x] 1.6 Publish readable graph and publication folder names through the same export boundary. Verify normalized labels, collision resolution, stable paths after rename, and preservation of owned ID-based directories in the real filesystem and installed CLI smoke.
- [x] 1.7 Cut over subsequent exports to readable paths for publications with ID-based output. Verify that the old artifacts and ownership state remain untouched and that an interrupted cutover can resume at the readable path.
- [x] 1.8 Name the current-build PDF from the publication title. Verify reported paths, the title limit, collisions, replacement on rename, and compatibility with the committed generation.

## 2. Documentation and evidence

- [x] 2.1 Update the mapped desktop, CLI, configuration and runtime documentation. Review the complete affected units and navigation and exercise the isolated export and rebuild procedures. Prepare the protected definition, lifecycle contract and decision publication inputs in this change.
- [x] 2.2 Run the suite checks and configured book checks from the design. Compare protected paths to the initial snapshot and preserve unrelated changes. Record actual results, any unavailable test legs and the current verification conclusion in `verification.md`. Prepare `integration.json` with required publication still pending.

## Integration handoff

With separate authorization, reconcile the current baseline, merge the `suite-foundation` requirement delta and publish the companions in the model, design and ADR mappings. Reconcile their dependent definitions, CLI/configuration references, handbook navigation and catalog if present. Record acceptance, semantic and link checks, and fresh closure snapshots. Run the selected schema closure check through the project's closure wrapper before archiving. Deployment is separate.
