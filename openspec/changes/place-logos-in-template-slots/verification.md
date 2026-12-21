# Verification: place-logos-in-template-slots

## Baseline review on 2026-12-21

The verification strategy requires trying the institution's real marks in a Theme and a Design profile. Completion of that check has not been confirmed. The existing requirements and scenarios remain in the merged baseline after the Lecture terminology update. Reviewed the affected requirement headings and mapped documentation against the current contracts, implementation map and rendered books. Refreshed the file fingerprints while keeping reconciliation pending. Repository checks cannot confirm the external result.

## Integration review, 2026-12-17

The requirements and mapped publications were integrated. Closure remains pending. The verification strategy requires trying the institution's real marks in a Theme and a Design profile. Completion of that check has not been confirmed.

Reviewed requirement and scenario coverage in `authoring-ribbons`, `neutral-default-theme` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `apps/lecturer-app/MODULAR_TEMPLATES.md`
- `contracts/README.md`
- `openspec/specs/suite-foundation/architecture/implementation-map.md`
- `openspec/system-architecture/implementation-map.md`
- `user-doc/defaults.md`
- `user-doc/themes.md`

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply ran on 2026-12-15 on branch `fix-demo-graph-findings`, on top of `d387de8`, in the same uncommitted checkout as the changes applied before it.

- **Delivered:** tasks 1.1 to 7.1. Each scenario of the four added requirements is proved by an automated test named below.
- **Established at the start (task 1.2):** a Design profile can be a page or a block; its direct children are read in both cases. The other two answers are in `design.md`, "Established during Apply".
- **Corrected in the plan during Apply:**
  - In the scenario "Replace a logo in a derived Theme" the replaced file is shown nowhere, but its copy stays in the generation, because a stylesheet of the Base theme may use it.
  - The type selector offered every block type everywhere. Logo is the first type that it offers in one place only.
  - The proof in a real Logseq uses the Demo harness with a changed copy of the Demo graph source. The Demo graph itself has no logo.
- **Limits:**
  - The browser tests passed on their first run, so they were not seen to fail. The native and plugin tests failed first.
  - The placement of the logo on the PDF page is not measured.
  - No real mark of an institution was tried. The lecturer does this before the change is closed.
- **Protected paths:** unchanged, 56 of 56 entries match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Results

| Subject | Check | Result |
| --- | --- | --- |
| Selection order, image tokens and their failures, Theme extensions, existing logo resources, user guide example | `tests/native/test_logos.py` | Failed first, then pass. |
| Capture of Logo blocks, other children, digest, one image, Logo block in a Slide | The same file, with the repository double and the real target builder | Failed first, then pass. |
| Place, size, long title, dark Slide, hidden decoration, enlarged logo, profile before Theme, content height | `tests/e2e/production-specs/logos.spec.mjs` | 10 of 10 pass. |
| Type, fields, default state, where the type is offered | `apps/lecturer-plugin/tests/logo.test.js`; `npm run test:ribbon` | Failed first, then pass. |
| Choosing the type on an image and storing both fields | `apps/lecturer-plugin/tests/e2e/specs/logo.spec.mjs` in Logseq 2.0.2 | Pass. |
| Complete tests | `npm test` | Pass: plugin 608, Demo tools 63, app 1,260. |
| Production browser suite | Complete run | 79 of 96 pass. The 17 failures are the ones recorded for `add-inverse-slide-variant`; none concerns this change. |
| Logo block in a real graph to both outputs, and a replaced image; Demo graph | `npm run demo:check` | 8 of 8 pass, run for this change together with `retire-image-text-fields`. Earlier attempts did not finish: one exceeded the 45-minute limit while filling an empty graph, one stopped on a Logseq call that timed out, and one stopped because the lecturer's own running Logseq wrote to its folder during the run. |
| Repository | `npm run check`, `contracts:check`, `test:architecture`, `migration:check`, book build, `docs-check.py`, strict OpenSpec validation | Pass. |

The shared case `logo-outside-design-profile` in `contracts/slide-reference-vectors.json` shows for the Lecturer app and the plugin that content below a misplaced Logo establishes no Chapter-start position. It fails in both test suites when the rule is removed from the evaluator.
