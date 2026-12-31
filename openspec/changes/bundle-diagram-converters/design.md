# Design: Bundle diagram converters

## Approach and decisions

Extract the upstream mmdr 0.3.1 tarball and only opt/drawio from the Draw.io Desktop 32.6.1 Debian package. Pin digests before extraction and never run install scripts. Upstream's desktop release workflow copies a private build of extensions.min.js into the public editor. Repack the Electron archive with the public submodule's version using the locked build-only @electron/asar tool. This omits the private Visio exporter, which is not used for SVG generation. Strip according to the existing policy and compare the resulting packaged tool trees against a reviewed inventory. Preserve upstream legal files. Use the existing offline notice and source archive paths. Separate inventory preparation from release authorization.

## Hexagonal realization

### Distribution

scripts/appimage.py stages converters/mmdr and converters/drawio/drawio with adjacent resources in the AppDir. scripts/license_inputs.py checks shipped bytes and inputs. scripts/license_sources.py and license_materials.py bind the two matching Draw.io source trees to the archive and verify them. scripts/installed_smoke.py and release.py exercise real installed conversions. Keep the module checks and comparison policy independent of tool execution.

### Publishing

In apps/lecturer-app/app the existing NativeProcessor and media adapter resolve tools relative to the installed runtime rather than the working directory. An explicit Draw.io executable and version take precedence. Otherwise use the packaged pair, preserving the existing version gate, timeout, cancellation, SVG checks and derivative fingerprints. The wheel retains external discovery. FFmpeg and PDF Chromium remain unchanged.

### Development launcher

The reported development start uses an editable installation, not an AppImage. On Linux x86-64 scripts/suite.py starts scripts/dev_app.py through uv, except for help and version queries. It prepares the same reviewed converter tree on first use and verifies it before reuse. Only this launcher supplies the private tool location to the virtual environment. DEVELOPMENT.md documents the initial downloads and offline reuse. Check startup and a Bermaid export from the checkout without a system converter.

## Delivery slices and risks

The additional Electron payload increases size and needs host display libraries. Use the distribution's existing Linux target. Check relocation and offline rendering, and keep update checks off during conversion. Treat source linkage, third-party notices and human release approval separately. Revert package and defaults together if necessary.

## Publication and reconciliation mapping

At authorized integration merge specs/suite-distribution/spec.md, reconcile the converter and release ownership in openspec/specs/suite-foundation/architecture/implementation-map.md from Hexagonal realization, and publish the decision in architectural-decisions.md with a cross-reference to ADR-suite-002. Check the index, catalog and overlapping render-bermaid-diagrams handoff. No publication is performed here.

## Verification strategy

Exercise isolated settings and missing-tool tests, actual converters with a moved installation and empty PATH, digest and archive negative controls, application packaging, source and package inspection, and architecture checks and negative controls. Check the protected snapshot except the mapped descriptive deployment page. Record qualification limits and any existing platform drift explicitly.

## arc42 views

Update openspec/system-architecture/deployment.md to describe component placement. Check navigation and both rendered books without changing the decision index.

## User documentation plan

Update user-doc/supported-content.md, troubleshooting.md, releases.md and apps/lecturer-app/README.md to distinguish prerequisites, overrides and maintainer checks. Align LICENSES.md, licenses/source-build.md and dependency evidence with the actual materials. Use the existing books and source and HTML checks. Record actual smoke results separately from inspection.
