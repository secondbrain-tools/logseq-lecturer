# Verification: Extend installer property read-back

## Local integration on 2026-12-02

The merged Install schema requirement preserves the existing graph identity and reload protections. The current Publisher build passes both the controlled installer tests and a delayed-read probe against official Logseq 2.0.2.

- Tested build `46e001c4e98adac2` in a disposable Logseq DB graph. The production gateway and tag-property adapter read native definitions through the SDK. The fixture held the first tag identity result for 12 seconds. The pending notice appeared at 8,001 ms. Both the native API call and its existing compatibility fallback followed the original query's return, and the stored link was verified at 13,035 ms. The archived evidence records the calls and timing. [Native adapter trace](evidence/native-setup-readback-2026-12-02.json)
- The first probe wrapped the SDK validation error in a test-runner message, so it could not exercise the production compatibility path. The successful probe forwarded the original message. This controlled reproduction used an isolated graph and did not access the user's original graph.
- Reran the installer, tag-property and bundle test files. The existing full installer cases cover property-specific waits, timeout recovery, ordinary read isolation and normal stored schema verification. The user guide's Updates section matches the Setup controls and the Preview changes recovery procedure. Strict validation, architecture, migration and both books' source and rendered checks passed.

## Earlier integration review on 2026-11-24

The Install schema requirement is integrated and retains its existing identity
and reload protections. Acceptance remains pending because the reported delay
on the native Logseq graph has yet to be checked using the revised build.

Strict OpenSpec validation passed.

## Checked basis

The check used the working tree based on Git revision `aa65953`, the revised Install schema delta and the existing Authoring model. The unpacked plugin entry has build fingerprint `5531628ddea97213`. Checks used Node 24.15.0, the pinned TypeScript 5.8.3 bundle compiler and local Chromium.

## Results

| Behavior or boundary | Command or method | Actual result |
| --- | --- | --- |
| Setup DataScript deadline and native tag check | `tests/tag-properties.test.js` in the plugin test run | Passed. One tag definition query was issued before the wait message at eight seconds. No field write had been attempted then. The query returned at 12 seconds, the checked compatibility write ran, and the field link was read back. Ordinary DataScript and other Setup host reads retained the eight-second limit. |
| Scoped wiring and recovery | `tests/installer.test.js` in the plugin test run | Passed. Install / update, Preview changes and Verify stored schema used the Setup gateway. Shared inventory used the ordinary gateway. A 30-second property read-back stall kept the failure checkpoint and the next install reused the property identity found by Preview. |
| Existing plugin behavior | `npm --workspace logseq-plugin-publisher test` | Passed in all 43 test files, including the prior property-specific read-back and delegated outline gateway regressions. |
| Compiled Setup and browser regressions | Delayed tag identity query through the compiled bundle in the SDK fixture and `npm --workspace logseq-plugin-publisher run test:ribbon` | Passed. After 12 simulated seconds the same query resumed, the field was attached, and stored schema verification completed. All six browser smoke scripts passed on this build. |
| Build and project checks | Plugin `build`, `check:build`, `npm run check`, `npm run migration:check` and strict OpenSpec validation | Passed. The build verifier matched the bundle and 67 inputs. The migration check verified 3872 imported paths. |
| Source dependencies | `npm run test:architecture` | Passed with 65 JavaScript modules, 114 Python modules, dependency negative controls and 17 script tests. |
| Source and rendered books | Configured book build and source/full documentation checks using cached mdBook tools | Passed. Local HTML links and anchors resolved, and the revised recovery paragraph appears under Updates. |
| Official Logseq | Isolated native harness | The user supplied the native trace from the earlier build. Verification of the revised build used an SDK fixture. No compatible display was available for an isolated native Logseq run in the shell. |

## Semantic and documentation review

The existing installer owns the lock, graph-session checks and verification. Both gateways in the production wiring use the same SDK. Separate instances give Setup a bounded database read policy while shared outline and inventory callers retain the ordinary policy. Native ownership checks, tag and property identities, API fallback conditions and write verification stay intact. The existing installation definition and glossary link still apply.

Reviewed Install and connect, Updates, and surrounding navigation. The recovery guidance matches the panel labels and the controlled failure and preview. Source and rendered checks establish where readers find it.

## Apply write-boundary review

Compared the inventory and SHA-256 values of all files in `openspec/specs` and `openspec/system-architecture` plus `openspec/catalog.json` before and after the follow-up. They matched, including the pre-existing runtime handbook edit. Regenerated the unpacked plugin from the active sources and refreshed the migration hashes only for the imported files edited by this work.

## Integration handoff at Apply

Review and merge the change-local Install schema delta after separate authorization, then check the guide and current definition links. The domain model, implementation map and decision records are reused. The integration receipt is pending.

## Dated history

On 2026-11-24, bundle `3f0410661c56c214` extended only the property-creation read-back. Unit tests and the compiled Setup fixture confirmed success after a delayed read and safe re-entry after a permanent stall. The first attempt used a private helper that rejected delegated outline reads. Moving it to module scope and adding a regression test restored the six-script ribbon smoke gate. The Publishing suite passed with loopback access, including 475 Python tests, 25 subtests and 17 script tests. The follow-up desktop report showed the narrower deadline policy did not cover the next DataScript failure in field attachment.
