# Verification

## Current conclusion

The 0.10.0 AppImage passed product inspection and both installed qualifications using the Python implementation of MarkupSafe. The distribution requirement is integrated.

## Integration on 2026-12-19

The [release build](https://github.com/secondbrain-tools/logseq-lecturer/actions/runs/50474246461/job/155741961519) ran the embedded Jinja autoescaping check. Rebuilding the shipped source archive with `npm ci`, `npm run build` and `npm run build:appimage` exercised the same assertions in scripts/appimage.py. The release files and the fresh build separately passed `python3 scripts/license_inputs.py --products` against 58 records. The approval digest covers the final inventory, including the later license and Changesets updates.

The added requirement matches the AppDir removal and isolated interpreter checks. The implementation map and licenses/provenance.md distinguish the build-time omission from dependency changes in the wheel. The existing catalog maps suite-distribution to this implementation map. No domain definition, ADR, contract, glossary or translation changed. The relevant snapshot matched before synchronization. The project checks, 103 architecture and script tests, strict change validation, both books and their local link checks passed. The rendered implementation map describes the fallback. The build checks do not measure its performance.

## Earlier inspection of 0281fc2

The local Linux x86-64 build based on 0281fc2 passes the product inspection that failed in Suite CI run 50151261653. This is a technical check. The maintainer decision and protected integration remain pending.

## Evidence

- The runner built MarkupSafe 2.1.5 locally. Its last step flagged only the compiled accelerator. A local stripped extension also differed from the recorded SHA-256. The specific difference in the runner binary was unavailable.
- `npm run build`, `npm run build:appimage` and `python3 scripts/license_inputs.py --products` passed for all four products and 57 records. The build exercised the isolated Jinja fallback. The installed LICENSE.rst matched licenses/texts/MarkupSafe and the bundled runtime notice.
- Comparing the inventories to 0281fc2 showed one removed accelerator path in each. All 330 remaining Python file digests and 95 native digests were unchanged. The instructions in licenses/provenance.md match the staged AppDir.
- `npm run check` and `npm run test:architecture` passed, including 91 tests and the new hard-link, fallback retention and unexpected binary controls. Strict OpenSpec validation passed all 39 local items. The protected.sha256 snapshot matched after the build.
- `python3 scripts/license_inputs.py --base` with the full 0281fc2 revision reached the separate maintainer gate. The updated shared inventory requires a maintainer decision for a pull request or release. No approval was issued. No mounted or native release qualification was attempted.
