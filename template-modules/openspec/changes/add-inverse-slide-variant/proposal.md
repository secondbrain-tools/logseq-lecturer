# Proposal: add-inverse-slide-variant

## Why and outcome

An author can give a Slide a dark background colour or a dark image, but the text of the Slide keeps the Theme's dark text colour and becomes unreadable. A Slide that stands out from the rest — a dark Title Slide, a statement on a dark ground, a photo with light text — therefore needs a copy of the Template.

`todo.md`, entry A16 (2026-12-13), lists "a dark variant of a Slide". On 2026-12-14 the lecturer agreed that dark Slides become a Slide variant named `inverse`, and asked how to ensure that every Theme defines it.

Outcome: an author sets the variant of a Slide to Inverse in the ribbon. The Slide then uses the Theme's colours the other way round: its text colour becomes the background and its background colour the text. Titles, lists, callouts, tables, the footer and formulas stay readable. Every Theme has the variant without doing anything, because the colours are derived from the Theme's own; a Theme that wants other colours for inverse Slides sets three Theme tokens.

A Publication or a Design profile can also make Inverse the default for all its Slides, and a single Slide can then still be Standard. A Chapter, a Publication or a Design profile chooses the variant of the generated Chapter-start Slides, so that every Chapter can open on a dark Slide. Both settings sit where the author already sets the transition and the Chapter-start slide.

## Scope and acceptance

In scope:
- the field Slide variant on a Slide, and as a default on a Publication and a Design profile;
- the field Chapter-start variant on a Chapter, a Publication and a Design profile;
- a new revision of the authoring contract with both fields;
- the declaration of the Slide variants a Template supports, and the notice for a variant it does not support;
- the inverse colours of Suite Default, as three Theme tokens with derived defaults;
- the mark that tells a Template whether a Slide is dark, and light formulas on a dark Slide in Suite Default;
- the controls in the ribbons of a Slide, a Chapter, a Publication and a Design profile;
- the user guide, the Template's README and `apps/lecturer-app/MODULAR_TEMPLATES.md`.

Acceptance examples are the scenarios in `specs/neutral-default-theme/spec.md` and `specs/authoring-ribbons/spec.md` of this change.

Not in scope:
- **A variant for one generated contents or bibliography Slide.** These Slides follow the default variant of their Publication; they have no Slide in the outline that could carry a value of their own.
- **The PDF.** The Document has no Slides; the field applies to the Presentation.
- **Images and diagrams.** They are shown as authored. A diagram with dark lines needs a block background on an inverse Slide; the user guide says so.
- **A second logo for inverse Slides.** It belongs to the later logo change of A16.
- **More variants.** The declaration allows them; this change defines `standard` and `inverse` only.
- **Local Template copies and the demo graph.** Neither is changed.

Compatibility:
- A Presentation without the field renders as before, with one exception stated next.
- A Publication whose Theme has a background darker than its text shows its formulas light instead of black on all Slides. Today they are black on dark there.
- A Template that declares no variants renders every Slide as standard and reports a notice for a Slide that asks for Inverse.
- The plugin's schema gets two fields; an author runs Install / update once. A graph without them publishes as before.

## Owning contexts and architecture

Authoring owns the two fields, their controls and their projection. Publishing owns the meaning: which variants a Template supports, the colours, and the rendering. The fields cross the Authoring → Publishing contract as an additive revision (ADR-suite-011). The colours are Theme tokens (ADR-suite-018). The work follows the implementation map, sections "Template composition and neutral design" and "Contract revision". No port is added.

The change builds on `declare-theme-tokens` for the three tokens. It edits the same Template script as `fill-slide-footer-from-publication`; the two are applied one after the other, in either order.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `neutral-default-theme`: two added requirements, "Render a Slide in a variant that the Template supports" and "Offer an inverse Slide variant in Suite Default".
- `authoring-ribbons`: one added requirement, "Choose the variant of Slides".

## Decisions and risks

- **A variant, not a colour pair per Slide (decided by the lecturer).** The Slide says what it is; the Theme says how that looks.
- **A default variant for all Slides (decided by the lecturer on 2026-12-14).** The lecturer preferred a default on the Publication and the Design profile over a Theme with dark colours: it is easier to choose and always the same. The field Slide variant is allowed on those types and acts as the default of their Slides, as the transition does.
- **The variant of Chapter-start Slides is set where the Chapter-start slide is set (decided by the lecturer on 2026-12-14).** A field Chapter-start variant on a Chapter, a Publication and a Design profile, like the other Chapter-start settings. Without a value a Chapter-start Slide takes the default Slide variant of its Publication.
- **Derived defaults answer "does every Theme define it?" (proposed).** The Template declares the variant and derives its colours from the Theme's text, background and accent. No Theme can lack it, and none has to be edited.
- **A choice field, not a yes/no field (proposed).** A third variant, for example a Slide on the accent colour, can be added later without a new field.
- **An unsupported variant is a notice and the Slide stays standard (decided by the lecturer on 2026-12-14).** An unsupported Title Slide style stops generation today. A colour variant does not change what a Slide says, so the export continues.
- **The app tells the Template whether a Slide is dark (proposed).** Formulas are images with black glyphs. A Template cannot compare colours in a stylesheet; the app knows the resolved colours and marks each Slide.
- **Code keeps its standard colours (proposed).** A code block with highlighting keeps the surface and colours it has on a standard Slide, because a highlighting style is made for one background.
- **Risk: contrast of derived colours.** An accent chosen for a light background can be too dark on the inverse background. Suite Default lightens it; tests measure contrast with the Theme `default`. A Theme with unusual colours sets the tokens.
- **Risk: formulas with their own colours.** Brightening changes a coloured formula's lightness. The hue is kept as far as a filter can; a test covers black and one coloured formula.
- **Risk: Theme stylesheets.** A Theme that sets colours in its own stylesheet instead of fields and tokens is not seen by the app's dark mark. The user guide names fields and tokens as the supported way.
- **Sequencing.** Apply starts after `declare-theme-tokens` is applied and the work of `refresh-suite-default-slides` is committed.
