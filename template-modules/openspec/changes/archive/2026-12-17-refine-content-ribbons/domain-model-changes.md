# Domain model and language changes: Refine the content ribbons

## Assessment

| Scope | Disposition | Basis |
| --- | --- | --- |
| Authoring, process Edit publication | Reuse existing | The glossary and the foundation model define its scope, start and completion. The change alters how settings are arranged, presented and reached, not when editing starts, what a save is or when it is complete. |
| Native fields, choices and values | Change required, status only | Ten fields change their authoring status to retired, as listed in `impact.md`. Their identities, storage paths and stored values stay unchanged. Retired keeps the meaning established by ADR-suite-011 and the `media-sizing` retirement. |
| Publishing, Plan output | Change required, rule only | Chapter-start selection no longer reads saved chapter overview values. The concepts Chapter-start slide, Presentation roadmap and Chapter contents keep their definitions. |
| Ribbon presentation language | Change required, presentation terms only | The wording below describes the editor, not the publication model. |

## Changed meaning and terminology

**Retired-input notice** (proposed). The single notice in a ribbon that discloses stored values of retired fields and points to Logseq's own property editor for their removal. It is presentation wording in `authoring-ribbons` and not a domain concept.

Renamed ribbon labels. The native field and choice labels stay as they are, and field search keeps the native names.

| Context | Before | After |
| --- | --- | --- |
| Date choices | Generated, Custom, Custom label, None | Auto, Date, Text, None |
| Sources groups | Generation and style | Bibliography; Citations |
| Contents group | Inclusion | Chapter numbering |
| Toggle | Bibliography enabled | Bibliography |

Retired presentation wording:

- the group and detail **Compatibility**;
- the Publication tab **More**;
- the tab **Defaults** on Publication and DesignProfile;
- the option **No outputs** at Outputs. The stored value still exists, and the notice names it.

Established terms that keep their meaning: local value, normal fallback, Reset, linked setting, split setting, Join, output mark, detail, task tab, field search, Chapter-start slide, Presentation roadmap, Chapter contents, retired input.

## Consequences and open questions

No public API, configuration key or native identity changes. The retired fields stay readable in the contract, so stored values stay diagnosable.

Resolved on 2026-12-09: the author accepted that the document no longer receives automatic chapter-local contents lists. Explicitly placed Contents blocks with the scope Current chapter remain the manual route.

## Publication mapping

| Existing source / inspected basis | Proposed section or change-local draft | Maintained destination |
| --- | --- | --- |
| `openspec/specs/authoring-ribbons/spec.md` | The wording is defined where it is used, in `specs/authoring-ribbons/spec.md` of this change | Same file, through requirement integration |
| `openspec/specs/presentation-contents/spec.md` and `openspec/specs/suite-foundation/spec.md` | The retirement rules in the deltas of this change | Same files, through requirement integration |
| `openspec/system-architecture/glossary.md`, entry Edit publication | No draft | No change. The glossary does not list editor wording. |
