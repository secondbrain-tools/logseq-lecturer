### Block Tone selection and rendering

Install schema uses the Authoring projection in `apps/lecturer-plugin/config/design-schema.js` and the installation filter in `src/installer.js`. SchemaInstaller reads existing retired identities for diagnostics and limits Setup writes to the installation projection. The outline and inspector invoke Edit publication through `src/ribbon-model.js` and `src/ribbon-view.js`. Existing native write guards and the Logseq SDK gateway handle persistence.

Publishing loads the ordered block-tones extension through `app.contracts.load_contracts`. NativeDecoder and NativeAdapter bind stored identities to settings and diagnostics. SettingsResolver resolves View and Tone independently in TargetPlanner. NativeProcessor supplies the captured resources and Template identity to PresentationRenderer and DocumentRenderer. Suite Default binds the HTML status via native-adapter.css and the PDF marker via native.typ.

The build check in `scripts/tone_icons.py` compares the plugin SVG path module, Suite Default masks and embedded Typst paths with the licensed manifest in `template-modules/tone-icons`. The two installed products have no runtime dependency on each other. The installer, ribbon, native adapter, HTML, compiled PDF and production look tests cover these bindings. The JavaScript and Python architecture checks reject outward core imports.
