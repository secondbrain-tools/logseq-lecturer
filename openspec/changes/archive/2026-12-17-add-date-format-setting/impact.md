# Impact: add-date-format-setting

## Reviewed baseline

- Revision `83ecac6` on branch `fix-demo-graph-findings`, with the uncommitted work of `refresh-suite-default-slides` in the checkout.
- No baseline requirement states how the date of a Publication is shown. `openspec/specs/authoring-ribbons/spec.md` and the unsynced delta of `refine-content-ribbons` place Date in the Publication tab of a Publication.
- Code read on 2026-12-14:
  - `apps/lecturer-plugin/docs/authoring-contract.json`: `date_mode` (`generation`, `fixed`, `custom`, `none`), `publication_date` and `date_label`, all on Publication only.
  - `apps/lecturer-app/app/authoring/styling.py` (`metadata`): a generated date is the generation's local date in ISO form; a fixed date is checked and kept in ISO form; a custom label is passed as typed; the result has the members `date` and `dateMode`.
  - `template-modules/templates/suite-default/presentation.html`: the macro `display_date` turns an ISO date into `DD.MM.YYYY` for the modes `fixed` and `generation`; the Title Slide and the deck footer use it.
  - `apps/lecturer-app/app/renderer/typst_renderer.py`: the PDF's title block prints the metadata's `date` as it is.
  - `apps/lecturer-app/app/renderer/presentation.py`: the title metadata and the app's own footer print the metadata's `date` as it is.
  - `app/authoring/resolver.py`: a field resolves through Publication, Design profile, Template defaults and Lecturer defaults.
  - `app/template_architecture/resolver.py`: a Template's `authoring-defaults` may set any field that is not a selection or source data.
- Evidence gaps:
  - Whether any Template outside this repository reads `metadata.date` and parses it was not checked.
  - Where the Lecturer defaults are defined was not traced; the design names the resolver's parameter.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason / changed requirement |
| --- | --- | --- | --- |
| `suite-foundation` | Owner of Plan output and of the implementation map | Contract delta and companion publication | One added requirement on the date's form; one sentence in the map. |
| `neutral-default-theme` | Owner of the look of Suite Default | Contract delta | One added requirement for Suite Default's default. |
| `authoring-ribbons` | Owner of the ribbons | Contract delta | One added requirement for the control. |
| `document-heading-numbering`, `presentation-contents` | Neighbours in the same ribbons and outputs | Unchanged | No date involved. |
| `command-line-automation` | Consumer of the packaged contract | Unchanged | No command changes. |
| `demo-graph` (unsynced delta of `add-demo-graph`) | Consumer bound by its coverage rule | Unchanged requirement; changed source | The Demo graph uses every implemented choice or excludes it with a reason; the six choices need uses or exclusions. |
| `fill-slide-footer-from-publication` (active change) | Consumer | Its delta and design are aligned in this planning step | `{date}` uses the resolved format. |

## Boundary assessment

- **Edit publication (Authoring).** One choice field on Publication and Design profile. Changed: the plugin's schema definition, help, ribbon placement, the exported projection.
- **Contract Authoring → Publishing.** A new revision file `date-format-authoring-extension.json`; additive under ADR-suite-011.
- **Plan output (Publishing).** `app/authoring/styling.py` formats the date; the metadata keeps the ISO date under a member of its own. Created: the formatting as a pure function with a table of month names.
- **Publish generation (Publishing).** The renderers print the formatted date as before; the Suite Default shell loses its macro.
- **Template artifact `suite-default` and bundled catalog.** Manifest default, shell; bundled copy, inventory and receipt follow.
- **Demo graph.** Uses or exclusions for the six choices.

No port is added.

## Model, architecture, and documentation effects

- Domain model and glossary: not affected (`domain-model-changes.md`).
- `openspec/specs/suite-foundation/architecture/implementation-map.md`: one sentence.
- ADRs: none added (`architectural-decisions.md`).
- `contracts/README.md`: the list of Authoring-owned revisions gains "Date format".
- `apps/lecturer-app/MODULAR_TEMPLATES.md`: a Template receives the date formatted; `metadata.dateIso` for its own use.
- `template-modules/templates/suite-default/README.md`: the default format.

## Slide reference impact

- `openspec/changes/add-date-format-setting/specs/authoring-ribbons/spec.md` no-impact — The delta adds a control for the date format; it does not change Outline references or presentation eligibility.
- `openspec/changes/add-date-format-setting/specs/suite-foundation/spec.md` no-impact — The delta defines how a date is written; the numbering of Slide references and presentation eligibility keep their requirements.
- `apps/lecturer-app/app/contracts/date-format-authoring-extension.json` no-impact — The extension adds only the field `date_format`, which takes no part in Slide references or presentation eligibility.
- `apps/lecturer-app/app/contracts/manifest.json` no-impact — The manifest only adds the checksum and order of the extension of this change; the fields that decide Slide references and presentation eligibility keep their definitions.
- `apps/lecturer-plugin/config/authoring-semantics.js` no-impact — The date format gains its default scopes; no default or condition of a field that decides presentation eligibility changes.
- `apps/lecturer-plugin/config/design-schema.js` no-impact — The date format field is added; no field that decides Slide references or presentation eligibility changes.

## arc42 impact

No view changes.

## User documentation impact

| Audience / task / changed prerequisites | Existing unit / navigation / gap | Action / reason |
| --- | --- | --- |
| Author who wants another date form | `user-doc/README.md`, the Publication tab passage that names Date | Add: Date format, the six choices with examples, where it applies, and that a custom text is shown as typed. |
| Author who sets it for all lectures | `user-doc/defaults.md`, the profile setup example | Add Date format to the profile's settings. |
| Maintainer of a template copy | `user-doc/themes.md`, "Customize a template copy" | Add: the date arrives formatted; replace a date macro by the plain value. |
