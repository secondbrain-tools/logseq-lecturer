# Draft: domain model section "Migrate from Publisher"

Destination: `openspec/specs/suite-foundation/domain-model.md`, Authoring, directly after
"Installed schema fingerprint". Published at integration only (domain-model-changes.md,
Publication mapping). The section text follows the separator.

---

### Migrate from Publisher

The Authoring process that transfers an author's graph content from the Publisher native definitions to the Lecturer native definitions, so that the Lecturer plugin and the Lecturer app can work with it. The author starts it from Setup after Install schema has completed for the Lecturer definitions in the current graph and Publisher definitions were detected. Detection is read-only.

It covers tag assignments of Publisher tags and values of Publisher properties on Pages and Blocks. It also transfers the author's tag titles and tag prefix: titles with the default Publisher prefix receive the default Lecturer prefix, and other titles are kept. These are derived from the Publisher tags in the graph; the Publisher plugin's own plugin-local settings are not read. Publisher definitions outside the schema are not transferred.

The process is complete when every node that carries a Publisher tag or value carries the corresponding Lecturer tag or value, and a verification over the native identity mapping reports no differences. Publisher definitions and values still exist afterwards. Removing them is a separate, later maintenance step.

Outcomes are *Completed*, *Stopped* (interrupted or failed; it can be repeated and converges) and *Blocked* (a conflict found in review; nothing is written). Behavior, review contents and confirmations are specified in the `authoring-setup` specification, requirement "Migrate from Publisher". The process is a temporary transition feature; the change `remove-publisher-transition` removes it.
