# Apply verification

## Integration review and acceptance on 2026-11-24

The maintainer accepted AppImage behavior based on manual testing. This is
manual product acceptance for the change. The maintainer did not identify
the tested AppImage digest or host. The automated mounted AppImage check
remains unexecuted here because the host has no FUSE device. Exact-candidate
qualification and the supported-platform checks remain separate release gates.
The extracted AppImage, package inventory and previously recorded isolated
Logseq results retain their documented scope.

Integration checks passed for strict OpenSpec validation, both rendered books,
the dependency graph and its negative controls, all 68 public catalog files,
the migration ledger, approved producer projections and the archived contract
freeze with its 24 shared vectors.

The maintainer approved ADR-suite-003. The accepted record is published and
both affected capabilities link to it through the catalog. The handbook
indexes the record and the deployment view describes the installed and
editable catalog locations. The shared implementation map, glossary, active
Theme projection and configuration example were reviewed against the
merged requirements.

## Scope and baseline

The implementation was verified against checkout HEAD `aa65953` with the current uncommitted Change applied. The public catalog includes Suite Default, the Default Base theme, seven declared presentation plugins and the `code-server` runtime definition. The review was scoped to the previously packaged source and files selected by the public inventory. The preserved Source Sans Pro license is in that inventory. The protected specification and architecture snapshots matched after Apply. The existing workflow edits were preserved.

## Executed checks

- Publisher full regression with local loopback allowed passed with 558 tests and 23 subtests. Later targeted Theme tests covered copy failure and retry, concurrent copy, and restoring an omitted design from a mixed catalog.
- The compiled plugin verified against its sources. All 43 Node test files passed. The Python and JavaScript architecture graphs passed, and all 15 root tool tests passed, including a deliberately forbidden Copy template import.
- The default template proof exercised Reveal and compiled Typst. The derived Theme regression used the same selection with an inherited text color, overridden accent and font, and captured cover image through the actual Publisher renderer bindings. It compiled the PDF and checked that captured assets retained their original bytes after edits.
- The approved inventory verified 68 files. Injected extra files and an extra artifact were rejected, as was a missing Reveal dependency manifest. The wheel built from the generated source archive. Both archives and the extracted AppImage matched the inventory.
- The prior pinned AppDir runtime was reused for a local AppImage smoke. Publisher was reinstalled from the new wheel, the image was packed and extracted, and the isolated installed CLI and Tk GUI passed. The Settings test exercised cancellation, copying, no persisted changes before Save, and rediscovery after Save. An edited copy was usable and byte-identical after switching to another installed Publisher build.
- Both configured books built and their local rendered links and anchors passed. OpenSpec strict validation passed for all nine items.

## Artifact hashes for the native Theme candidate

| Local verification artifact | SHA-256 |
| --- | --- |
| Wheel | `aaa8bdf075ee2e7e70d5316f4a0f09792b9fdb0daf2cfc9b2a2bff7b665c07a5` |
| Source archive | `0bd4faebb56b1e807da14f2819a02c63be451c8b28de3211baf1c75ddf20ec53` |
| AppImage | `0b35249199631f29f7bb128fc4ab6a332ad2d106bc45de7ceaab9d0cd3784b72` |
| Logseq plugin ZIP | `025cce5e6d7488576708f4b8cb3bce6114d83b5260436601e241744233cd5e62` |

## Native Theme contract integration

The regenerated Authoring projections and the active Publisher extension now agree on the optional native `theme_id`. The release gate checks the active field shape and approved producer hashes. The frozen import is still independently reproducible. `npm run check`, `npm run migration:check`, 20 focused Python tests and 15 tooling tests passed with the integrated extension. The rebuilt AppImage passed the extracted GUI smoke and catalog verification.

The migration destination ledger now includes the pre-existing committed catalog digest. The catalog itself was unchanged.

The isolated official Logseq 2.0.2 profile test passed against the installed Publisher candidate. It wrote and read back `profile-e2e` on a Design profile, exported the real graph without a CLI Theme override, and checked the derived accent in both Reveal HTML and Typst source with a compiled PDF. It repeated the checks after resetting a local view override.

## Earlier AppImage qualification limitation

Mounted AppImage qualification requires a FUSE-capable host. This host has no `/dev/fuse`. Local files are verification artifacts. The platform matrix and candidate-bound Logseq receipt remain prerequisites to release.

## Follow-up verification of the public source layout

All 68 approved files moved into the repository-root `template-modules/`. Their digests and generated package files matched exactly. The prior native Theme candidate also passed the archive, wheel and extracted AppImage inventory checks against the relocated sources. The existing candidate hashes above describe the prior build. No AppImage was rebuilt for this source-layout change.

The checkout test resolved the relative YAML path from the repository root, verified the public artifact set against the installed catalog, resolved both output types, and resolved mixed catalogs with either the public sources or installed built-ins. The focused Python suite passed with 31 tests and 3 GUI skips. The release inventory, migration and suite checks passed. The canonical JavaScript rectangle tests passed; the standalone historical rectangle suite still references two absent `publisher-templates` fixture trees. Both paths were already absent from the checkout before the relocation.
