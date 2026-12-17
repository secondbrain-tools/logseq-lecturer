# Verification: add-neutral-default-theme

## Integration review and acceptance on 2026-11-24

The maintainer accepted the current Theme. The installed and visual checks below
supply the recorded product evidence. The neutral fallback and appearance rules
were reviewed against the current catalog and resolved resource bindings. Later
catalog and presentation changes refine the originally synced resource and
appearance requirements. The fallback scenario now uses a design available in
a configured catalog. The editable Suite Default reference lives at the
repository root, and the implementation map and guide reflect that location.

Integration checks passed for strict OpenSpec validation, both rendered books,
the dependency graph and its negative controls, all 68 public catalog files,
the migration ledger, approved producer projections and the archived contract
freeze with its 24 shared vectors.

## Current conclusion

Apply is complete: the neutral source/packaged template, fresh fallback, appearance controls, documentation and qualification receipts are implemented and locally verified. The recorded feature checks and full regression suite passed. Requirement sync, implementation-map publication and catalog registration were performed on 2026-11-20; the integration review above records current acceptance. No release or deployment is implied.

## Final checks — 2026-11-20

| Check | Actual result / evidence |
| --- | --- |
| `npm test` | Passed: 470 JavaScript tests, 535 Python tests, 13 Python subtests and 14 root helper tests; all-tests.log. Pytest emitted existing temporary-directory cleanup warnings after successful execution. |
| `npm run check` | Passed: builtin inventory, JS/build checks, frozen producer/runtime contracts, Python/JS dependency graph and documentation sources; check.log. |
| `npm run test:architecture` | Passed: 109 Python modules, 64 JS modules, existing negative/valid controls and 14 helper tests; architecture.log. |
| `npm run migration:check` | Passed: 3,872 imported files and 59 reviewed destination changes; migration.log. Updated only this change's ledger entries, preserving prior work. |
| Generated-browser neutral test | Passed for default/profile/custom variants, including metadata font, nested/ordered/hidden markers, all eight decorated table variants, explicit backgrounds, bare footer and captured assets; browser.log and browser-results.json. |
| Focused normal export/performance/background checks | 38 passed; qualified-tests.log. Strict source receipt checks: 8 passed; receipt-tests.log. |
| Template qualification proof | Passed with actual emitters, captured resources, PDF compilation/text extraction and 12 capability cases; qualification/templates.json. Sealed receipt is additive, not a rewrite of historical receipts. |
| Wheel build/install | Final wheel built with `uv build --wheel --out-dir /tmp/neutral-wheel`; wheel.json records its digest. Installed with normal dependencies into /tmp/neutral-runtime. |
| Installed-only smoke | Passed HTML rendering, PDF compilation, and strict capability/resource/implementation hashes from installed resources; installed-smoke.log. No source app or reference worktree was imported. |
| Configured books and documentation checks | Both configured books built; source and fresh rendered links/anchors passed via selected docs-check.py; docs-full.log. Inspected theme guide and handbook output. Existing mdBook/mermaid version warning is non-fatal. |
| Strict OpenSpec | Selected change passed; openspec-change.log. Global command has exactly the unrelated missing-delta failure for simplify-authoring-ribbons; openspec-all.log. |
| Protected baseline and original design | Before/after protected snapshots match. Original standard-vscode files are unchanged. New source/package parity covers 48 files; theme-package-parity.json. |
| Diff whitespace | Scoped `git diff --check` passed. The exact vendor file permits its qualified CRLF bytes through a targeted attribute, without a broad exception. |

## Basis

Starting revision and dirty inventory are recorded in evidence/revision.txt and evidence/dirty-before.txt. Protected baseline hashes are in evidence/protected-before.json. The reference comparison is in evidence/reference-comparison.json: the suite native adapter is the implementation basis; the external worktree is reference evidence only.

## Required resource repair

The first real document compile rejected the pre-existing imported jogs/0.2.4/license.html: HEAD and working copy both hashed ff22a08aa2fa1cce7106604e6175dba617e354b224a0a976c7a567f39ddab289, while the unchanged package manifest requires 2ed30acaf1fa9138c59287b59bdddf91c2a2638cd55305790e124f7a660935de. Restored only that file from the supplied reference worktree after verifying its exact expected hash. No integrity check or manifest was weakened; the runtime does not read the worktree.

## Implementation findings resolved

The new exact template ID needed its own capability receipts; the normal pipeline correctly rejected the unqualified artifact. Ran the existing template proof with `--template suite-default` into change-local evidence, then appended the 12 checked cases as a new sealed receipt without replacing the historical receipt files. Real background/performance export tests subsequently passed (38 focused tests). Enabling the optional strict hash check exposed an existing missing `importlib.resources` import in CapabilityChecker; restored that import and the two strict receipt checks pass.

The browser review found title subtitle collapse caused by the bounded-content fitter. The template now keeps title content intrinsic while normal bodies retain fitting. The finish review found profile-font drift in metadata headings; the scoped heading bridge and browser assertion cover it. Both were verified in settled generated-browser captures.

The first book checks found links that did not survive separate-book/README rendering. Replaced them with valid book navigation references. The final source and rendered link checks pass. Initial sandbox attempts could not access toolchains/cache or launch subprocesses; approved reruns used the existing tools. `/usr/bin/pdftoppm` was used because the bundled binary required a newer GLIBC.

## Visual and procedure review

Reviewed default, profile and custom presentation title, list, columns and table captures, including 1440×1000, 940×712 and 900×1200 standard list views. Default surfaces are plain, no I prefixes remain, lists retain ordered/unmarked distinctions, and explicit backgrounds win. Reviewed all document pages: default/custom two pages, profile three pages. No inherited notes column, photograph or dotted background remains. PDF custom square markers, profile font/colors and normal pagination are visible. Temporary copied catalogs exercised square bullets, optional heading decoration and a declared local background. No live graph was written.

The Impeccable detector emitted nine warnings on inherited table accent borders (seven side-tab and two rounded-accent findings). Retained these reference table variants intentionally to preserve their visual grouping; they are table design treatments, not newly introduced decorative UI cards. The new callout uses a thin complete outline. The finish review's sole material fix was the font bridge, now covered by the final browser assertion. No broader visual identity change was made.

## Integration and release limits

Requirement sync, selective implementation-map publication and catalog registration were performed on 2026-11-20. The newer Authoring map sections were preserved. No maintained model, glossary definition or ADR status was changed. Source and packaged standard-vscode bytes are preserved. The new artifact has 48 byte-matched source/package files (theme-package-parity.json). No release-platform qualification, shared-store publication or deployment was performed. The current global strict OpenSpec validation passes.


## Integration progress — 2026-11-20

The requirement delta was merged into its maintained capability. `openspec validate --specs` and `npx --no-install openspec validate --all --strict --no-interactive` passed. Documentation source checks passed; the full documentation check could not build either book because the mdBook toolchain download failed DNS resolution. Fresh rendered-link checks remain outstanding. Closure has not been established; release qualification and product acceptance are not inferred from these structural checks.
