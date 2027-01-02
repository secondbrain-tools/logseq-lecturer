# Impact of contextual Block types

## Reviewed basis

The planning base is main at `c58adc5`. The [implementation map](../../specs/suite-foundation/architecture/implementation-map.md) and [runtime view](../../system-architecture/runtime.md#editing-in-logseq) describe Edit lecture. On this revision `structureAction` returns inline Chapter or Slide offers. The earlier standalone Block experiment is outside this revision. This change includes that primary action and does not require the experiment to be merged.

## Owners and consumers

| Capability or overlay | Effect |
| --- | --- |
| [authoring-ribbons/spec.md](../../specs/authoring-ribbons/spec.md) and [add-lecture-tag-actions](../add-lecture-tag-actions/specs/authoring-ribbons/spec.md) | Authoring extends inline assignment. The full modified requirement targets the active predecessor's addition, which still excludes deeper offers. Preserve the baseline rules for header controls, refresh, long pages and native focus. |
| [add-interactive-browser-panes](../add-interactive-browser-panes/specs/interactive-browser-panes/spec.md) | Reuse the standalone pane, Browser entries and nested Groups. The change only offers existing tags. The rules for a valid presentation, the Live Coding preset and service activation stay with their owners. |
| [slide-context-formatting/spec.md](../../specs/slide-context-formatting/spec.md) | Keep content formatting independent. A separate row action can coexist with the code entry, including while its editor is open. |
| [block-type-defaults/spec.md](../../specs/block-type-defaults/spec.md) and [interactive-app-components/spec.md](../../specs/interactive-app-components/spec.md) | Existing defaults and component configuration apply after the explicit type choice. |
| [Arrange](../add-arrange-to-outlines/proposal.md) and Publishing | No additional layout command, child generation, move or change to export eligibility. The same stored tags and properties have the same meaning as manual entry. |

## Boundary and documentation effects

The outline drives Edit lecture through the existing verified assignment path. Authoring needs more parent identities and a choice of installed tags. The injected read and write operations already supply both. The SDK, schema, graph preferences, API and configuration keys stay unchanged. The design maps the implementation and delivery of the tutorial, ribbon guide, Browser examples, plugin README and runtime view. Installation and upgrade procedures still apply. The model and decision assessments cover protected meaning.

## Slide reference impact

- `apps/lecturer-plugin/src/main.js` no-impact — A failed assignment returns an explicit failure for refreshing the outline. The existing presentation sequence is unchanged.
- `apps/lecturer-plugin/src/outline-controls.js` no-impact — The type menu writes existing content tags. It creates no Slide and changes no reference calculation.

- `openspec/changes/offer-contextual-block-types/specs/authoring-ribbons/spec.md` no-impact — The menu assigns existing content types. It leaves Slide order, eligibility and reference numbering unchanged.
