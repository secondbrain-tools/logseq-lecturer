# Release procedure for maintainers

To install Lecturer for your own lessons, follow [Install and connect](install.md). This chapter covers the checks and manual actions for distributing the plugin and desktop app.

## Ownership

Maintainers own the GitHub repository, tags, release draft, publication and Marketplace submission. CI has only contents:read and never creates or publishes a GitHub Release. The workflow follows the Doc Agent convention of PR verification and v-prefixed release tags.

## Build once, verify the same bytes

1. Run `npm run setup`, `npm run check`, `npm test`, and `npx --no-install openspec validate --all --strict`.
2. Run `npm run build` and `npm run build:appimage`. Tool downloads are SHA-256 pinned in scripts/appimage-toolchain.json. Update pins explicitly; never silently accept replacement bytes from a continuous URL.
3. Complete the [dependency review](#inspect-dependencies-and-sources). Run `npm run release:candidate` to validate the product files and generate the four companions. The candidate binds the source revision, plugin build, contract manifest, review and approval digests, and all eight file hashes.
4. Run `SUITE_REQUIRE_MOUNT=1 SUITE_PLATFORM=ubuntu-22.04 npm run release:qualify` on Ubuntu 22.04 and the equivalent on Ubuntu 24.04. Each mounted run uses Docker to rebuild the launcher with a marked libfuse and tests the replacement with the same payload. Use `xvfb-run -a` on headless hosts. Receipts are emitted only after real installed wheel, relocated AppDir, compiler and GUI checks pass.
5. Run `python3 scripts/release.py native` with DISPLAY and Chromium available (`npx playwright install chromium`). It uses a temporary copy of the harness, extracted plugin ZIP and installed wheel. Production graphs and historical source evidence are untouched.
6. Collect the three receipts in build/qualification, then run `npm run release:assemble` followed by `npm run release:check`. The check command is read-only; assembly writes the release manifest and checksum file. Changed candidate bytes invalidate every receipt.

The release workflow implements this sequence, passing a single candidate artifact between jobs. Failed or missing Ubuntu/native jobs prevent the verified-release job. CI never rebuilds during qualification or promotion. A v-tag must match VERSION; manual dispatch also produces a candidate, not a release.

## Inspect dependencies and sources

Install SquashFS tools and Python's jsonschema package for release inspection.
The launcher test also needs Linux x86_64, Docker, access to the Alpine package
repositories and working FUSE. Use a clean checkout. Inspect the source file
list before sharing any archive.

1. After both builds, run `python3 scripts/license_inputs.py --products`. Resolve
   each reported path against the actual upstream package. Follow the package
   review in `LICENSES.md` for Typst, Jogs, Pillow and CPython. Check local
   modifications and verify the official launcher against its toolchain pin.
   Alpine packages are needed for the replacement build. The original Alpine
   package revisions are outside the review. Confirm the scope of optional
   viewers and host tools.
2. Run `python3 scripts/release.py license-preview`. The unqualified preview in
   `build/license-preview/` keeps the candidate untouched. The first run downloads
   hash-pinned sources. Compare the offline HTML with the four products and the
   CycloneDX inventory. The Typst entry points to the wheel SBOM inside the
   extracted AppImage. The release inventory marks coverage as incomplete
   even after approval because native dependencies can be missing from the
   available reports. Inspect a generated presentation for redistributed notices.
3. Unpack each source archive into a separate empty directory. Review and follow
   its BUILD.md. The application archive includes the MPL files under
   `third-party/certifi/`. The launcher archive includes libfuse, the upstream
   patch and the replacement procedure. Verify the source matches all changes.
4. Resolve each check listed in `pending` in `licenses/approval.json`. Follow
   the Release review section of `LICENSES.md` to record the evidence, inventory
   digest and explicit approval. An empty list alone does not grant approval.
   Do not approve incomplete native provenance or treat the preview as a verified
   release. Changed inputs require fresh review and changed candidate bytes
   require new qualification.

## Publish manually

Download the successful verified-release workflow artifact. Unpack it before uploading its individual files to your GitHub Release. Do not attach the workflow's transport ZIP: the only ZIP attached to the release must be logseq-lecturer-plugin.zip. Attach the AppImage, wheel, source tarball, candidate.json, release-manifest.json and SHA256SUMS alongside it. Also attach `sbom.cdx.json`, `THIRD-PARTY-NOTICES.html`, `corresponding-source.tar.xz` and `appimage-runtime-source.tar.xz`. Provide these downloads alongside the binaries at no additional charge. Verify checksums and test the source download links before publishing the draft. GitHub-generated source archives are separate from attached assets.

Product SemVer is in VERSION. Run version:sync and then regenerate the npm/uv locks after a version change. Prerelease Python versions use PEP 440; native schema versions are independent. Build and requalify after changing versions.

## Scope of qualification

AppImage embeds CPython 3.13.18 with Tcl/Tk 9 built for Xft font rendering, the DejaVu fonts of the desktop window, Typst and locked Python runtime dependencies. The build stops if the interpreter's Tk lacks Xft. The build leaves out the runtime parts the app does not use: the shared `libpython` library (the interpreter has CPython built in), pip, IDLE, the C headers, the build configuration, the CPython test modules and the optional `_dbm` extension that embeds Berkeley DB. The build verifies that the embedded interpreter can create and reopen a temporary database using the SQLite backend of Python’s `dbm` package. It strips the symbol tables and debug information from all native files except the Tk libraries, which the Xft check reads. Before packaging, the build checks the result and stops if one of these parts is still present, a native file still carries symbols, or a file still needs `libpython`. Building therefore needs `strip` and `readelf` from GNU binutils. Host display libraries and a browser remain system prerequisites. FFmpeg, Draw.io and Chromium for specialized conversion remain external tools. Terminal terminfo data is excluded from the embedded archive; the GUI/CLI do not provide a terminal emulator.

Mounted AppImage/FUSE behavior is required for release promotion. The installed CI matrix sets SUITE_REQUIRE_MOUNT=1 and installs the FUSE library. A host without /dev/fuse can execute the extracted/AppDir checks without this flag, but the resulting receipt cannot pass release:check. These checks cover Linux. They do not establish Windows or macOS support.

Apply and integration are separate. Requirement deltas, models, ADRs and catalog are reconciled only during the authorized integration phase. closure.py checks receipts before archive. A successful package build or documentation render does not establish OpenSpec acceptance or a public release.


## Review the public catalog

The repository-root `template-modules/` holds the public catalog sources. Review the file paths, redistribution rights and hashes in
`apps/lecturer-app/builtin-public-inventory.json` before regenerating the packaged
catalog with `apps/lecturer-app/scripts/verification/vendor_artifacts.py`. The Lecturer app
checks the release source archive, the wheel and the installed AppImage catalog
against this inventory. The generated digest manifest records the packaged
bytes. Changes to the public inventory require new release qualification.
