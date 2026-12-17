# Proposal: declare-theme-tokens

## Why and outcome

A Theme supplies appearance for a compatible Template (`openspec/specs/suite-foundation/domain-model.md`, "Theme"). Today a Theme manifest can set only the values that have a Design profile field: the colours, one font, the spacing and the radius. Everything else a Theme reaches only through a stylesheet resource that replaces custom properties of the Template. That path needs knowledge of the Template's CSS, nothing checks a name or a value, and a Design profile cannot replace such a value.

The review of the Suite Default Slides collected wishes of this kind in `todo.md`, entry A16 (2026-12-13). The lecturer discussed the entry on 2026-12-14 and stated the direction: fonts, base sizes, margins and accents belong to the Theme. The open question was how anyone knows which values a Theme can set, for example how many accent colours exist.

Outcome: a Template declares the named appearance values that a Theme may set, each with a type. This proposal calls such a value a **Theme token** (proposed term, `domain-model-changes.md`). A Theme sets a token by name in its manifest. Publishing ignores a name that the Template does not declare and reports it with a warning; it rejects a value of the wrong type before it generates anything. `catalog show` lists the tokens of a Template, so the question "what can a Theme set here?" has an answer that does not require reading CSS.

Suite Default declares its first three tokens for the Presentation: the text size of a Slide, the inset of a Slide's content, and a second accent colour. The bundled Theme `default` gets a second accent of its own, the burnt orange `#b5541c` next to its teal-blue accent `#1b5f7a`.

## Scope and acceptance

In scope:
- the declaration of Theme tokens in a Template manifest and the token values in a Theme manifest;
- the resolution of a token: Design profile, then the Theme chain from derived Theme to Base theme, then the Template's default;
- the warning about an undeclared token and the rejection of a value of the wrong type;
- the delivery of resolved tokens to the Presentation and to the Document;
- the three tokens of Suite Default named above, for the Presentation;
- `catalog show` for a Template and for a Theme;
- the user guide's Themes and command-line pages, the Template's README and `apps/lecturer-app/MODULAR_TEMPLATES.md`.

Acceptance examples are the scenarios in `specs/neutral-default-theme/spec.md` and `specs/command-line-automation/spec.md` of this change.

Not in scope:
- **Fonts.** A heading font and a PDF font other than DejaVu need font files that a Theme ships and that both renderers and the PDF compiler load. That is a change of its own; it will add its tokens through the mechanism of this change.
- **Title capitalization.** Three requirements of the unintegrated change `refresh-suite-default-slides` fix the capitalization "that the author wrote". A token that replaces it follows after that change is integrated. A Theme stylesheet can set it meanwhile, as today.
- **Fields in Logseq.** No field of the authoring contract is added, and the Lecturer plugin does not change. A Design profile replaces a token through its existing field **Theme extensions**. Whether a token gets a field of its own in the ribbon is decided per token, later.
- **The footer, logos, the Slide variant `inverse` and images as annotated blocks.** These are the other parts of entry A16 and are separate changes.
- **Tokens for the Document of Suite Default.** The mechanism delivers tokens to the Document, but Suite Default declares none for it in this change, because the look of the PDF was not reviewed.
- **Local Themes outside this repository.** They keep working unchanged; none is converted.

Compatibility:
- A Theme without tokens and a Template without declarations behave as before. The appearance interface keeps its ID `suite-appearance-v1`.
- Text size and inset do not change: the two Template defaults equal the present values (36 px, 56 px).
- With the bundled Theme `default`, three marks change colour from the teal-blue accent to `#b5541c`: the short rule of a Plain Title Slide, the highlighted current entry of a contents list, and the optional heading marker. With any Theme that neither extends `default` nor sets the token, they keep the accent.
- A Theme stylesheet that sets `--r-main-font-size` or `--pad` keeps its effect, because it is loaded after the Template's stylesheets.
- **Theme extensions** keeps accepting any JSON object. Only a key that has the name of a declared token gets a meaning and a type check.
- A copy of Suite Default made before this change declares no tokens. Publishing ignores the tokens of a Theme with such a copy and reports a warning that names the Theme, the token and the Template. This includes the bundled Theme `default`, which sets `accent-secondary`.

## Owning contexts and architecture

The change belongs to Publishing. Template composition (`apps/lecturer-app/app/template_architecture/`) reads the manifests and resolves the Theme chain; the settings resolution of Publishing (`app/authoring/resolver.py`, `styling.py`) turns Theme values into validated data; the two renderers write them into the outputs; the command-line adapter reports the catalog. The work follows the existing bindings of the implementation map, section "Template composition and neutral design". No port is added. Authoring is not affected.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `neutral-default-theme`: two added requirements, "Declare and resolve Theme tokens" and "Offer Slide text size, Slide inset and a second accent as Theme tokens of Suite Default".
- `command-line-automation`: the requirement "Query the composition catalog" additionally reports Theme tokens with `catalog show`.

## Decisions and risks

- **Tokens before fields (decided, `architectural-decisions/ADR-suite-018.md`).** A new appearance value becomes a Theme token that the Template declares. A field of the authoring contract is added only when authors need to set the value in Logseq. The lecturer chose the direction "interface and tokens" and accepted the record on 2026-12-14.
- **Fixed roles instead of a list of accents (decided by the lecturer on 2026-12-14).** The first accent stays the existing theme field **Theme accent**; only the new role is a token. Suite Default gets exactly one further accent role, `accent-secondary`. A list of unknown length could not be used by the Template's stylesheets, which refer to colours by name.
- **Where the second accent shows (decided by the lecturer on 2026-12-14).** The short rule of a Plain Title Slide, the highlighted current entry of a contents list, and the optional heading marker. Headings, links and surfaces keep the accent. Without the token all three keep the accent.
- **A second accent for the bundled Theme (decided by the lecturer on 2026-12-14).** `#b5541c`. A colour derived from the accent was tried and rejected: the opposite hue of `#1b5f7a` at the same lightness is a muddy brown (`#79351b`). Measured on 2026-12-14: contrast 4.94 to 1 against the background `#ffffff`, enough for text in the highlighted entry, and 3.12 to 1 against the text colour `#20252b`, so it reads as a colour. A Theme that extends `default` and changes only its accent inherits the orange; the user guide tells such a Theme to set `accent-secondary` too.
- **A Design profile replaces a token through Theme extensions (decided with ADR-suite-018).** This reuses an existing field whose help text already names "template-specific tokens". The cost is that the author writes a JSON object. The alternative, one ribbon field per token, is left to later changes.
- **An undeclared token is a warning, not a failure (decided by the lecturer on 2026-12-15).** The first version of this change stopped generation. With the token `accent-secondary` in the bundled Theme, that rule rejected every copy of Suite Default made before this change. A misspelled token is still reported; a value of the wrong type still stops generation.
- **Risk: Slides that fit today.** A larger text size or inset reduces the content area. Fit slide content applies as for any other content; this change adds no limit of its own to a token's value.
- **Risk: two ways to set one value.** A Theme stylesheet can still set the custom properties directly, and it wins over a token. The user guide names the token as the supported way and the stylesheet as the way for everything that has no token.
- **Sequencing.** The change builds on the Template files of `refresh-suite-default-slides`, which is applied but not committed or integrated in the checkout of branch `fix-demo-graph-findings` (2026-12-14). Apply starts after that work is committed. Both changes add requirements to `neutral-default-theme`; neither modifies a requirement of the other.
