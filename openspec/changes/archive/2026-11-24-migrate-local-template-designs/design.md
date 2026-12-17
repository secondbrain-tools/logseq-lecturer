# Design: migrate-local-template-designs

## Current design

The repository-root `template-modules/` provides Suite Default. The app-local catalog supplies Themes and optional composition dependencies. Remove all app-local development Templates and the temporary `replaces-document-template` field. Remove the explicit Template binding from the four project presets so they qualify as App Presets. Keep their IDs and dependency declarations. Users can set reusable choices in Logseq and override either choice in Publisher.

## Realization

- **Select desktop overrides.** `app/gui.py` renders a Themes group with Presentation and Document lists next to App Presets. Catalog choices are filtered by each Theme's declared outputs. Single selection updates one target in `AppState`. Double-clicking a row marked **Both** sets both Theme overrides using the row's catalog ID. The overrides remain independent after that action. Each list has a **Use Logseq selection** entry. A single **Reset to Logseq selections** button clears both Theme fields and the App Preset. Catalog refresh and search preserve selections by ID. Restore a saved single Theme only in its supported panels. Keep advanced Template controls separate.
- **Plan output.** `app/ui/ui_calls.py` passes each target's optional Theme ID in its own `PageHeaderSelection`. The same App Preset can supply dependencies for both targets. Manual and automatic exports share this request construction. The resolver keeps existing native fallback and compatibility validation. Declare `esslingen-presentation` for Reveal and retain the existing document-only Themes. Keep general Presets available through their existing entry points.
- **Publish generation.** `TemplateMaterializer` captures Theme modules by artifact. `NativeProcessor._payload` supplies the existing document page-module role to `DocumentRenderer`. Suite Default owns its title and content flow. The local Standard Vscode Theme supplies page margins, running header and dotted notes area.
- **Apply document heading appearance.** `NativeProcessor._payload` binds the captured `document-heading-module` role. `DocumentRenderer` applies its Typst show rules to outlined level-one and level-two headings. The local Legacy Typst Headings Theme uses the chapter and section rules from `standard-vscode/presentation.typ` in the legacy publisher. Its show rules wrap the native headings so their outline entries and locations survive.
- **References.** Update maintained fixtures, release-native selection and current proof entrypoints to Suite Default. Retain historical proof code and prior evidence for use with their original sources. Remove the retired table stylesheet test together with the retired implementation. Keep the current native table tests.
- **Source direction.** Tk and desktop state drive the existing Publishing application boundary. The composition eligibility check consumes existing manifest values and stays independent of Tk and Logseq. Rendering continues to consume the resolved composition.

## Verification and handoff

Retain the previous retirement evidence, including the two-column Typst PDF and public inventory. Verify each override alone, both together, each per-list reset, the common reset, watch-mode request propagation and existing general Preset resolution. Exercise the actual Tk-to-export request path, including the incompatible target diagnostic. Verify architecture rules and their negative controls. Update the Theme guide and Publisher catalog reference and check the configured books. Prepare the refreshed map and glossary links for separate integration.

Compile the heading Theme and the Default Theme from the same input. Inspect the heading hierarchy and title in the one- and two-column PDFs and verify that the catalog rejects the heading Theme for Reveal. Document its selection in the Theme guide and the module role in the Publisher catalog reference.

Refresh the reviewed import hashes for the two affected Publishing modules and the Publisher catalog reference in `docs/migration/destination-changes.json`.
