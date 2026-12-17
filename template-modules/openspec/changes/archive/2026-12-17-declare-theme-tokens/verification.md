# Verification: declare-theme-tokens

## Integration review, 2026-12-17

The maintainer accepted this change for the integration batch on 2026-12-17. The requirement deltas and mapped publications were reconciled with the local baseline.

Reviewed requirement and scenario coverage in `command-line-automation`, `neutral-default-theme` against the approved deltas and the adjacent requirements.

Reviewed mapped publication and reconciliation paths.

- `docs/migration/destination-changes.json`
- `openspec/catalog.json`
- `openspec/specs/suite-foundation/architecture/ADR-suite-018.md`
- `openspec/specs/suite-foundation/architecture/implementation-map.md`
- `openspec/specs/suite-foundation/domain-model.md`
- `openspec/system-architecture/SUMMARY.md`
- `openspec/system-architecture/adr-suite-018.md`
- `openspec/system-architecture/architectural-decisions.md`
- `openspec/system-architecture/glossary.md`
- `openspec/system-architecture/implementation-map.md`

- Reviewed the shared requirement with ship-fonts-with-themes and applied the later implemented rule while preserving the other named scenarios.
- Rendered the bundled Theme with the real composition resolver, materializer, Presentation renderer and Chromium. Inspected the title, Chapter roadmap and standard Card Slides. The accent marks, header and link colors, footer layout and text were legible with no overlap at 1280 × 720.

Batch checks used the installed OpenSpec 1.13.2. Strict validation passed for all 19 maintained specs. The project architecture gate passed both module scans and 90 script tests. The migration check verified 3,872 imports, and the project check verified packaged contracts and 24 shared contract vectors. Both configured books built with the cached toolchain. The selected schema checker passed the source checks and verified anchors and links in the fresh local HTML. The Mermaid preprocessor reported its existing version warning. Product evidence and limits from Apply are recorded below.

## Apply conclusion
Apply ran on 2026-12-15 on branch `fix-demo-graph-findings`, on top of `d387de8`, together with `ship-fonts-with-themes` in the same uncommitted checkout.

- **Delivered:** tasks 1.1 to 7.1. Every scenario of the two added requirements and of the modified requirement is proved by an automated test: native tests in `apps/lecturer-app/tests/native/test_theme_tokens.py`, `test_diagnostic_text.py` and `test_cli_catalog.py`, and browser tests in `apps/lecturer-app/tests/e2e/production-specs/theme-tokens.spec.mjs` against decks that `apps/lecturer-app/scripts/theme_tokens_fixture.py` renders with the real catalog, composition resolver, materializer and `PresentationRenderer`.
- **Changed in Apply:**
  - Composition failures reached the user before this change as `TARGET_INPUT_INVALID` with the message text (task 1.2). `NativeProcessor` now passes the error's `params` into the Diagnostic at its three catch sites, so the three token codes keep their own code and readable text.
  - `THEME_TOKEN_INVALID` has two sources, a Theme manifest and the field **Theme extensions**; its text names the source through the parameter `source`.
  - The Themes page got the subsection "Set Theme tokens" (task 6.1, whole-page reading). The section title "Change colors through a Design profile" now also covers Theme font and Theme extensions; it was kept, so that existing links stay valid.
- **Corrected after the first delivery (decided by the lecturer on 2026-12-15):** an undeclared token is a warning instead of a failure; see `proposal.md`, "Decisions and risks". The tests were changed first and failed. `test_generation_notices.py` generates a Presentation with a misspelled token through `NativeProcessor` and reads the warning from its report. After the correction the app tests ran with 1180 passed and 3 failed: two receipt tests, which pass since the receipt was sealed again (`slide-footer-b30db9769321cef0.json`), and `test_tooltips.py::test_a_tooltip_follows_keyboard_focus`, whose module this change does not touch.
- **Limits:**
  - The test with an older template copy covers the check of the Publication. `remove-capability-receipts` made the generation of copies possible and tests it.
  - No processor-level test shows that a token value of the wrong type keeps the previous committed output. The evidence is that `ThemeTokenError` is a `TemplateArchitectureError`, which `NativeProcessor` already reports before anything is committed.
  - The browser tests compare sizes, insets and colours; no test judges a Slide as a whole. The lecturer looks at a generated Presentation with the bundled Theme before the change is closed (tasks.md).
  - The receipt sealed for this change alone was replaced by the receipt of the combined state (see 4.3).
- **Protected paths:** unchanged, 56 of 56 entries match `evidence/protected-snapshot-before.sha256`.
- **Integration:** pending; see `integration.json`.
- **Acceptance:** this record does not grant acceptance.

## Apply results

| Task | Check | Result |
| --- | --- | --- |
| 1.1 Snapshot | `sha256sum` of every file under `openspec/specs`, `openspec/system-architecture` and of `openspec/catalog.json`, before the first edit | 56 entries in `evidence/protected-snapshot-before.sha256`. |
| 1.2 Readable texts | Reading `app/authoring/diagnostic_text.py`, `app/native_processor.py`; `tests/native/test_diagnostic_text.py` | Texts live in `MESSAGES` of `diagnostic_text.py`, tested in `test_diagnostic_text.py`. Finding: composition failures lost their code (see "Changed in Apply"). |
| Tests first | `test_theme_tokens.py` before 2.1; `theme-tokens.spec.mjs` before 4.2 | The native tests failed on the missing declarations; the browser tests failed in `beforeAll` with `THEME_TOKEN_UNKNOWN: larger / slide-text-size / suite-default`, because the Template declared no tokens yet. |
| 2.1 Declare and resolve | `test_theme_tokens.py`: inheritance and replacement, misspelled token, wrong type, the other output, five invalid declarations, a Template without declarations | Pass. |
| 2.2 Texts | `test_diagnostic_text.py`, `ThemeTokenTextTests` (3 tests) | Pass. |
| 2.3, 3.5 Architecture | `npm run test:architecture` | "160 resolved modules; 39 explicit legacy edges; no new violations"; 72 tests OK. |
| 3.1 Design profile | `test_theme_tokens.py`: replacement through **Theme extensions**, wrong extension value, other extension data | Pass. |
| 3.2 Delivery | `test_theme_tokens.py`: custom properties and `theme.json` of the Presentation; a Document Theme module that reads `theme.tokens.at("rule-colour")`, compiled by the Typst binding | Pass. |
| 4.1, 4.2 Suite Default | `theme-tokens.spec.mjs` (5 tests); `test_suite_default_stylesheet_fallbacks_equal_the_declared_defaults` | 5 of 5 pass. The first run hung because the test looked for `.pub-body p`; a paragraph's text sits directly in `.pub-body`. The selector was corrected. |
| 4.2 Existing look | `suite-default-look`, `neutral-theme`, `content-fit`, `presentation-templates` (32 tests) | 31 pass. "presentation contents fit their placement and preserve link and focus order" fails as it did before `refresh-suite-default-slides` (its record, task 1.2): it expects the heading colour of a fixture Theme. No expectation was changed. |
| 4.3 Catalog and receipt | Digests in `builtin-public-inventory.json`; `scripts/migration/vendor_artifacts.py`; `scripts/builtin_inventory.py`; `proof_templates.py --template suite-default`; `vendor_qualifications.py --name theme-fonts --report …/templates.json`; `test_neutral_theme.py`, `test_presentation_templates.py` | 73 files verified; 12 of 12 template cases passed on input fingerprint `fb51446e04f99de6…`; sealed as `app/qualifications/theme-fonts-d802c89e58330931.json` for the state of both changes. An earlier receipt of this change alone, never committed, was removed. 32 tests pass. `docs/migration/destination-changes.json` declares the new hashes of the changed imported files. |
| 5.1 Catalog query | `test_cli_catalog.py`: "Look up what a Theme can set" in JSON and text, "Look up what a Theme sets" | Pass. |
| 6.1, 6.2 Documentation | `user-doc/themes.md`, `user-doc/command-line.md`, Suite Default `README.md`, `MODULAR_TEMPLATES.md`, `todo.md` A16; `test_the_manifest_example_of_the_user_guide_resolves` | The page's manifest example resolves with the values the page states. |
| 7.1 Full checks | See "Full checks" | See there. |

## Full checks

The runs cover the state of both `declare-theme-tokens` and `ship-fonts-with-themes`, on 2026-12-15.

| Check | Result |
| --- | --- |
| `npm test` | 1155 of 1158 app tests and 140 subtests passed; the plugin, Demo tool and script tests passed. Two failures in `tests/native/test_staged_runtime.py` expected `resources/theme.json` without the new member `tokens`; the expectation now includes `'tokens': {}`, the intended output of this change. The third failure ran against an older copy of `test_theme_fonts.py` that was edited during the run. After the fixes both files pass (25 tests). |
| Production browser suite (`tests/e2e/production.config.mjs`) | 49 of 68 passed. None of the 19 failures is caused by these changes: 12 stop in `tests/e2e/runtime.mjs` because `apps/lecturer-plugin/config/authoring-scope.js` differs from the frozen input snapshot since `b9797ba`; 5 open proof outputs under `output/migration-proofs/` (m702, m801, m803, m804, m905) that do not exist in this checkout; "presentation contents fit their placement…" fails as recorded before; "Suite Default loads its table styles and bundled presentation fonts" expects separate `topic-*-table.css` files, which are combined since `cd1c823` (2026-12-04). That test also expected the Template's `.woff` file of Source Sans Pro; it now also accepts the declared `.ttf`, because a generated deck loads the family through the generated `@font-face` rules. The new `theme-tokens` and `theme-fonts` files pass, 11 of 11. |
| `npm run demo:check` | Passed (7.2 minutes). |
| `npm run check` | Passed. |
| `npm run test:architecture` | No new violations. |
| `npm run migration:check` | "Import: 3872 files verified, 379 reviewed changes". |
| `./scripts/book.sh build`, `docs-check.py --source-only`, `docs-check.py` | Built; sources, links and anchors verified. |
| `npx --no-install openspec validate --all --strict` | 45 passed, 0 failed. |
| Protected snapshot | 56 of 56 entries unchanged. |
