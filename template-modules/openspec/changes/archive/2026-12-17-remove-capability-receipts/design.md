# Design: remove-capability-receipts

## Approach

`NativeProcessor._build` binds the native inputs and then renders. The step between them, which required a receipt for each feature of the plan, is removed together with everything that only served it:

- `app/qualifications/` with its package data, `app/template_architecture/capabilities.py`, `plan_features`, `ExportInputs.qualifications`, `TargetBuild.capability_results` and the constructor parameter `qualifications`.
- The bindings of accepted inputs (`AcceptedInput`, `AcceptedInputs`, `input_scope`) and the claims in `bind_native_inputs`. The files that this function adds to an output stay the same.
- `vendor_qualifications.py`, `qualify_native_inputs.py` and `input-qualification.spec.mjs`, which only produced receipts.

Two effects of the removed check are kept:

| Effect | New place |
| --- | --- |
| A declared resource is missing | `check_declared_resources` in `materializer.py`, called by `NativeProcessor._build`; codes `DECLARED_RESOURCE_MISSING` and `DECLARED_RESOURCES_INVALID` with the artifact and the file as parameters |
| Notice `DOCUMENT_ANIMATION_STATIC` | `NativeProcessor._build` adds it to the renderer diagnostics of the Document when the plan contains animated content |

The other notices of the check (`DOCUMENT_LAYOUT_LINEARIZED`, `DOCUMENT_ROWS_NATURAL_FLOW`, `DOCUMENT_PAGINATION_SURFACE_LINEARIZED`, `DOCUMENT_TABLE_PRINT_SURFACE`, `DOCUMENT_VIDEO_STATIC`, `DOCUMENT_DIAGRAM_STATIC`) are reported by the Document renderer for the block concerned. The check repeated them without a block.

The manifest key `capabilities` is removed from Suite Default. The catalog ignores it in other manifests.

## Verification

| Requirement or effect | Test |
| --- | --- |
| Generate with an edited copy | `tests/native/test_template_copies.py`: the real copy operation, then `NativeProcessor.export` for both outputs |
| Miss a declared file | The same file |
| Animated content in the Document | `tests/native/test_generation_notices.py` |
| Suite Default renders | `proof_templates.py`, called by a native test |
| Installed package | `scripts/installed_smoke.py` in the release checks |

## Publication and reconciliation mapping

- `openspec/specs/neutral-default-theme/spec.md`: the added requirement.
- `openspec/specs/suite-foundation/architecture/ADR-suite-020.md`, its handbook page and index entries.
- `openspec/specs/suite-foundation/architecture/implementation-map.md`: remove the paragraph on `CapabilityChecker` in "Template composition and neutral design", and the mention of `CapabilityChecker` in the paragraph on the Title Slide style.
- The delta of `treat-proof-logs-as-development-output`: drop the part on sealing receipts when that change is integrated.
