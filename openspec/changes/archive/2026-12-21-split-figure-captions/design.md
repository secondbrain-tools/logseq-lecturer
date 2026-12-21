# Design for split captions

## Edit publication
In apps/lecturer-plugin, config/design-schema.js adds two target properties at figure.caption. Keep their native identities separate and expose them in src/formatting-context.js. src/ribbon-model.js and src/ribbon-linking.js group them with Caption. src/outline-controls.js uses RibbonSaves and saveOutlineField through the existing gateway. Preserve an inherited peer before removing shared text. Stop on failure. Join uses the established Presentation rule. Test blank, shared and distinct values, activation, search and guarded edits.

## Publish generation
Export the producer schema and add a digest-checked extension to apps/lecturer-app/app/contracts. The existing native processor composes SettingsResolver, ContentParser and register_figures before PresentationRenderer and DocumentRenderer. Include caption dependencies in logseq/assets.py. Keep native asset identity stable in both parsers. Test references, numbering, HTML and compiled PDF with the packaged fields. Check contracts and source dependencies including architecture negative controls.

## Documentation and integration
Authors need split, clear and Join guidance beside Caption in user-doc/README.md. Demo maintainers need the one-block pattern in demo/README.md and demo/graph/short-tour.yaml. Validate demo input, configured books, links and rendered text. Existing runtime views remain accurate. Stage the implementation map addition for integration. Reconcile the short tour design, contracts index and requirement deltas separately. Roll back by joining captions before using an older pair of applications.

## Implementation and publication mapping

Both src/main.js (inspector) and src/outline-controls.js (outline) submit Caption edits through src/outline-fields.js saveRibbonText. The pending draft guard prevents a link action from hiding a draft. The queue serializes the writes. A partial failure requires review of stored values. Cover both editors with compiled browser fixtures and the outline with the isolated Logseq SDK test and installed export.

The projected App Component and Logo type inventories also include inherited fields. The new extension declares insertProperties so app/contracts/extensions.py and scripts/contracts-check.mjs can apply the insertion to earlier type records without editing their frozen inputs. Reject duplicate keys, existing fields and missing insertion points. Verify that every concrete type with a shared Caption carries both new keys.

Update the linked controls section in apps/lecturer-plugin/docs/RIBBON.md for maintainers. Track the reviewed imported destinations in docs/migration/destination-changes.json. The current short tour uses one shared alternative text per combined block and keeps the more descriptive grid and histogram explanations. Retain the grid reference identity. At integration reconcile the earlier duplicate-block guidance in add-short-demo-tour, the contract index and the staged map with the active naming changes.
