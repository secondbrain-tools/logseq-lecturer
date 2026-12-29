# Verification: add-inverse-slide-variant

## Baseline review on 2026-12-21

The verification strategy requires trying a real branded Theme with edge decoration on an inverse Slide. Completion of that check has not been confirmed. The existing requirements and scenarios remain in the merged baseline after the Lecture terminology update. Reviewed the affected requirement headings and mapped documentation against the current contracts, implementation map and rendered books. Refreshed the file fingerprints while keeping reconciliation pending. Repository checks cannot confirm the external result.

## Integration review, 2026-12-17

The requirements and mapped publications were integrated. Closure remains pending. The verification strategy requires trying a real branded Theme with edge decoration on an inverse Slide. Completion of that check has not been confirmed.

Reviewed requirement and scenario coverage in `authoring-ribbons`, `neutral-default-theme` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `apps/lecturer-app/MODULAR_TEMPLATES.md`
- `contracts/README.md`
- `openspec/specs/suite-foundation/architecture/implementation-map.md`
- `openspec/system-architecture/implementation-map.md`
- `user-doc/themes.md`

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply ran on 2026-12-15 on branch `fix-demo-graph-findings`, on top of `d387de8`, in the same uncommitted checkout as the five changes applied before it.

- **Delivered:** tasks 1.1 to 6.1. Each scenario of the three added requirements is proved by an automated test named below.
- **Corrected in the plan during Apply:**
  - The background of a Slide is in the Design tab, so the control Variant is there too, not in the Slide tab.
  - A control without a stored value says "Use defaults", as the other fields with a Publication default do. It does not show which variant the defaults lead to.
  - An unsupported variant that comes from a default is reported once for the Publication, not once for every Slide.
  - List markers of Suite Default have the text colour, so the scenario with the Theme `campus` checks links instead.
  - `inverse-accent` also replaces the second accent on an inverse Slide.
  - The image of a formula had an opaque white page behind its glyphs, also on standard Slides. `app/media/math.py` now renders it without a fill.
- **Limits:**
  - Formulas are still too small on Slides (`todo.md`, entry A6). That is not part of this change; the branch `fix-demo-graph-findings-2` holds a correction.
  - Code has no language colours on this branch (`todo.md`, entry A15), so the code test covers the surface, the border and the text colour.
  - No real branded Theme with edge decoration was tried. The lecturer does this before the change is closed.
- **Protected paths:** unchanged, 56 of 56 entries match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Results

| Subject | Check | Result |
| --- | --- | --- |
| Rules, manifest key, resolution, notice, generated Slides, Document | `tests/native/test_slide_variant.py` | Failed first, then pass. |
| Colours, frame, branded Theme, photo, callout, tables, Title Slides, Chapter start, formulas, code | `tests/e2e/production-specs/slide-variant.spec.mjs` | All 11 tests failed first, then pass. |
| Existing look | Browser tests of the look, the Theme tokens and fonts, the footer, content fitting and the neutral theme | Pass with unchanged expectations. |
| Fields and placement | `apps/lecturer-plugin/tests/slide-variant.test.js`, plugin `npm test` | Failed first, then pass; 602 plugin tests pass. |
| Choosing and removing a variant | `npm run test:ribbon`; `ribbon-publication.spec.mjs` in Logseq 2.0.2 | Pass. |
| Complete app tests | `npm test` | 1207 passed and 3 failed. The three read the list of tokens or the examples of `user-doc/themes.md`; they were adapted and pass in a separate run of their files. |
| Production browser suite | Complete run | 69 of 86 passed. The 17 failures are those recorded in `remove-capability-receipts`. |
| Repository | `npm run check`, `contracts:check`, `test:architecture`, `migration:check`, book build, `docs-check.py`, strict OpenSpec validation | Pass. |
| Demo graph | `npm run demo:check` | The first run stopped in test 3 with an internal error of Logseq (`Editor.getBlock`) while the build read the graph, as in `remove-capability-receipts`. The second run passed, 7 of 7. |
