# Impact: remove-capability-receipts

## Reviewed baseline

- `d387de8` with the uncommitted work of `declare-theme-tokens`, `ship-fonts-with-themes`, `add-date-format-setting` and `fill-slide-footer-from-publication`, read on 2026-12-15.
- A comparison of one Publication generated with and without the check: 87 of 88 Presentation files and the Typst source were identical. `index.html` and the PDF also differ between two runs with the check. The Publication used no reduced PDF form; for those, the conditions in `typst_renderer.py` and `typst_tables.py` were read.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `neutral-default-theme` | Owner | Added requirement | "Copy a bundled template" covers the copy and its selection; its scenario promises later exports, but no requirement states that a customized template can be generated. |
| `suite-foundation` | Consumer | Unchanged baseline | The unsynced delta of `treat-proof-logs-as-development-output` describes sealing a receipt. Its integration must drop that part. |
| `generation-notices` (unsynced, `report-only-real-generation-problems`) | Consumer | Unchanged | Its notices keep their codes and severities. |
| `suite-distribution` | Consumer | Unchanged | "Qualify the exact component pair" concerns the release receipts. |

## Affected code and documents

| Target | Disposition |
| --- | --- |
| `app/qualifications/`, `app/template_architecture/capabilities.py`, `scripts/migration/vendor_qualifications.py`, `scripts/migration/qualify_native_inputs.py` and their tests | Removed |
| `app/native_processor.py`, `app/template_architecture/input_resources.py`, `app/performance.py`, `pyproject.toml` | Receipts, claims and accepted-input bindings removed |
| `scripts/installed_smoke.py`, `scripts/check_presentation_install.py`, `scripts/migration/check_release_package.py`, `scripts/migration/proof_templates.py` | Receipt parts removed |
| `apps/lecturer-app/README.md`, `app/contracts/README.md`, `MODULAR_TEMPLATES.md`, `user-doc/themes.md` | Updated |
| `openspec/specs/suite-foundation/architecture/implementation-map.md` | Protected; mapped in `design.md` |

## Slide reference impact

- `apps/lecturer-app/app/native_processor.py` no-impact — The capability check and its results are removed; the check that each Slide reference agrees between the outputs and the planned Slides are unchanged.
