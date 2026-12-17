# Test catalog

Minimal artifacts for the app tests. They stand in for catalog artifacts that are not part of the public catalog in the repository-root `template-modules/`:

- **Apps:** two Apps with App Components (`fixture-explainer`, `fixture-simulator`) and one Preset selecting each.
- **Themes:** `fixture-banner`, a presentation Theme with a `banner` title-slide default and its own stylesheet, and `fixture-document`, a document-only Theme.

Tests combine this catalog with the public catalog. Never ship these artifacts.
