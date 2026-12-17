# Polish the Publisher panel

## Why

An impeccable critique of the Publisher panel on 2026-12-05 scored it 19 of 40 on Nielsen's heuristics and recorded 29 findings in `apps/logseq-plugin/.impeccable/critique/2026-12-05T11-15-30Z__index-html.md`. The install review is strong. Maintenance results, removal, the style editor and Help are weak:

- Results of maintenance actions appear only in the operation report, which is collapsed by default. Its one-line summary can show a routine start-up line instead of the result.
- Remove and the exact visibility conversion are enabled before their confirmation conditions hold, and a successful removal has no visible end state.
- Restore shipped styles discards edited style JSON without a way back, and Escape closes the panel while the author types.
- Explanatory prose for maintainers dominates Appearance, Start values, Diagnostics and Help. Help maps source files instead of author tasks and names a control that no longer exists.
- Navigation has no tab semantics, and Diagnostics does not show where the author is.

## What Changes

- Show each Setup maintenance result at its action and keep the collapsed operation report's summary on the latest meaningful entry. Routine start-up entries are shown but not persisted.
- Enable Remove only after the typed confirmation, and the exact conversion only after a preview and the backup acknowledgment. Show the outcome of removal and conversion at the action.
- Offer Undo after Restore shipped styles. Show style validation errors under the editor. Ignore Escape while a form field has focus.
- Structure Appearance into headed groups. Reduce explanatory text to one sentence per control, with the remaining guarantees behind a "How this works" disclosure. Rewrite Help around author tasks and move the maintainer configuration map into a disclosure.
- Use tab semantics for navigation, give Diagnostics a return action, show a sticky save bar on Start values and group its content types by family.
- Improve fallback contrast, tighten the footer to the version and schema version, and add keyboard shortcuts for applying styles and saving start values.

Authoring owns the added requirements in `specs/authoring-setup/spec.md`. The user guide's description of the panel is reviewed. Process behavior of Install schema, Preview changes and Uninstall unused schema in `suite-foundation` is unchanged.

## Declined findings

- F7 (device-first headline) and F18 (always-visible Selected node tab): the `authoring-setup` baseline prescribes the "Not checked on this device" status and a contextual Selected node tab. Changing them needs a separate decision.
- F6 toggle renames: the toggle titles are shared with the plugin's Logseq settings page and diagnostics messages. The descriptions name the effect instead.
- F11 single hide-empty control: the baseline groups the hide-empty-only operation under Maintenance. Its sentence now states how it differs from the option.
