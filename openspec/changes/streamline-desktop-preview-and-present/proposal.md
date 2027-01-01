# Streamline desktop Preview and Present

## Why and outcome

An author editing in Logseq wants to keep one live Preview beside the editor. Today Preview delegates each opening to the default browser. A presenter also has to choose between two adjacent buttons called Present and Generate and Present before class.

Give Publish three actions. Preview remembers where to open, Present checks for edits before showing slides, and Generate stays the primary file export. Keep the last successful slides within reach even if the latest edit cannot be published.

## Scope and acceptance

- Place the Preview window beside Logseq, advance to slide 7 and press Ctrl+P again. The same window returns at slide 7. A successful automatic update keeps its position under the existing Follow preview rules.
- Select a second Lecture and explicitly request Preview. Reuse the window. Choosing Browser instead affects the next opening and survives restart.
- Press Ctrl+Shift+P on a new Presentation. It opens after a successful slides-only export. Ctrl+Shift+Enter retains the same workflow. If a later run fails, the user can deliberately open the previous slides from Present's menu.
- Keep the detached presentation independent of Preview. Preserve the existing Artifacts workflow, server controls, configured presentation frontend, CLI, export formats and Logseq schema. This change does not add a frozen audience view or control ordinary browser tabs.

## Owning contexts and architecture

Publishing owns the desktop commands and [Follow preview](../../specs/suite-foundation/domain-model.md#follow-preview). Extend the [Preview delivery bindings](../../specs/suite-foundation/architecture/implementation-map.md#preview-delivery) under the [architecture policy](../../schemas/ddd+arc42+user-doc/templates/architecture-policy.md). The [design](design.md) maps the runtime view, user procedures and checks.

## Capabilities

### Modified Capabilities

- [suite-distribution/spec.md](specs/suite-distribution/spec.md) changes the desktop launch choices, readiness, help, shortcuts and window lifecycle. The underlying publication and Preview delivery contracts remain in suite foundation.

## Decisions and risks

Chromium app mode currently starts a detached process. Reusing an exact window, raising it and detecting its closure require a verified control channel. The [design](design.md#delivery-slices-and-risks) makes this the first feasibility check and specifies recovery when Chromium is unavailable. The change proposes desktop behavior only. The [verification record](verification.md) reports implementation and platform evidence.
