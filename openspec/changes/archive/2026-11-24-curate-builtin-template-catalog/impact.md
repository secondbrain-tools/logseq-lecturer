# Impact: curate-builtin-template-catalog

## Reviewed baseline

The authoritative sources are the neutral-default-theme and suite-distribution specifications, the suite-foundation model and implementation map, the contract index in `contracts/README.md`, and ADR-suite-002. The integrated neutral-theme behavior is also described in the active `add-neutral-default-theme` change. Its acceptance evidence describes the earlier layout and package inventory. The wheel package data and generated catalog were inspected in the checkout. Candidate contents, private classifications, and copy behavior need fresh evidence.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `neutral-default-theme` | Publishing template selection, source and copy | Contract delta | Keep the neutral closure and explicit IDs. Define the editable reference, template copy, and independently selected Theme inheritance. Scope existing-design availability to catalogs that actually supply those designs. |
| `suite-distribution` | Packaging and runtime assembly | Contract delta | Adopt a public inventory and explicit composition with user roots. Retain legacy startup recovery. |
| `suite-release-ci` | Candidate qualification | Implementation and docs only | Add the inventory gate to the existing build-once workflow. Existing artifact hashes and promotion rules already cover new bytes. |
| `suite-foundation` | Plan output and Publish generation | Reuse | Existing selection and capture semantics apply. Update the owned implementation map at integration. |
| Native authoring and producer projections | Publication and Design profile fields | Additive shared contract | Add an optional exact Theme ID. Existing template IDs and theme value fields keep their serialization. Map the producer/consumer projections for separate publication. |

## Boundary assessment

- **Plan output.** Publishing retains `NativeProcessor` as the binding of native catalog, `TemplateCompositionResolver` and immutable resource capture. Change root assembly at `app/config.py`, `app/ui/ui_calls.py`, `app/presentation/runtime_manager.py` and `app/cli.py` as applicable. Installed resource reads use `app/template_architecture/builtin.py`. Reuse catalog duplicate checks, dependency resolution and exact-ID validation under the deltas above. Existing rendering and Typst adapter contracts remain in place.
- **Edit publication.** Authoring adds the optional Theme ID through the existing schema installer, native field definition and ribbon editing boundary. Publishing consumes its versioned projection through the existing native normalization and composition boundary. Theme lookup and resource capture belong to Publishing.
- **Copy template.** Publishing adds a narrow desktop operation invoked by `ConfigEditor`. The application boundary validates the source artifact and new ID and requests a copy of declared template files through a Publishing-owned filesystem interface. A local adapter handles destination validation, staging and publication. Reuse the manifest representation and declared resource selection. The operation owns an inbound contract in the neutral-default-theme delta and has no graph or generation dependency.
- **Qualify the release candidate.** The existing suite build and release tooling binds the selected public input files to package artifacts. Change the vendoring adapter and read-only inventory verification. Reuse the existing wheel-to-AppImage build, candidate and platform qualification. This tooling is outside the runtime dependency graph.

## Model, architecture, and documentation effects

Copy template is a proposed Publishing operation. The domain-model assessment defines its meaning and relationship to existing template identity. The artifact manifest gains a Theme type and parent reference, plus versioned Template support for applying Theme resources. The native contract gains an optional Theme ID on Publication and Design profile. The workspace contract and previously published aliases remain unchanged. Configuration gains an explicit built-in inclusion setting, documented with its default semantics and existing CLI argument behavior. Saved explicit template IDs and historic evidence require no rewriting. The glossary and model view gain a navigable process definition during integration. The implementation map gains the application binding and revised source/build paths. The ADR assessment records the proposed package resource ownership decision alongside ADR-suite-002.

## arc42 impact

Update `openspec/system-architecture/deployment.md` with runtime resource location, package inventory verification, and the user's editable copy location. The deployment view can link to the current release and theme guides. Existing diagram and handbook navigation suffice. Reconcile the ADR index if the proposed decision is published.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| AppImage user choosing the default or recovering a removed design | `user-doc/README.md`, Configuration recovery and first export. `user-doc/themes.md`, Choose a starting design. | Keep existing startup recovery guidance. Link to a single theme procedure for saved IDs and mixed catalogs. |
| Template maintainer making an editable reference | `user-doc/themes.md`, Customize a template copy already describes a manual path. Root `README.md` has no direct entry. | Document Theme selection and authoring first for appearance changes, then present desktop copy for changes to the template itself. Link the root README to both reference sources. |
| Release maintainer reviewing package contents | `user-doc/releases.md` describes packaging, promotion and FUSE. | Add the inventory review and gate to the existing build procedure. Preserve promotion semantics. |
| CLI user adding private templates | `apps/publisher/README.md` documents `--templates`. | Explain explicit mixed use alongside the existing custom-only command. |
