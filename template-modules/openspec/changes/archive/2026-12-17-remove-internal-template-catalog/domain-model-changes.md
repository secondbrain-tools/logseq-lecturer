# Domain model assessment for removing the app-internal template catalog

## Assessment

Not affected. App, Preset, Theme, Template, Runtime, Plugin and App Component keep their meaning in the Publishing model and the `interactive-app-components` spec. The change removes specific artifact instances from the repository and adds test-only instances. Artifact IDs such as `llm-explainer` stay valid in an external catalog (ADR-suite-003). No model or glossary publication is required.
