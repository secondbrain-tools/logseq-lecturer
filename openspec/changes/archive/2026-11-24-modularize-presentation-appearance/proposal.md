# Proposal: modularize-presentation-appearance

## Why and outcome

Publication authors need to choose how a Title Slide is arranged without changing its type or duplicating a Template. Theme maintainers need a supported place to apply presentation-edge decoration and style existing layout and Table views. The preserved local Standard Vscode Reveal shell is the first example of both needs.

## Scope and acceptance

- Suite Default provides a `plain` and a `banner` Title Slide style. The Logseq extension offers a scoped choice with inheritance. A local selection takes priority over the Design profile and Theme defaults.
- A Theme can supply edge decoration in the shared Reveal frame. The Default Theme leaves it empty. The existing Hide decoration and Bare slide controls retain their visibility behavior.
- Demonstrate the shared frame with a local, explicitly selectable Theme using the Standard Vscode title image, banner treatment and right/bottom rails. Keep saved legacy selections and presets available. Replacing the old shell requires parity evidence and is outside this first delivery.
- Reuse the existing Slide layout and Table view controls. Document scoped appearance hooks and exercise one existing multi-column layout and one existing Table view. New layout algorithms, new Table views, arbitrary component pickers, catalog discovery from Logseq, and Typst styling changes are outside this delivery.

## Owning contexts and architecture

Authoring owns the optional native field and the Edit publication control. Publishing owns Plan output, typed inheritance, captured Theme resources and Reveal rendering. Distribution keeps local branding out of the public inventory. Use the implementation of `curate-builtin-template-catalog` and `migrate-local-template-designs` as prerequisites. Reconcile their requirement deltas before publishing the follow-up.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `authoring-ribbons` owns where the Title Slide style field appears and how it behaves as an editor control.
- `neutral-default-theme` owns effective style resolution, the shared frame, and target behavior.

## Decisions and risks

Use built-in style IDs with local Theme rendering. Edge decoration belongs to the selected Theme. Local assets need review before any change to public packaging. Narrow appearance hooks reduce Template duplication and preserve existing layout semantics. Real rendering must verify long titles, authored backgrounds, and hidden decoration.
