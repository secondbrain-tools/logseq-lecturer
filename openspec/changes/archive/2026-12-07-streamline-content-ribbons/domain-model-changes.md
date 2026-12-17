# Domain model and language changes: Streamline the content ribbons

## Assessment

| Scope | Disposition | Basis |
| --- | --- | --- |
| Authoring, process Edit publication | Reuse existing | The glossary and the foundation model define its scope, start and completion. The change alters how settings are presented and reached, not when editing starts, what a save is, or when it is complete. |
| Native fields, choices and values | Not affected | Every control writes an existing field with an existing value. Missing, explicit and inherited states keep their meanings from the native contract indexed by `contracts/README.md`. |
| Publishing, Plan output and Publish generation | Not affected | No stored meaning, default or precedence changes. |
| Ribbon presentation language | Change required, presentation terms only | The delta introduces names for presentation states that the baseline does not have. They describe the editor, not the publication model. |

## Changed meaning and terminology

The following terms are proposed additions to the ribbon language of `authoring-ribbons`. They are not domain concepts and receive no entry in the foundation domain model.

- **Linked setting** (proposed): a setting that can be stored for both outputs and per output, shown as one control because no output-specific difference is stored. Before: not established; the baseline shows a Shared, a Presentation and a Document group.
- **Split setting** (proposed): the same setting shown with one control per output. Splitting is a display state. Before: not established.
- **Join** (proposed): the explicit author action that removes the difference between the outputs of a split setting. Before: not established.
- **Output mark** (proposed): the sign that states whether a group or control applies to the presentation only or to the document only. No mark means both outputs. It replaces the group titles Presentation, Shared and Document on Slide, Group and Block. The stored target of each field is unchanged.
- **More** (rename of a label): the tab formerly labelled "Additional settings". The tab's identity and its Compatibility group remain.
- **Crop to fill** (rename of a label): the on state of the existing Cropping choice "Fill frame and crop edges". The off state is "Show whole image". The retired value Natural keeps its treatment under `media-sizing`.
- **Linear in document** (proposed label): the existing document layout value Flow, presented as a switch beside a linked layout.

Established terms that keep their meaning: local value, normal fallback, Reset, As Shared, Design default, Use defaults, Not set, detail, task tab, field search.

## Consequences and open questions

All additions are wording for presentation states. No public API, configuration key, native identity or stored data changes. Search and accessible names keep the full property names, so existing names such as "Presentation layout" stay findable.

Affected symbols and texts are the tab label in `config/ribbon.js`, help strings in `src/ribbon-model.js` that name "Additional settings", the labels of the cropping choices at the control, and the user guide passages listed in `impact.md`.

Resolved on 2026-12-06: the author wants Bullets set for both outputs together, with the option to split it per output. Bullets is therefore a linked setting like View and Tone, and "Outline bullets" remains the name of its document field in search and accessible names.

## Publication mapping

| Existing source / inspected basis | Proposed section or change-local draft | Maintained destination |
| --- | --- | --- |
| `openspec/specs/authoring-ribbons/spec.md`, requirement texts without these terms | The terms are defined where they are used, in `specs/authoring-ribbons/spec.md` of this change | `openspec/specs/authoring-ribbons/spec.md` through requirement integration |
| `openspec/system-architecture/glossary.md`, entry Edit publication | No draft | No change. The glossary links process and model owners and does not list editor wording. |
