# Design

GUI composition calls YamlConfig(tolerate_errors=True). The default remains strict for programmatic clients. The GUI loader handles YAML/read/shape errors, validates the endpoint and actual catalog, and reports startup_issues. Wrong known setting types use session defaults. A missing relative template-modules alias maps to packaged resources; invalid custom catalogs recover only in GUI session configuration. On unusable output storage the GUI selects a temporary session directory and reports its path. Saved YAML is never rewritten by startup.

The window renders a persistent configuration notice and detailed Log entries while preserving access to Settings. Config resolution is shared by YamlConfig and PresentationRuntimeManager. No protected domain/spec baseline is modified. Installed GUI smoke covers blank, legacy, malformed YAML and invalid catalog configurations in isolated HOME/XDG_CONFIG_HOME; source GUI regression also covers an unusable /proc output path. CLI/export validation stays strict.

Document this behavior in user-doc/README.md. Rebuild distribution bytes, invalidate previous candidate receipts, and hand the AppImage to the user for mounted manual acceptance. Record actual results without claiming manual acceptance or archive.
