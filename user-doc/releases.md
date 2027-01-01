# Release procedure for maintainers

To install Lecturer for your own lessons, follow [Install and connect](install.md). This chapter covers the checks and manual actions for distributing the plugin and desktop app.

## Ownership

Maintainers control the repository, version tags, publication and Marketplace
submission. The qualification jobs have read access. Only the final draft job
can write a GitHub Release, and it leaves the release unpublished.

## Prepare a version and tag

Run `npm run setup` in the repository root. Contributors run
`npm run changeset` and commit the generated Markdown file with the change.
Use the plugin workspace for all product changes. The test and demo packages
keep their own versions. Check the planned bump with `npm run release:status`.

Choose one path from a clean checkout after the dependency review.

- **New version.** On `main`, run `npm run release`. Changesets consumes the
  fragments and updates the changelog. The command synchronizes `VERSION`,
  the plugin, Python package and lockfiles, rebuilds the tracked plugin and
  runs the project checks. It commits the release files, tags the commit and
  pushes `main` and that tag to `origin` together.
- **Prepared version.** To separate preparation from pushing, first run
  `npm run release:version`, inspect the changes and commit them. Once they
  are on clean `main`, run `npm run release -- --current`. This tags and pushes
  the existing version without a bump. For example, a prepared 0.10.0 needs
  a matching first section in `CHANGELOG.md`, no pending fragments and no
  existing `v0.10.0` tag.

Both push commands require write access. If the atomic push fails, inspect
the local commit and tag and the remote refs. After resolving the cause,
retry only the matching refs, for example
`git push --atomic --no-follow-tags origin HEAD:refs/heads/main refs/tags/v0.10.0` when HEAD
is the reviewed 0.10.0 commit and the remote tag is absent. Never move a
published tag. A local preparation failure may leave uncommitted changes.
Review them before retrying.

## Build once, verify the same bytes

1. Run `npm run setup`, `npm run check`, `npm test`, and `npx --no-install openspec validate --all --strict`.
2. Run `npm run build` and `npm run build:appimage`. Tool downloads are SHA-256 pinned in `scripts/appimage-toolchain.json` and `scripts/diagram-converters.json`. Update pins explicitly; never silently accept replacement bytes from a continuous URL.
3. Complete the [dependency review](#inspect-dependencies-and-sources). Run `npm run release:candidate` to validate the product files and generate the three companions. The candidate binds the source revision, plugin build, contract manifest, review and approval digests, and all seven file hashes.
4. Run `SUITE_REQUIRE_MOUNT=1 SUITE_PLATFORM=ubuntu-22.04 npm run release:qualify` on Ubuntu 22.04 and the equivalent on Ubuntu 24.04. Each mounted run uses Docker to rebuild the launcher with a marked libfuse and tests the replacement with the same payload. Use `xvfb-run -a` on headless hosts. Receipts are emitted only after real installed wheel, relocated AppDir, compiler and GUI checks pass.
5. Run `python3 scripts/release.py native` with DISPLAY and Chromium available (`npx playwright install chromium`). It uses a temporary copy of the harness, extracted plugin ZIP and installed wheel. Production graphs and historical source evidence are untouched.
6. Collect the three receipts in build/qualification, then run `npm run release:assemble` followed by `npm run release:check`. The check command is read-only; assembly writes the release manifest and checksum file. Changed candidate bytes invalidate every receipt.

The workflow passes one candidate between jobs. A failed or missing Ubuntu
or native job prevents assembly. A pushed tag must match `v` followed by
`VERSION`. After verification the draft job downloads `verified-release`,
checks its hashes and attaches the files with the matching changelog section.
A manual workflow run only produces the verified artifact.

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
3. Unpack `corresponding-source.tar.xz` into an empty directory. Follow the
   root `BUILD.md` for the application and plugin. Check the MPL files under
   `third-party/certifi/`. Follow `appimage-runtime/BUILD.md` to test the
   supplied libfuse source, mount patch and replacement procedure. Verify
   the source matches all changes.
4. Resolve each check listed in `pending` in `licenses/approval.json`. Follow
   the Release review section of `LICENSES.md` to record the evidence, inventory
   digest and explicit approval. An empty list alone does not grant approval.
   Do not approve incomplete native provenance or treat the preview as a verified
   release. Review dependency, license and notice changes. Maintain the paths
   of original renderer and catalog files in `licenses/project-sources.json`.
   Adding, moving, editing or removing project code under the same terms
   preserves approval. Rebuild and qualify any changed candidate bytes.

## Publish manually

Open the draft for the verified tag. Review its notes and check these ten
attachments against the `verified-release` workflow artifact. If a draft upload
was interrupted, complete it using only the verified files for that same tag.
Keep the workflow transport ZIP out of the release.

| Contents | Files |
| --- | --- |
| Products | `logseq-lecturer-plugin.zip`, the AppImage, the wheel and the Python source tarball |
| Inventory and sources | `sbom.cdx.json`, `THIRD-PARTY-NOTICES.html` and `corresponding-source.tar.xz` |
| Verification | `candidate.json`, `release-manifest.json` and `SHA256SUMS` |

Provide the matching source archive alongside the binaries at no additional
charge. Verify checksums and test source download links before publishing the
draft. GitHub-generated source archives are separate from these assets.

Publish the draft manually after review. Product versions and native schema versions are independent. Build and requalify after changing versions.

## Scope of qualification

The AppImage embeds CPython 3.13.18 with Tcl/Tk 9 built for Xft font rendering, the DejaVu fonts of the desktop window, Typst and locked Python runtime dependencies. The build stops if the interpreter's Tk lacks Xft. It leaves out the shared `libpython` library (the interpreter has CPython built in), pip, IDLE, C headers, build configuration, terminal terminfo data, CPython test modules and the optional `_dbm` extension that embeds Berkeley DB. It checks that the interpreter can create and reopen a temporary database with Python’s SQLite `dbm` backend.

The build uses GNU binutils (`strip` and `readelf`). It removes symbols and debug information from native files except the Tk libraries used for the Xft check. It rejects leftover symbols, excluded parts and dependencies on shared `libpython`.

The wheel includes Pele 1.6.0 for Mermaid and Bermaid. The AppImage adds QuickJS-NG 0.19.0. Installed qualification moves the extracted installation, clears `PATH` and checks that Pele draws a flowchart with a coloured arrow and that an unconfigured Draw.io export reports the missing tool. The host supplies Draw.io Desktop for drawings, FFmpeg for videos and Chrome or Chromium for PDF conversion of Draw.io diagrams and SVGs with HTML labels.

Mounted AppImage/FUSE behavior is required for release promotion. The installed CI matrix sets SUITE_REQUIRE_MOUNT=1 and installs the FUSE library. A host without /dev/fuse can execute the extracted/AppDir checks without this flag, but the resulting receipt cannot pass release:check. These checks cover Linux. They do not establish Windows or macOS support.

Apply and integration are separate. Requirement deltas, models, ADRs and catalog are reconciled only during the authorized integration phase. closure.py checks receipts before archive. A successful package build or documentation render does not establish OpenSpec acceptance or a public release.


## Review the public catalog

The repository-root `template-modules/` holds the public catalog sources. Review the file paths, redistribution rights and hashes in
`apps/lecturer-app/builtin-public-inventory.json` before regenerating the packaged
catalog with `apps/lecturer-app/scripts/verification/vendor_artifacts.py`. The Lecturer app
checks the release source archive, the wheel and the installed AppImage catalog
against this inventory. The generated digest manifest records the packaged
bytes. Changes to the public inventory require new release qualification.
