# Ribbon text saves verification

## Current conclusion

The outline and inspector submit changed text when the author leaves a field using Tab or the pointer. The shared Authoring queue serializes writes and acknowledges individual draft revisions. The existing field handlers still validate and read back native values. The exact interaction from the original report was unspecified. The source review confirmed that overlapping exclusive operations are rejected, and the new regression coverage exercises the ordering and draft lifecycle.

The suite baseline, maintained model, ADRs and catalog were hash-checked against the Apply snapshots.

## Integration review on 2026-11-24

Both guarded-editing requirements and the ribbon binding are integrated. The
contextual requirement links to the guarded-editing anchor. The map records the
single RibbonSaves instance bound in main.js, the text focus adapter and the
guarded save boundary. The runtime, building-block and Edit publication
guidance agree with the native and compiled interaction evidence. The current
ribbon coordinator test file and architecture negative controls passed. The
earlier full-suite sandbox result and targeted rerun are recorded below.

Strict OpenSpec validation passed. Both configured books were rebuilt with
cached mdBook tools and passed source and rendered link and anchor checks.
Architecture, producer contract and migration checks passed.

## Evidence

- The 45 plugin test files passed, including the new coordinator tests for duplicate requests, verified baselines, uncertain failures, discard and graph invalidation.
- `npm run test:architecture` passed. The JavaScript checker resolved 70 modules and its negative controls exercised direct imports, re-exports and dynamic imports from the new application module.
- `npx --no-install openspec validate --all --strict` passed all 20 entries. `npm run migration:check` passed for 3,872 recorded import files. The migration declarations refresh the hashes of the affected working-tree files.
- The full compiled ribbon smoke wrapper passed. It includes the contextual formatting fixture and real composition through the built plugin. The ribbon fixture confirmed text focus departure in both editors and preserved the externally saved caption when it rejected a stale draft. The separate details, layout, explicit write and outline performance fixtures also passed in that run. The standard sandbox prevented Chromium from starting, so the disposable browser harness used the reviewed execution permission.
- Both configured books built with the repository's cached mdBook binaries. Source and newly rendered HTML links and anchors passed; the installed mermaid preprocessor reported a version warning. The runtime and user-guide edits were reviewed against the verified browser interaction. Native coverage and the overall suite result are recorded separately below.

The current bundle fingerprint is `9099505c2877ac27`. Follow-up focused checks passed for bundle consistency, outline refresh and save ordering, including Tab focus on an explicit Save button.

## Native and suite checks

A first native pass verified the existing DesignProfile assignment, override and reset. The header test encountered a rebuild during the run. The contextual test reproduced an outdated Finish editing label after a text save. The code now updates the label when it acknowledges the last draft. A subsequent contextual run passed on the real Logseq host, including typed read-back and pointer or keyboard text commit coverage. The header test exercises successive left and right spacing edits with pointer and keyboard focus moves. An earlier build reported the stored field marker as unset while using the render-time model. The marker now uses the latest verified stored value. The next native run passed both successive spacing edits, then detected a stale external Transition value while focus was on a ribbon tab. Refresh deferral now applies while a text input has focus. The complete native ribbon header/detail test passed on the current bundle, including successive spacing edits and external Transition refresh. The focused compiled ribbon fixture also passed on the current bundle, including inspector conflict preservation.

The first suite runs hit a read-only default uv cache. With a temporary offline uv cache, the suite check completed and the plugin suite passed. The Publisher part of the suite test reported 462 passed, 5 skipped, 9 failed and 4 errors under the sandbox, including permission failures in local HTTP and process tests. All 13 failing or errored Publisher tests passed on targeted rerun with local host access. The complete Publisher suite was run once with sandboxing. The retry covered its unsuccessful cases. Publisher export qualification is outside this save-timing change.
