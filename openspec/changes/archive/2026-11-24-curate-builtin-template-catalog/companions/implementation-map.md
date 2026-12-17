# Publishing implementation map addition

## Select a Theme during Plan output

The CLI drives `app.cli.main` and maps `--theme` to the requested output selections. The native Authoring boundary exposes the optional Publishing Theme reference through the staged authoring extension. `app.template_architecture.resolver.TemplateCompositionResolver` checks exact IDs, matches the Template appearance interface and resolves the single-parent chain. `app.template_architecture.materializer.TemplateMaterializer` captures the resolved Theme and its artifact-scoped assets. `app.native_processor.NativeProcessor._payload` binds the applicable resource roles to the concrete Reveal and Typst renderers. The renderers receive captured resources without reading the catalog.

## Copy template

`ConfigEditor.copy_builtin_template` binds the Publishing application function `copy_template` to the installed resource reader and a publishing adapter. Both concrete adapters live in `template_copy_filesystem.py`. The adapter stages and validates resources before reserving the destination, and publishes the manifest last. The Python architecture classifier marks Copy template as an application boundary. The copy operation and the subsequent settings Save are separate actions.
