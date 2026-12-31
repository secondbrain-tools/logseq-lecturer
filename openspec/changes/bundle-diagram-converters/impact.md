# Impact: Bundle diagram converters

## Reviewed baseline

ADR-suite-002 leaves optional converters on the host. ADR-suite-013 specifies the embedded Python runtime. The suite-distribution slim AppImage, inventory, offline notices, source and approval requirements remain in force. The render-bermaid-diagrams design assumes a user-installed converter. This overlay changes that assumption for the AppImage only.

## Owners and consumers

Distribution builds and inspects a larger Linux x86-64 payload. Publishing must resolve executables after relocation without relying on AppRun's working directory. Desktop and CLI use the same path. The Python wheel, Logseq plugin, exported files and existing tools settings contract need no packaged binaries or new settings.

## Boundary assessment

Use release-time digest pins and the existing media process runner. Keep Electron resources and its private codec library in Draw.io's own directory, outside PATH. No video executable is shipped. Distribution must include the desktop and editor sources, preserve notices, verify installed bytes and renew the separate approval before release.

## Model, architecture, and documentation effects

No model, schema, glossary or translation changes are proposed. A scoped decision amends the host prerequisite assumption. Reconcile publishing and release bindings at integration.

## arc42 impact

Update the descriptive deployment view. The runtime view still describes one generation path.

## User documentation impact

Distinguish AppImage defaults from manual tool setup in supported content and troubleshooting. Cover release materials and verification in the maintainer procedure.
