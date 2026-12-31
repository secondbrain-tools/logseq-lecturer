# Design: Render diagrams with Pele

## Approach and decisions

Use the unmodified pele@1.6.0 global bundle from npm inside app/media, not a network script. Run it in a bounded QuickJS-NG 0.19.0 process with an explicit input path. Never interpolate lecture data into program text. Disable links and external images. Resolve palette variables to concrete colours for vector output, retain the SVG safety boundary, and keep the light theme with stronger connectors than Bermaid's screen palette. This is not a new theme setting.

## Hexagonal realization

### Publish generation / Publishing

Desktop and CLI call app.native_processor.NativeProcessor. TargetSnapshotBuilder continues to supply immutable source under the same ownership contract. NativeMediaProcessor in app/media/converters.py binds app/media/mermaid.py to run_converter, the existing timeout and cancellation boundary, and app/media/diagrams.py validates the result. Fingerprint runtime, bundle and adapter for reuse. Invalid input or missing tools report the owner without replacing completed output. No core module imports the engine. Distribution stages qjs through scripts/appimage.py and scripts/dev_app.py. The installed wheel resolves qjs from PATH outside the private installations.

NativeProcessor passes `tools.drawio.executable` and `tools.drawio.version` to the same adapter in all installations. Only a Draw.io asset needs those settings. Keep the executable and adjacent editor fingerprints in the derivative key. Remove the Debian download, editor repack, build-only ASAR dependency and associated source and license inputs. Qualify the relocated AppImage with an empty PATH for Pele and a missing-tool error for Draw.io. Check configured export separately against a real external installation.

## Delivery slices and risks

Pin and attribute the exact inputs, exercise representative syntax and check static colour handling in the Document before relying on the replacement. Do not retain the old program as a fallback. Use isolated synthetic sources in regression tests. Inspect the reported original locally without committing user data. Check test_mermaid, test_diagram_converters, media cache and output tests, architecture gates and negative controls, installed_smoke, license_inputs and release checks. Keep release approval separate.

## Publication and reconciliation

Integrate the full requirement after the offline converter addition or combine them into one final addition. Replace the unintegrated packaging proposal's Mermaid and Draw.io clauses with this change's decision. In suite-foundation/architecture/implementation-map.md under Rendering and design inputs, map NativeMediaProcessor to the local QuickJS-NG/Pele adapter as described above. Reconcile the two earlier change handoffs, catalog, decision index and map references. No baseline write during Apply.

## Documentation map

Update openspec/system-architecture/deployment.md for operators, user-doc/supported-content.md, troubleshooting.md and applicable release instructions for authors, DEVELOPMENT.md and the app README for developers, existing release fragments and LICENSES.md plus licenses/provenance.md for distributors. Retain navigation, distinguish AppImage from wheel, and check actual dev startup, installed products, source links, book builds and rendered output. No new page is needed.
