# Tasks: curate-builtin-template-catalog

## 1. Establish the release input and source reference

- [x] 1.1 Snapshot protected specs, models, ADRs and catalog paths before Apply. Record existing dirty changes, including both workflows, and reconcile the selected overlay with the current neutral-theme baseline.
- [x] 1.2 Obtain the maintainer's classification and review for the proposed public inventory. Check the Suite Default closure and its license and attribution files. Move the approved Template source to `template-modules/templates/suite-default/`, update developer catalog consumers and verify that checkout resolution and both output entrypoints work.
- [x] 1.3 Make the reviewed inventory drive vendoring and wire package checks through existing suite and release CI entry points. Use the complete working catalog after the Theme slice to qualify its real release bytes. Exercise mismatch and undeclared-content negative controls and rebuild the wheel from its source archive. Apply the public-inventory verification row in the design.

## 2. Plan output with combined catalogs

- [x] 2.1 Implement explicit packaged-catalog inclusion in Settings and an equivalent explicit CLI switch. Keep package discovery relocatable, legacy fallback visible, custom-only configuration compatible, and duplicates diagnosed. Test real root discovery, production export and runtime discovery using the design matrix.
- [x] 2.2 Prove a saved ID omitted from the packaged catalog produces an actionable failure and can be restored by a local catalog. Keep stored selections intact and use the same export pipeline to verify HTML and PDF.

## 3. Select and inherit a Theme for Reveal and Typst

- [x] 3.1 Implement Theme manifests, compatibility checks, exact-ID lookup and single-parent resolution in Plan output. Test a second Base theme, local overrides, invalid inheritance and legacy Templates using the design matrix.
- [x] 3.2 Add optional Authoring selection and explicit CLI selection through the existing boundaries. Prepare publication companions for the native contract and matching Publishing projections, and verify the paired schema and resolver in an isolated candidate.
- [x] 3.3 Add the neutral Theme at `template-modules/themes/default/` to source discovery and the reviewed release inventory. Apply the same resolved Theme to both renderers through captured values and resources. Qualify the neutral default and a derived Theme that changes colors, uses a supported font and supplies a cover image. Compare real Reveal and Typst output and verify that editing a Theme asset preserves previously committed bytes.

## 4. Copy template through the desktop entry point

- [x] 4.1 Add the Publishing application operation, injected filesystem bindings and Settings flow. Check ID and path conflicts, cancellation, interrupted writes and concurrent reservation with real temporary directories. Verify the copy resolves as a separate artifact and retains declared dependencies when built-ins are enabled.
- [x] 4.2 Extend the production source-graph check with the named application boundary and a negative control. Qualify the actual installed copy flow, verify settings change only on Save, and compare user template files across package versions. Use the installed and dependency verification rows in the design.

## 5. Documentation, qualification and evidence

- [x] 5.1 Deliver the mapped root README, theme guide, CLI and release-guide updates. Verify whole units, links, rendered books and the isolated configuration and customization procedures.
- [x] 5.2 Prepare the change-local implementation map, deployment view, model/index and ADR publication inputs. Confirm the mappings reflect the delivered code and recompare the protected snapshot.
- [x] 5.3 Record results, exact artifact hashes, source revisions and limitations in `verification.md`. Record any incomplete platform evidence, including mounted AppImage qualification if unavailable, and prepare pending `integration.json` entries for the required publications.

## 6. Consolidate the public source catalog

- [x] 6.1 Move approved sources into repository-root `template-modules/`. Update inventory paths, development composition, tests and links. Verify the root catalog, legacy checkout catalog, installed catalog and unchanged built-in bytes.

## Integration handoff

Separate authorization covers requirement sync and publication. Reconcile both deltas with the latest baseline. Publish required companions and reconcile their dependent sections and references using the design, domain-model and ADR mappings. Verify the active paired Authoring and Publishing projections, Theme manifest contract, configuration contract, glossary, roadmap or catalog references where affected, and actual ADR status. Record product acceptance using the design verification strategy and complete a fresh closure receipt before running the installed schema's closure helper and performing the final archive move. This change does not authorize deployment or GitHub publication.
