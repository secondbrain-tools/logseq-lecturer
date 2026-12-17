# Proposal: fill-slide-footer-from-publication

## Why and outcome

The footer of a Slide shows what the Template wrote into its files. Suite Default shows the date, the title of the Publication and "3 / 24"; a Template without a footer of its own gets the author, the date and the slide number from the Lecturer app. An author can hide the footer on a Slide but cannot change what it says. Whoever wants the author's name, the chapter or a course name in the footer has to copy and edit a Template.

`todo.md`, entry A16 (2026-12-13), lists "the content of the footer". On 2026-12-14 the lecturer decided: the footer becomes slots that the Publication fills, with three fields, with variables such as title and author, and with a default from the Template.

Outcome: a Publication or a Design profile sets three footer texts — left, center and right — in the ribbon. A text can contain placeholders: `{title}`, `{subtitle}`, `{author}`, `{date}`, `{chapter}`, `{slide}` and `{slides}`. A text that is not set comes from the Template. Suite Default's defaults are `{date}`, `{title}` and `{slide} / {slides}`, so every existing Presentation shows the same footer texts as before.

## Scope and acceptance

In scope:
- three authoring fields on Publication and Design profile, with a new revision of the authoring contract;
- the placeholders, the value `{none}` for an empty slot, and the notice for an unknown placeholder;
- the resolution Publication, Design profile, Template, Lecturer app;
- the footer that the Lecturer app renders for a Template without one, and the footer of Suite Default;
- the three fields in the ribbon of a Publication and a Design profile;
- the user guide, the Template's README and `apps/lecturer-app/MODULAR_TEMPLATES.md`.

Acceptance examples are the scenarios in `specs/neutral-default-theme/spec.md` and `specs/authoring-ribbons/spec.md` of this change.

Not in scope:
- **The PDF.** A page of the Document keeps its page number. The review that led to A16 looked at Slides only.
- **A footer text for one Chapter or one Slide.** `{chapter}` covers the common wish. A Slide can still hide its footer.
- **Formatted text, links and images in the footer.** A footer text is plain text on one line. A logo is a later change of A16.
- **A footer default in a Theme.** A Theme may set only its appearance fields today. A lecturer who wants one footer for many Publications sets it in a Design profile.
- **Local Template copies.** A copy made before this change keeps the footer it draws itself until its owner adopts the new one.
- **The demo graph.** It sets no footer text.

Compatibility:
- A Publication without the new fields shows the same footer texts as today, with Suite Default and with a Template that uses the app's footer.
- One position changes in Suite Default: the title moves to the exact center of the Slide's content area. Today it is centered in the space that the date leaves, which is slightly to the right.
- "Hide footer" on a Slide, and the rule that a Title Slide has no footer, are unchanged.
- The plugin's schema gets three fields; an author runs Install / update once. A graph in which they are not installed publishes as before.
- Field identities, stored values and the meaning of existing fields do not change.

## Owning contexts and architecture

Authoring owns the three fields, their place in the ribbon and their projection in the authoring contract. Publishing owns what the fields mean in a Presentation: resolution, placeholders and rendering. The fields cross the existing Authoring → Publishing contract as an additive revision (ADR-suite-011). The work follows the implementation map, sections "Template composition and neutral design" and "Contract revision". No port is added.

The change is independent of `declare-theme-tokens` and `ship-fonts-with-themes`. It builds on the footer of `refresh-suite-default-slides`, which places the footer outside the scaled Slide.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `neutral-default-theme`: two added requirements, "Fill the footer of a Slide from the Publication" and "Show three footer texts in Suite Default".
- `authoring-ribbons`: one added requirement, "Edit the footer texts of the Slides".

## Decisions and risks

- **Fields, not Theme tokens (decided).** ADR-suite-018 admits a ribbon field when authors need the value in Logseq. A footer text belongs to one Publication and its author; the lecturer decided on three fields on 2026-12-14.
- **Three fixed slots (decided by the lecturer).** Left, center, right. A Template places them; it does not declare its own set.
- **Placeholders in single braces (accepted by the lecturer in the review of 2026-12-14).** `{title}` is short and is not Logseq's macro form `{{…}}`. Whether Logseq stores and shows such a text property unchanged was not tried, because the Logseq connection was down; the first task tries it.
- **`{slide}` and `{slides}` instead of "page" (accepted by the lecturer in the review of 2026-12-14).** The product calls the unit a Slide. The number is the position in the generated Presentation, as today's footer shows it; it is not the Slide reference of the outline.
- **`{none}` for an empty slot (accepted by the lecturer in the review of 2026-12-14).** An empty field means "use the default". An author needs a way to say "nothing here"; `{none}` as the whole text does that.
- **An unknown placeholder is a notice (accepted by the lecturer in the review of 2026-12-14).** The text is shown as typed, the notice lists the known placeholders, and the export continues, as for a misspelled font.
- **`{date}` uses the Date format (decided by the lecturer on 2026-12-14).** The change `add-date-format-setting` formats the date for every output; `{date}` takes that text. This change is applied after it.
- **Risk: slide numbers.** Suite Default computes "3 / 24" in the browser today; afterwards the renderer writes it. Both must agree for every deck, including decks with generated contents Slides. The first slice proves this before anything is switched.
- **Risk: long texts.** Three free texts can be wider than the Slide. Suite Default keeps each on one line and shortens what does not fit.
- **Risk: a second active ribbon change.** `refine-content-ribbons` rewrites the requirement that assigns fields to tabs. This change adds a requirement of its own and names the tab; the two are read together at integration.
- **Sequencing.** Apply starts after the work of `refresh-suite-default-slides` is committed, because both edit the footer of Suite Default.
