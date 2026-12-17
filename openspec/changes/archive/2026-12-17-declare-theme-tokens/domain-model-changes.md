# Domain model and language changes: declare-theme-tokens

## Assessment

| Scope | Disposition | Source and reason |
| --- | --- | --- |
| Publishing, term **Theme token** | Change required: addition | Not established. The model says that a Template "owns the output structure and the supported Theme integration points" (`openspec/specs/suite-foundation/domain-model.md`, "Template"), but it names no such point. This change makes one kind of integration point explicit and lets requirements, manifests, messages and the user guide refer to it. |
| Publishing, terms **Template**, **Theme**, **Base theme** | Reuse existing | Their definitions already cover the change: a Theme token is a supported Theme integration point of a Template, and a Theme supplies appearance by setting it. No sentence of the three definitions becomes wrong. |
| Publishing, processes **Plan output** and **Publish generation** | Not affected | Their scope, start and completion stay as defined. Resolving tokens is part of resolving the Theme, which Plan output already includes. |
| Authoring | Not affected | No field, type or stored value changes. The field **Theme extensions** keeps its meaning as data for the selected Template. |

The term is a proposal of this change. The lecturer used "accents", "base sizes" and "margins" for the values and "Theme" for their owner on 2026-12-14; the word "token" comes from the existing help text of **Theme extensions** ("template-specific tokens") and of **Theme font** ("a reusable design token").

## Changed meaning and terminology

### Theme token (addition, proposed)

A Theme token is a named appearance value that a Template declares and that a Theme can set.

- **Identity.** A token is identified by its name within one Template. The same name in two Templates denotes two tokens; a Theme that serves both sets one value for the name.
- **Declaration.** The Template states the name, the type of the value and the outputs to which the token applies. It can state a default. A token without a default is optional: the Template then uses its own fallback.
- **Value and unknowns.** A token is either set or unset. A set value has passed the check of its type. An unset token has no value; it is not an empty value.
- **Relationships.** A Theme sets tokens of the Template it is composed with. A derived Theme inherits the tokens of its parent. A Design profile can replace a token for the Publications that refer to it.
- **Invariant.** No value reaches an output for a name that the Template of that output does not declare.
- **Distinction from a theme field.** A theme field, for example **Theme accent**, is a field of the authoring contract that an author sets in Logseq and that every Template receives. A Theme token belongs to one Template and has no field of its own.
- **Distinction from external representations.** The manifest keys, the custom property in a stylesheet and the member of a Typst dictionary are representations of a token. They are defined in the design, not in the model.

The requirement "Declare and resolve Theme tokens" in `specs/neutral-default-theme/spec.md` of this change owns the order of resolution and the failures.

## Consequences and open questions

- **Requirements.** The two added requirements of `neutral-default-theme` and the modified requirement of `command-line-automation` use the term.
- **Code and tests.** New symbols use `token` in their names (`design.md`). The existing names `theme_extensions` and `theme.extensions` stay; they name the Design profile's field, which is one source of token values.
- **Messages and documentation.** The failure texts, the Themes page of the user guide, the Template's README and `MODULAR_TEMPLATES.md` use "Theme token".
- **Compatibility.** The addition renames nothing. No public key, command or stored value changes its meaning, with one exception: a key of **Theme extensions** that equals the name of a declared token is now checked against the token's type.
- **Open question.** Whether "Theme token" is the word the lecturer wants in the user guide. It blocks nothing; the term can be changed before integration.

## Publication mapping

| Existing source / inspected basis | Proposed section or change-local draft | Maintained destination |
| --- | --- | --- |
| `openspec/specs/suite-foundation/domain-model.md`, sections "Theme" and "Base theme" (revision `83ecac6`) | Section "Theme token (addition, proposed)" above; the first sentence and the bullets Identity, Declaration and Value become the definition | `openspec/specs/suite-foundation/domain-model.md`, new section `### Theme token` after `### Base theme` |
| `openspec/system-architecture/glossary.md`, section "Publishing" | New row `Theme token \| Value \| [Publishing model](domain-model.md#theme-token)`, placed in alphabetical order after "Theme" | `openspec/system-architecture/glossary.md` |

Both destinations are protected through Apply and are written during integration.
