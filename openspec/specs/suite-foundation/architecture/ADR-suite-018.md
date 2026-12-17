# ADR-suite-018: Add appearance values as Template-declared Theme tokens before authoring fields

Status: Accepted
Date: 2026-12-14
Scope: Publishing (Template and Theme composition); boundary to the authoring contract
Provenance: Discussion of `todo.md`, entry A16, on 2026-12-14. The lecturer stated that fonts, base sizes, margins and accents belong to the Theme and chose "interface and tokens" as the first change. The lecturer accepted this record on 2026-12-14, after reading the planning artifacts of `declare-theme-tokens`.

## Context

ADR-suite-003 composes independently identified Themes against Templates that opt into an appearance interface. The interface is one ID, `suite-appearance-v1`, that both manifests state. It does not say which values a Theme can supply.

In practice a Theme manifest can set exactly the values that are fields of the authoring contract with a path below `theme.`: three colours, five tone colours, one font, the spacing and the radius. Each such value needed a contract field, a schema installation in every graph and a place in the ribbon of the Lecturer plugin (ADR-suite-011 governs how fields are added and revised). Every other value is reachable only through a stylesheet resource of the Theme, which nothing validates and which works for one output.

Entry A16 lists further values that the default design cannot offer "without new fields": the text size and the margin of a Slide, a second accent colour, a heading font and others. More values of this kind are expected with the planned Slide variant and the logo positions.

## Decision

A new appearance value of a Template is introduced as a Theme token: the Template declares its name, type and outputs in its manifest, and a Theme sets it by name. Publishing validates names and types during Template composition and delivers resolved tokens to both outputs.

A field of the authoring contract is added for such a value only when authors need to set it in Logseq, and then by a change of its own under ADR-suite-011. Until then a Design profile replaces a token through the existing field **Theme extensions**.

The existing theme fields stay fields. The appearance interface keeps its ID: declarations are additive, and a Theme without tokens stays valid.

## Alternatives considered

- **One authoring field per value.** Consistent with **Theme spacing** and **Theme radius**, and editable in the ribbon. Each value then changes the contract, the installed schema of every graph and the plugin, although most of these values are set once per institution and not per graph.
- **Keep Theme stylesheets as the only way.** Needs no change. The values stay unnamed, unchecked and limited to the Presentation, and the question which values a Theme can set keeps having no answer outside the Template's CSS.
- **Free-form tokens without a declaration.** A Theme could pass any name to the Template. A misspelled name would have no effect and no message, and the catalog could not list what a Template accepts.
- **A new interface ID with a fixed token list for all Templates.** Makes every compatible Template accept the same tokens. Template copies made earlier would become incompatible with every Theme at once, and a Template could not add a token of its own.

## Consequences

- A Template's manifest is the list of what its Themes can set; `catalog show` reports it.
- A value can be added without a change to the authoring contract, the installed schema or the plugin.
- Authors who want to change such a value in Logseq write a JSON object in **Theme extensions**, which is less convenient than a ribbon field. This is accepted until a value proves to need a field.
- A Theme that sets a token is tied to Templates that declare it. A template copy made before a token existed ignores the value, and Publishing reports it with a warning. (Changed by the lecturer on 2026-12-15; the first version of this record said that the copy rejects the Theme.)
- Two kinds of Theme value exist side by side: theme fields, which every Template receives, and Theme tokens, which one Template declares. The user guide has to keep them apart.

## References

`openspec/specs/suite-distribution/architecture/ADR-suite-003.md`; `openspec/specs/suite-foundation/architecture/ADR-suite-011.md`; the requirement "Declare and resolve Theme tokens" and `design.md` of the change `declare-theme-tokens`; `todo.md`, entry A16.
