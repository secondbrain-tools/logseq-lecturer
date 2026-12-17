# Apply verification

## Integration review and acceptance on 2026-11-24

The maintainer accepted the Theme migration. Native fixture applications
verified the independent and combined desktop overrides, reset paths, catalog
refresh, incompatible Theme handling and watcher flow. The App Components
acceptance separately exercised both production App Presets through real
desktop export with the Esslingen Presentation Theme still selected. See the
[App Components evidence](../2026-11-24-add-native-app-components/verification.md#evidence-from-2026-11-23).
Together these results cover the migration acceptance. The example app export
evidence exercises the native component path that replaced the earlier legacy
mounts. AppImage product acceptance is based on the maintainer's manual testing.

The protected specification, architecture and catalog snapshot matched after Apply. The public inventory check verified 68 files. Local Themes and related resources are outside that inventory.

Integration checks passed for strict OpenSpec validation, both rendered books,
the dependency graph and its negative controls, all 68 public catalog files,
the migration ledger, approved producer projections and the archived contract
freeze with its 24 shared vectors.

## Historical one-time output comparison

The baseline proof compiled the original four document designs and generated the Standard Vscode Reveal publication. A separate same-input comparison compiled both legacy and Theme-backed documents using the native payload and the real Typst compiler. It retained the first-page running-header exception and confirmed the header on page two. The Standard Vscode PDF retained the narrower content area and declared the dotted note background.

| Design | Legacy / Theme PDF pages | Page-two rightmost text, legacy / Theme |
| --- | --- | --- |
| HS Esslingen | 8 / 8 | 527.0 / 527.0 pt |
| Standard | 8 / 8 | 527.0 / 527.0 pt |
| Zukunftsspender | 7 / 7 | 555.3 / 555.3 pt |
| Standard Vscode | 9 / 9 | 450.4 / 450.4 pt |

A one-time Chromium inspection confirmed the Reveal fixture content in each export and found the branded rail DOM in the Standard Vscode presentation only. Its source also arranges title content inside a separate banner. The existing Standard Vscode Reveal shell and the presentation-only Native shell therefore remain in place. The existing document-only target restrictions still reject presentation requests.

## Historical compatibility stage

A one-time resolver check verified document replacement for all four IDs and the document app, plugin and runtime sets for all four affected presets. Saved IDs and manifests were retained. The neutral default proof was rerun against the additive page hook. Legacy sources still used for fallback, fixtures or historical tooling were retained. Three unreferenced local backup files were removed after checking current references and confirming that they matched the Git index before removal.

The one-time comparison scripts and output are temporary. No new recurring migration tests were added. The existing composition test was adjusted to expect the migrated document binding and the original selection provenance.

The same-input PDF probe was rerun through the saved legacy IDs after enabling the mappings and reproduced all four measured results. The 35 existing focused tests, the suite check, migration check, protected snapshot comparison and strict OpenSpec validation passed.

## Historical retirement after maintainer approval

The initial transition above is historical. The app-local Template directory
and its five development Templates were removed. The temporary document ID
replacement mechanism was removed from the resolver and Theme manifests. All
four project presets now explicitly select Suite Default and preserve their
other declarations. No user graph or configuration file was rewritten.

One-time catalog verification confirmed that the checkout resolves a single
Template with either the existing local root or both roots explicitly configured.
Each of the five retired IDs produced `ARTIFACT_UNKNOWN` for both targets.
All four presets resolved Suite Default for both targets, and their manifest
lines outside the Template declaration matched the prior revision.

A one-time compile through Suite Default and the local Standard Vscode Theme
produced a nine-page PDF. The publication title appeared once above both
columns. Text occupied both body columns and stayed inside the boundary before
the dotted notes area. The running header appeared on page two. The actual
Reveal browser checks passed for navigation in the shared frame, all nine
table views, independent columns and the bundled Source Sans Pro font. The
focused Python run passed 49 tests. The package inventory verified 68 public
files, and the migration check verified 3,872 imported files with 110 reviewed
changes. The architecture check resolved 111 modules with 31 existing legacy
edges. Both configured books built and passed source and rendered link checks.

The final Publisher Python run passed 441 tests and 23 subtests. It reported
existing upload deprecation warnings and temporary-directory cleanup warnings
after the run. The protected snapshot matched at the end of Apply. AppImage
execution remains the maintainer's manual check.

## Desktop Theme and App Preset selection

The Tk flow ran in an isolated display with a captured Logseq fixture and
controlled Design profile fields. An isolated package applied the pending
Title Slide Style contract from `modularize-presentation-appearance` to
exercise the Esslingen Theme. The test used the real Publisher export and
watcher. It committed Reveal exports with two native fixture apps and
inspected their captured client scripts. It exercised Theme-only and App
Preset-only overrides, both together, individual and shared reset, search,
catalog refresh, and the unchanged Design profile fields. The advanced
Template override remained active through reset and the Generate button
remained visible at the default window size. A document-only Theme produced
the expected target diagnostic when selected for Reveal.

Catalog and resolver checks verified that all four local presets kept their
IDs, general Presets were excluded from the new choice list and remained
resolvable, and an App Preset preserved an independently selected custom
Template. The two production examples selected the intended app IDs but
could not commit a Reveal export. Their legacy mount declarations produced
`COMPOSITION_NATIVE_APP_MOUNT_UNQUALIFIED`. Positive acceptance for LLM
Explainer and ANN Demonstrator remains open.

`npm test` passed 483 plugin tests, 441 Publisher tests with 23 subtests,
and 15 suite tests. A separate virtual-display run passed 14 existing Tk and
startup tests. Architecture checks and their negative controls passed, the
public inventory verified 68 files, and both configured books built with
source and rendered local-link checks. `npm run check` still stops at the
producer `schema-manifest.json` projection drift from the pending Title Slide
Style revision. Protected paths were checked against the pre-Apply snapshot.
The AppImage remains a separate manual check.

## Earlier desktop Theme selection

An isolated Tk run verified the two target lists, the Both label,
automatic following, preservation of an explicitly selected sibling Theme,
independent reset, shared reset, search and catalog refresh. The old shared
`hs-esslingen` selection restored only in the Document list. A saved-state
regression also confirmed that an automatic follower survives a restart.

The normal desktop export path committed a single generation with the
`esslingen-presentation` Banner and Reveal edges and a compiled
`hs-esslingen` Typst PDF. Auto Generate picked up a switch to
`standard-vscode` and committed its document page module and PDF. The
existing Tk async regression passed on the virtual display. Architecture,
public inventory, migration checks and both configured books passed. The
existing legacy application mount qualification remains open.

## Explicit shared Theme selection

Generated mouse press and release events in real Tk widgets verified that
single-clicking Default preserves the other list's HS Esslingen selection.
Double-clicking Default in either list sets both outputs to Default.
Double-clicking the Reveal-only Esslingen Theme leaves the Document choice
intact. Later single clicks and resets affect only their own lists. The
combined Reveal and Typst export and Auto Generate document switch passed
again. The nine focused regressions and the existing Tk async test passed.

## Legacy Typst heading appearance

The desktop catalog query lists `legacy-typst-headings` for Document.
The resolver rejects that ID for Reveal. The publisher captured the heading
module from the local catalog and compiled the same fixture with Default
and Legacy Typst Headings, including a two-column export with the legacy style.
Rendered page inspection confirmed the 16.1 pt chapter headings with a red
left rule, the thinner blue-gray rule on sections and Markdown level-two
headings, and the original 20 pt publication title. All six PDF bookmarks
retained the same order and hierarchy across the three exports.

Architecture checks and negative controls, strict OpenSpec validation, public
inventory and migration verification passed. Both configured books built and
passed source and rendered link checks. The protected paths matched the
pre-Apply snapshot. The focused Python run passed 16 tests and failed both
strict neutral qualification receipt checks. Their implementation hashes
already differed from the checkout before the heading change. The suite check
stopped at the existing Authoring `schema-manifest.json` projection drift.
The suite test wrapper passed the 43 plugin tests before reaching a read-only
uv cache. A direct Publisher test run passed 444 tests and 23 subtests, skipped
four, and reported the same two qualification failures plus seven failures and
four setup errors in local-server tests blocked by socket permissions.
