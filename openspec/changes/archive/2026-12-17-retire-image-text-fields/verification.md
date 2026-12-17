# Verification: retire-image-text-fields

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `authoring-ribbons`, `presentation-contents`, `suite-foundation` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `contracts/README.md`
- `docs/migration/destination-changes.json`
- `openspec/catalog.json`
- `openspec/specs/presentation-contents/spec.md`
- `openspec/specs/suite-foundation/architecture/ADR-suite-019.md`
- `openspec/specs/suite-foundation/architecture/implementation-map.md`
- `openspec/system-architecture/SUMMARY.md`
- `openspec/system-architecture/adr-suite-019.md`
- `openspec/system-architecture/architectural-decisions.md`
- `openspec/system-architecture/implementation-map.md`

- Reconciled the Chapter overview requirement and map with the removal of the two placed Contents image fields.

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply ran on 2026-12-15 on branch `fix-demo-graph-findings`, on top of `d387de8`, in the same uncommitted checkout as the changes applied before it.

- **Delivered:** tasks 1.1 to 6.1. Each scenario of the five requirements is proved by an automated test named below.
- **Established at the start (task 1.2):** a Block background under a Contents block already rendered, and the plugin already had the notice for stored retired values.
- **Found during Apply:** the outline editor kept its notice after a colour had replaced a stored address. The ribbon test failed on it; it is corrected.
- **Limits:**
  - The lecturer's own graphs were not checked. Before the change is closed, the lecturer runs `logseq-lecturer check` on them and reads the list of warnings.
  - The steps for moving an image into a Slide background block were not followed by hand; tests cover their parts.
- **Protected paths:** unchanged, 56 of 56 entries match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Results

| Subject | Check | Result |
| --- | --- | --- |
| Contents fields: no image, two warnings, values kept, no file or web address read | `tests/native/test_retired_inputs.py`, with a repository double and the real target builder | Failed first, then pass. |
| Slide background: colours kept, other values dropped with one located warning, missing file, stored address beside a background block, background behind a list | `tests/native/test_slide_background_color.py` | Failed first, then pass. |
| Warning texts name the replacement | The same file; `tests/native/test_diagnostic_text.py` | Pass. |
| Picture beside a list in Columns and behind a list | `tests/e2e/production-specs/presentation-templates.spec.mjs` | Pass. |
| The same colours in the plugin and the app | `tests/fixtures/slide-background-colors.json`, read by a test on each side | Pass. |
| Ribbon: fields not offered, help, notice, explicit replacement, nothing written on opening | `apps/lecturer-plugin/tests/slide-background-color.test.js`; `npm run test:ribbon` | Failed first, then pass. |
| Complete tests | `npm test` | Pass: plugin 613, Demo tools 63, app 1,281. |
| Production browser suite | Complete run | 80 of 96 pass. The 16 failures were recorded before this change; the seventeenth belonged to the removed test of the retired positions. |
| Demo graph in Logseq 2.0.2, with the three changed Slides | `npm run demo:check` | 8 of 8 pass, run for this change together with `place-logos-in-template-slots`. Earlier attempts did not finish: one exceeded the 45-minute limit while filling an empty graph, one stopped on a Logseq call that timed out, and one stopped because the lecturer's own running Logseq wrote to its folder during the run. One further attempt failed on a mistake in the changed Demo source, which is corrected. |
| Repository | `npm run check`, `contracts:check`, `test:architecture`, `migration:check`, book build, `docs-check.py`, strict OpenSpec validation | Pass. |
