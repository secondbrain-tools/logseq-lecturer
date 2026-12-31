# Verification: Bundle diagram converters

## Current conclusion

Local Apply checks passed on Linux x86-64. The AppImage and the development launcher used the pinned diagram tools without a system mmdr. The wheel still needs external tools. FFmpeg stays external for video. This is not a release qualification or permission to distribute the changed bundle.

## Evidence

- `npm run dev:app -- paths` prepared the converters. A repeat with `UV_OFFLINE=1` succeeded. With no mmdr on PATH, `npm run dev:app` opened the Publish window on a private Weston/Xwayland display. The x86-64 development resolver and the `test_bermaid_publication_and_source_edit` fixture rendered `{{renderer :bermaid, 445}}` into presentation and PDF outputs, reflected an edit and preserved the last good output after invalid input. The fixture used test content, not the user's graph.
- `npm run build`, `npm run build:appimage` and `python3 scripts/license_inputs.py --products` passed. The local 0.11.0 image contained 201427448 bytes (SHA-256 `3ae7f2987ff1c0ed69265b5573cedb6f8fec989514f08f3d9edd341c10491243`). `--appimage-extract-and-run --version` succeeded. After extracting and moving the tree to a path containing a space, `AppRun --version` and embedded Python `-I -B scripts/installed_smoke.py 0.11.0 --diagrams` passed with empty PATH. Packaged Mermaid and Draw.io produced SVGs with the expected content.
- From apps/lecturer-app, `uv run --frozen --extra dev pytest -q tests/native/{test_diagram_converters,test_media_cache,test_media_rendering,test_mermaid,test_svg_pdf,test_diagnostic_text,test_licenses}.py` passed 59 tests with upstream mmdr available. `python3 -m unittest scripts.tests.test_license_review scripts.tests.test_license_materials scripts.tests.test_appimage scripts.tests.test_release scripts.tests.test_architecture` passed 83 tests, including negative inventory, source and qualification cases. `python3 scripts/architecture.py` and `node scripts/architecture-js.mjs` passed with no new violations.
- `python3 scripts/release.py license-preview` produced the unqualified companion set. The preview SBOM linked the AppImage to both tools and Draw.io Desktop to the editor and Electron. The approval digest matches the new review and `require_review()` still rejects promotion because approval is false. No approval was granted.
- `sh scripts/book.sh build` and `docs-check.py` with and without `--source-only` passed. The rendered supported content, troubleshooting, releases and deployment pages contain the converter instructions and distinctions. The Mermaid preprocessor reported an mdBook version warning. `openspec validate bundle-diagram-converters --strict` passed. The 134-file pre-Apply comparison matched except for the mapped descriptive deployment page.

## Limits and handoff

The host denied the FUSE mount. The extracted product smoke does not qualify mounted Ubuntu 22.04 and 24.04 installations, launcher relinking or platform dependencies. Human review of redistribution, sources and notices remains mandatory. The requirement, proposed decision, map and references await separate authorized integration. No publication, archive, release or deployment took place.

## Earlier verification attempts

One assembly fixture omitted both new diagram reports. It now supplies the same successful reports as the matching-receipt fixture. Independent negative tests still reject missing and incomplete reports. A desktop window watcher timed out on the shared display; the isolated Xwayland run verified startup instead.
