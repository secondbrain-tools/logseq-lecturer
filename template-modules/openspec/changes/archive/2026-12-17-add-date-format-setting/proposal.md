# Proposal: add-date-format-setting

## Why and outcome

A Publication has a date: the date of generation, a fixed date, a free text such as "Summer term 2026", or none. Each output formats a real date itself.
- The Slides of Suite Default show `14.12.2026`.
- The PDF's title block shows `2026-12-14`.
- A Template without a date form of its own shows `2026-12-14`.

One Publication therefore shows its date in two forms, and no author can choose the form.

On 2026-12-14, during the review of the A16 drafts, the lecturer asked for a date format setting "global and in the presentation", and accepted the proposal of a fixed list of formats without the time of day.

Outcome:
- A Design profile sets a Date format for all its Publications, and a Publication can set its own.
- The format applies wherever the date appears: the Title Slide, the footer of the Slides and the PDF's title block.
- Suite Default's default is the numeric form, so its Slides look as before and its PDFs change from `2026-12-14` to `14.12.2026`.

## Scope and acceptance

In scope:
- one authoring field, Date format, on Publication and Design profile, with six choices, as a new revision of the authoring contract;
- formatting a generated or fixed date in both outputs, with German and English month names;
- the defaults of Suite Default and of the Lecturer app;
- the control in the ribbons of Publication and Design profile;
- the user guide, the Template's README and `apps/lecturer-app/MODULAR_TEMPLATES.md`.

Acceptance examples are the scenarios in `specs/suite-foundation/spec.md`, `specs/neutral-default-theme/spec.md` and `specs/authoring-ribbons/spec.md` of this change.

Not in scope:
- **The time of day.** The lecturer decided on 2026-12-14 that it is not needed.
- **A free pattern** such as `DD.MM.YYYY`. A fixed list cannot be mistyped.
- **Further languages.** German and English month names only; a further language is one more pair of choices.
- **A custom date text.** The date mode "Custom text" is shown as typed, and "None" shows nothing, whatever the format.
- **Dates elsewhere,** such as the access date of a source in a bibliography. The citation style formats those.

Compatibility:
- The Slides of Suite Default keep `14.12.2026`.
- The PDF of a Publication with Suite Default changes from `2026-12-14` to `14.12.2026`. This is the intended alignment.
- A Template without a date default keeps `2026-12-14`, because the Lecturer app's default is the ISO form.
- A copy of Suite Default made before this change reformats the date itself. It shows the chosen format only after its owner adopts the new Title Slide markup; the user guide says how.
- The plugin's schema gets one field; an author runs Install / update once. A graph without it publishes as before.

## Owning contexts and architecture

Authoring owns the field, its control and its projection. Publishing owns the formatting. The field crosses the Authoring → Publishing contract as an additive revision (ADR-suite-011). It is a field and not a Theme token, because authors choose it per Publication in Logseq (ADR-suite-018). The work follows the implementation map, sections "Template composition and neutral design" and "Contract revision". No port is added.

The change is independent of the other A16 changes. `fill-slide-footer-from-publication` uses it for the placeholder `{date}` and is applied after it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suite-foundation`: one added requirement, "Show the date of a Publication in its date format".
- `neutral-default-theme`: one added requirement, "Show the date in numeric form in Suite Default".
- `authoring-ribbons`: one added requirement, "Choose the date format".

## Decisions and risks

- **A setting on Design profile and Publication (decided by the lecturer on 2026-12-14).** The Design profile is the global level, the Publication overrides it.
- **A fixed list of six formats, no time of day (decided by the lecturer on 2026-12-14).** Numeric, ISO, and the long form and month-and-year form in German and in English.
- **The language is part of the choice (proposed).** The Presentation has no language setting; only the Document has one. Coupling the month names to the Document language would make the Slides depend on a PDF setting.
- **Publishing formats the date, not the Template (proposed).** The formatted text is what a Template receives as the date. A Template no longer needs a date macro, and both outputs agree.
- **Risk: Template copies.** A copy that still reformats the date turns the ISO form into the numeric form and leaves other forms as they are. The effect is limited to copies; the user guide shows the one-line change to adopt.
- **Sequencing.** Apply starts after the work of `refresh-suite-default-slides` is committed, because both edit the Title Slide markup of Suite Default, and before `fill-slide-footer-from-publication`.
