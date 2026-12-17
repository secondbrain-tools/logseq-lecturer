# Domain model and language changes: resolve-main-window-critique

## Assessment

Not affected.

- **Interface labels for existing statuses.** The change displays states that the baseline already defines: the target status of a committed generation (`fresh`, `stale`, `not-generated`, `disabled`), as `ArtifactEntry.target_states` exposes it. The interface words "up to date", "out of date" and "not generated" are labels of these statuses, already used by the Artifacts tab (`app/artifacts/ui.py`, `FRESHNESS`). They are not new concepts.
- **Generate and Present.** "Generate and Present" is a desktop action that runs the existing Publish generation for one Presentation and then the existing Present. It is not a new process of the Publishing context: it adds no state, event or invariant, and each part keeps its owner and completion rule.

## Language

- **No glossary entry is added or changed.** "Theme", "App preset", "Presentation", "Publication" and "Output folder" are used with their baseline meaning.
- **Header items.** Renaming the header items to "Preview server" and "Presenting" removes the use of "Presentation" for a server state. This restores the glossary meaning of "Presentation" (a Publication type) in the interface; the glossary is unchanged.

## Model publication

None.
