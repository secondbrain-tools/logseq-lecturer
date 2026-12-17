# Design: Review distributed dependencies

## Approach and decisions

Keep a reviewed input inventory in `licenses/review.json` with local upstream notices and pinned source references. Generate the SBOM, notices and source indexes from it. Keep observed package facts independent so that an automatic refresh cannot approve new code. The proposed artifact names and behaviors belong to the two deltas. The earlier standalone audit is a discovery aid only.

Start with the actual grant in LICENSES.md and the component license files. Record license expressions, alternatives actually selected, exceptions and any additional conditions per use. Resolve ambiguous grants with maintainers or rights holders before approval. In particular, do not infer an “or later” grant from the GPL example text. Evaluate compatibility separately for app combinations, independent plugin distribution, fonts, exported scripts and optional integrations. Review inherited notices even for permissive code. Keep the contributing author's output separate from code copied into it.

Use the same unmodified GPLv3 text for both products. Declare GPL-3.0-only in Python and npm metadata and verify it in the packages. The plugin README identifies the matching source archive, which includes the plugin sources and build scripts. Preserve the Tabler Icons MIT notice in the ZIP.

## Hexagonal realization

### Review every dependency change and qualify materials / suite tooling

- Extend `scripts/suite.py:main` for pre-build checks and add a post-build check after `npm run build:appimage` in .github/workflows/ci.yml. Compose the same proposed `scripts/license_review.py:review_dependencies` from `scripts/release.py:candidate` and `verified_candidate`. The latter runs in read-only mode. The pure comparison takes immutable reviewed and observed records and returns matched components or scoped failures. It has no filesystem or subprocess dependency.
- Suite tooling owns the input and result shapes described in the CI delta. Bind proposed `scripts/license_inputs.py:collect_inputs` and `inspect_products` to read pyproject.toml, uv.lock, package.json files, package-lock.json, toolchain pins, catalog, vendored manifests, source changes and packaged bytes. Compare against the PR base as well as current records. Record dependency paths and review of changed upstream terms even on unchanged version strings. Use review records with reviewer identity and evidence tied to exact inputs. Require human review through the existing PR process. CI can check record consistency but cannot establish authorship or grant rights.
- Inspect wheel, sdist, plugin ZIP, launcher and extracted AppImage separately. Trace generated and minified code to inputs, recipe and digests. Account for stripped output using pre-strip evidence and final hashes. Require matching upstream build records for embedded components, including Typst crates, Jogs WASM, Pillow codecs, CPython, Tcl/Tk and the AppImage launcher. Package lists, filenames and binary strings alone cannot establish closure. Reconcile unmatched inputs and outputs, document justified exclusions and fail closed on missing provenance. No automatic exemption follows from a package manager's development flag.
- Proposed `scripts/license_materials.py:render_notices`, `build_sources` and `write_sbom` consume accepted records. Use a pinned local CycloneDX schema with its references. Record stable per-component references and relationships, with separate roots for the four product files. Escape third-party text and validate external URLs. Package required texts locally. Check Tcl/Tk license.terms, IJG and FreeType credits, Apache NOTICE files, font redistribution and reserved names, and the precise MPL source basis. Review PyQt, Qt and Chromium separately if selected.
- Build from approved inputs in staging. Limit source archives to reviewed paths and verified upstream sources. Include patches, build recipes, installation scripts and retrieval instructions. Exclude credentials, private graphs, caches and unrelated checkout files. Keep the Python sdist intact. Separate the launcher source archive from app sources. Use tar.xz to avoid existing catalog checks on every tar.gz. Check archive paths and links before isolated extraction. Compare delivered contents against reviewed hashes and exercise the source procedures.
- In `scripts/release.py:artifacts` retain the four product hashes and add a separate companion digest map to candidate.json via `candidate`. Include the review digest. Generate external materials after product hashes are final. Avoid self-references by keeping final file hashes outside embedded notices. Stage the complete set before committing candidate.json last. On failure invalidate pending promotion, report discrepancies and leave no partial candidate eligible. Repeat runs on unchanged inputs produce stable materials. `qualify`, `native`, `check_receipts` and `check` verify candidate identity, include companion coverage via the candidate digest and extend release-manifest.json and SHA256SUMS. Transfer the same bytes across .github/workflows/release.yml jobs. A relink test uses an isolated copy and never replaces the candidate.
- Source dependencies point from the suite and release entry points to pure review and concrete I/O modules. Adapters may import review types. The pure module may import neither adapters nor application packages. Generated metadata is data only. No plugin runtime import crosses into Python.

### Read license notices / desktop delivery and exported resources

- Add `Help › Third-party licenses` beside About in `apps/lecturer-app/app/gui.py:PresentationApp.create_menu`. Bind proposed `show_licenses` to a Tk reader in `app/ui/licenses.py` with packaged data loaded via importlib.resources and an explicit HTTPS opener. The reader filters names and licenses locally and displays selectable plain text. It reports missing resources in the dialog. No network, server, graph or build tool is needed to read notices.
- Generate shared data before wheel and sdist assembly via `scripts/suite.py:build` and package it under `app/licenses/` in pyproject.toml. Distinguish declared wheel requirements from shipped code. Layer AppImage-only notices via `scripts/appimage.py:main` in a separate resource next to the installed package without mutating the wheel or shared cache. Check the installed paths after relocation. Preserve the plugin ZIP allowlist by including any plugin-specific notices in its existing LICENSE payload via the packaging step.
- Verify `app/renderer/runtime.py:runtime_resources` and `app/template_architecture/materializer.py:check_declared_resources` against actual generated output. Carry required notices through the existing resource declarations and approved catalog workflow. Do not copy user content into the release inventory. Keep resource presentation in adapters. Existing Publishing and Authoring use cases and contracts remain unchanged.

## Delivery slices and risks

The following design describes the release path as well as local checks. The 2026-12-17 split assigns native evidence, mounted execution and the production workflow runs in the verification strategy to `complete-release-license-qualification`. Local coverage includes package inspection, extraction, failed approval and simulated receipt mutations. See verification.md for observed results.

First reconcile current inputs and baseline gaps. Next package notices and test installed access and exports. Then generate release materials and enforce both workflows. Reject older candidates lacking companion hashes for new promotions. Keep archived evidence unchanged. Roll back by restoring the coordinated previous tooling and product inputs and qualifying afresh. Do not bypass missing evidence. Unavailable native provenance, unresolved rights or a failed launcher rebuild block qualification and need maintainer resolution.

## Publication and reconciliation mapping

| Source / inspected basis | Action / proposed section or draft | Maintained target / section | Required check |
| --- | --- | --- | --- |
| Both change-local specs and the existing four-name rule | Merge the two deltas separately during integration. | openspec/specs/suite-distribution/spec.md and openspec/specs/suite-release-ci/spec.md, Requirements | Preserve old scenarios and confirm both Purpose sections still describe coordinated delivery. |
| Hexagonal realization above and verified implementation | Prepare the binding and check updates locally for later publication. | openspec/specs/suite-foundation/architecture/implementation-map.md, Contract and qualification ownership and Required checks | Resolve actual symbols, CI consumers and handbook references. |
| Current deployment page and ADR-suite-002 | Describe product and companion delivery in Apply. | openspec/system-architecture/deployment.md, Deployment | Check the release procedure link and retained deployment boundaries. |

No changes to configuration keys, producer projections, models, API references, glossary mappings or ADR status are planned. Recheck affected indexes and any additional owners discovered during implementation before integration.

## Verification strategy

| Behavior / boundary / risk | Test level and concrete check | Scope / limitation |
| --- | --- | --- |
| Dependency changes | Add pure cases in scripts/tests/test_license_review.py for each CI delta scenario plus changed license, static linkage, missing reviewer, incompatible grant, unchanged and removed inputs. | Human decisions require separate semantic review. |
| Actual packaging | Extend scripts/tests/test_release.py and test_appimage.py. Run real clean builds, scan archives and representative generated exports, validate the schema and compare component sets and notice digests. Inject a hidden library, missing font text, broken source link and modified SBOM. | Exercise both pre-build and post-build paths. |
| Recipient access | Extend scripts/installed_smoke.py and native tests. Search offline in relocated wheel and AppImage installations, read original notices, invoke a link explicitly and simulate missing data. | Check standalone HTML and installed Help separately. |
| Source delivery | Extract both source archives in isolation, build the covered work, compare MPL files and relink a marked libfuse variant. Run the launcher and mount the payload on a FUSE-capable runner. | Extraction alone cannot qualify mounted behavior. |
| Dependency direction | Extend scripts/architecture.py and scripts/tests/test_architecture.py to scan the actual review module and desktop graph, including aliases, type-only imports, re-exports and literal dynamic imports. Inject a forbidden adapter import and reject empty scans. Run npm run test:architecture including the JavaScript graph. | Check generated data separately against product contents. |
| Production wiring | Exercise npm run check, npm test, npm run migration:check, both builds, release:candidate, both mounted Ubuntu jobs, native qualification, release:assemble and release:check. Exercise stale receipts and compare hashes before and after read-only verification. | CI produces a verified bundle only. |

## arc42 views

Use the deployment mapping above. Retain the current navigation and link to the owned implementation map. Stage links needing unpublished sections until integration.

## User documentation plan

| Audience / reader need / prerequisites | Inspected basis | Action / maintained target | Checks / review signals |
| --- | --- | --- | --- |
| Contributors changing packages or vendored files | README.md and LICENSES.md | Extend LICENSES.md with the intake checklist and link it from README.md development guidance. Document GPL-3.0-only for both products and retain upstream grants. | Follow an example transitive upgrade and a copied script through review and remediation. |
| Maintainers with pinned build tools and FUSE | user-doc/releases.md | Update Build once, Publish manually, Scope of qualification and Review the public catalog together. Identify source archives, checksums and publication responsibilities. | Rehearse locally from clean inputs through verification. Inspect the proposed download set without publishing. |
| Installed users offline | user-doc/README.md | Add the verified Help route and source retrieval to Maintain the installation. Keep the existing release guide navigation. | Follow the instructions on both installations. Check accessibility and avoid duplicating maintainer rules. |

Use book-builder.toml and the selected book configs. Build both books and run docs-check.py with and without --source-only. Check external references separately. Review complete pages, navigation, overlapping instructions and warnings at the action. Record reasons for exceptions and distinguish rendered links from tested procedures.
