# Verification for optional Generation history

## Current conclusion

Direct publication is the default in the desktop, watcher and CLI composition. The caller can enable Generation history in Output Settings or YAML. Verified direct builds, live Preview, retained pins and the existing history mode share the configured readable Current build paths. A failed combined Typst export and a simulated installation interruption preserved the preceding completed build. The direct publication requirements and companions are integrated into the maintained foundation baseline.

## Evidence on 2026-12-04

- V1 used the native fixture and real Typst 0.15 compiler worker with the Linux CPython 3.13 environment. It checked the default, history opt-in, unchanged revision reuse, a missing stylesheet, changed PDF names, retention of an enabled unrequested PDF, historical rehydration, independent unrelated files, an interrupted installation recovered by a fresh reader, and a superseded direct job fenced across publication modes. The targeted compiler-failure test passed after correcting the test to expect the process boundary's `CompilationError`.
- V2 exercised the in-process and detached loopback services. Direct previews register per-client resource proofs, serve matching unchanged bytes, and reject old requests for changed bytes. The runtime can bind to a direct Presentation and an old direct token no longer provides configuration after a Presentation rebuild. Old history remains accessible through pinned routes. The first-Preview regression exercised the desktop entry point and verified that it only generated HTML. Three Chromium checks in `preview-status.spec.mjs` passed, including live direct and history updates, the numbered position clamping to the remaining slide, and old image URL behavior. The initial local Chromium runner required the cached 1228 executable to be selected explicitly.
- V3 used an offline wheel, installed CLI and desktop composition, and Logseq DB 2.0.2 with a separate graph profile and pinned extension inputs. Both export modes generated readable stable HTML and real PDF files. The desktop enabled and disabled history while retaining readable paths and a usable earlier pin. A temporary Tk configuration verified that the installed **Keep generation history** checkbox saved and reloaded both values. Actual workload measurements are recorded below.
- V4 verified the real Python module graph and the negative control for a concrete direct publisher imported into the lifecycle. The project contract and architecture checks and strict OpenSpec validation used the existing frozen inputs. The configured arc42 and user books built with cached mdBook 0.5.4 and Mermaid 0.17.1. The source and rendered checks cover the locally mapped documentation. The user guide includes the verified setting, Preview behavior and recovery steps. The Runtime page links the Publishing implementation map. Requirement, model and ADR changes remain in the OpenSpec overlay.

The complete `npm test` run passed 527 plugin tests, 562 Publisher tests with 70 subtests, and 27 orchestration tests. `npm run migration:check` verified 3,872 imported entries. The working tree retained its pre-existing Preview, layout and Logseq changes.

## Performance sample

The installed export probe follows the same Publication through a first export, an unchanged request, and the same title edit in both modes. Elapsed time includes CLI startup, host reads, planning, Typst compilation when needed, and installation. Published bytes count new or replaced regular files in the Current build and retained Generation folders. The count excludes resource-cache objects, temporary staging, journals and filesystem metadata. The browser check measures from commit acknowledgement to a visible slide and verified image in Chromium. These isolated single-workload samples measure the observed runs and do not establish a general speed improvement.

| Mode | First export | Unchanged | Title edit | Published bytes for first / unchanged / edit |
| --- | ---: | ---: | ---: | ---: |
| Direct | 9.138 s | 2.821 s | 5.114 s | 12,879,679 / 0 / 28,460 |
| History | 8.634 s | 3.396 s | 6.270 s | 14,333,980 / 0 / 1,482,813 |

The final Current build occupied 12,879,731 bytes. The two retained Generations occupied 2,908,654 additional regular-file bytes, excluding shared cache objects. The Chromium sample took 581 ms in direct mode and 482 ms with history, including verified image retrieval.

## Protection and integration

Starting revision was `2eae17b` with pre-existing local changes in the Preview, readable layout and Logseq host overlays. SHA-256 snapshots of the maintained specs, ADRs and catalog, including the already-dirty implementation map and suite foundation baseline, matched before and after Apply. Frozen runtime contracts passed verification. The Apply snapshots are historical evidence. The later authorized integration updated the maintained requirements and companions described below.


## Authorized local integration on 2026-12-04

The user approved merging and publishing both output changes, then archiving them locally. Review preserved the existing Logseq DB capability changes, kept all baseline and delta scenarios, and reconciled readable allocation with optional history. Direct publication and history share the Current build location policy. Sequential Generation names and mixed-layout retained lookups apply to history mode. The larger Preview performance qualification remains an active change.

Published the location and mode clauses of the lifecycle contract, the Current build and process definitions, the native composition and adapter mappings, and the two accepted decision records. Reconciled the glossary, handbook navigation, catalog, configuration reference and reporting guidance. The implemented symbols and installed evidence were compared with the maintained requirements and bindings. Frozen runtime schemas and historical proofs retained their existing contents.

Strict OpenSpec validation passed. The project check passed, including frozen runtime contracts, Python and JavaScript dependency checks, and source documentation. Migration snapshot verification passed. Both configured books built, and rendered link checks and explicit tests of the new ADR and model anchors passed.
