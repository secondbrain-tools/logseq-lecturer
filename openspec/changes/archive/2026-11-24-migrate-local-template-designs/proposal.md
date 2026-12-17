# Proposal: migrate-local-template-designs

## Why and outcome

Use one public Template for local designs and maintain their appearance as Themes. Let users choose a Theme for each output and an independent app bundle in Publisher. A double-click can apply a shared Theme to both outputs. Keep the supported Typst title, running header, note area and document columns. Remove the app-local development Templates now that their former IDs may be migrated manually.

## Scope and acceptance

The local catalog retains Themes, App Presets, apps, plugins and runtimes. The repository-root catalog supplies Suite Default and its public assets. The four local presets become App Presets and retain their IDs and dependency declarations. Publisher offers independent Theme and App Preset overrides and a common reset to the existing native selection. Advanced Template overrides remain available. Users can migrate obsolete Template IDs manually. The shared document can combine a title above two columns with the optional notes Theme.

Provide a separate local Document Theme for the chapter and section accents from the legacy Standard Vscode Typst template.

## Owning contexts and architecture

Publishing owns Template and Theme composition and target rendering. Authoring retains the existing IDs and settings. Distribution continues to exclude local Theme files from its approved public inventory.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `neutral-default-theme` covers local design composition, removal of obsolete development Templates and independent Publisher overrides for appearance and app bundles.

## Decisions and risks

The earlier compatibility stage preserved legacy IDs while document behavior was checked. Maintainer approval superseded that transitional requirement. Historical proofs remain with the original source revisions. Historical Reveal styling can be approached with local Theme resources on Suite Default.
