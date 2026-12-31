# Deployment

Logseq installs the Lecturer plugin from the Marketplace. For a manual installation, Logseq loads the extracted plugin ZIP. The desktop app runs separately from the matching release as an AppImage or an installed wheel. Release qualification and publication are separate operations.

The wheel includes Pele for Mermaid and Bermaid. The desktop and CLI run Pele locally under QuickJS-NG to produce static diagrams for both outputs, without Node.js or a browser. The Linux x86-64 AppImage supplies a private QuickJS-NG executable alongside the embedded Python runtime. A standalone wheel installation uses `qjs` on `PATH`.

Both installations use a separately configured Draw.io Desktop for drawings, a host FFmpeg executable for video and a host browser for PDF conversion of Draw.io diagrams and SVGs with HTML labels.

The Lecturer app wheel contains the generated public artifact catalog. AppImage includes that same wheel. The release procedure checks the catalog against the reviewed source and file inventory. The default Theme and Suite Default Template are resolved in the installed package. A user-owned catalog can be included through Settings and a copied Template lives at the destination selected by its maintainer. The theme guide explains selection and copying.

## Optional presentation services

The installed catalog supplies runtime declarations and a small HTML exercise. The presentation computer supplies the executables or a local Docker CLI and Engine 28 or later over a Unix socket. Docker uses a reviewed local image, a per-launch network, a loopback host port and a bind mount of session files. Image preparation is a separate operator action. An independently operated HTTP(S) endpoint can also provide a service. Generation has no dependency on these providers.

## Distribution materials

The desktop Help reader uses packaged notices. The AppImage adds the embedded
runtime notices to the same wheel. The independent plugin ZIP includes its own
license and applicable third-party attributions.

Release qualification binds the four products to a CycloneDX inventory,
offline HTML notices, corresponding application source and launcher rebuild
materials. The mounted Linux checks exercise a replacement libfuse against a
copy of the payload. See the [implementation map](implementation-map.md) for
ownership and bindings. Maintainers control publication of the verified set.

## Release drafts

The maintainer pushes a version tag for the prepared suite. Changesets supplies
the version bump and release notes. The qualification jobs pass the same
candidate through the installed and native tests. Only a verified tag push
starts the job with repository write access. That job downloads the verified
artifact, checks its hashes and creates an unpublished GitHub draft. A manual
qualification run stops at the downloadable artifact. The maintainer reviews
the draft and publishes separately.
