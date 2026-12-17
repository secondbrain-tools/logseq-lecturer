# Impact: modularize-presentation-appearance

## Reviewed baseline

Suite Default and the local Standard Vscode HTML both wrap a Title Slide in `.title-banner`. The local shell additionally owns the decorative rails, local title photo, footer placement and slide-number styling. Its layout script hides rails on title and hidden-decoration slides. Suite Default has an existing footer and page-number update path. The current Theme materializer already captures declared presentation CSS, logo and cover resources. The Authoring extension already edits Slide type, Hide decoration, Bare slide, Slide layout, Table view, and Design profile defaults.

## Owners and consumers

| Exact capability path | Relationship | Disposition | Reason |
| --- | --- | --- | --- |
| `authoring-ribbons` | Authoring Edit publication | Requirement delta | Add one scoped Title Slide style editor within the existing ribbon. |
| `neutral-default-theme` | Publishing Plan output and Publish generation | Requirement delta | Add resolution and Theme-owned Reveal edge decoration. |
| `suite-foundation` | Captured generation, planning and commits | Reuse | Existing immutable resources, output boundaries and diagnostics apply. Update the concrete binding map at integration. |
| `suite-distribution` | Public catalog | Reuse | Qualify changed public shell bytes and prove local branded bytes are excluded. |

## Boundary assessment

Authoring reuses the native schema, guarded ribbon saves and generated contract projection. The additive `title_slide_style` field is a presentation value on Slide and Design profile. Publishing decodes it through the paired projection, resolves it in the existing settings boundary, and passes an effective style to the presentation adapter. The catalog provides declared Theme resources through existing capture. The renderer and shared Reveal frame bind the resolved data and own runtime visibility. No new cross-context catalog query or JavaScript Theme extension is needed.

## Model, architecture, and documentation effects

The Title Slide remains the existing Slide type. A Title Slide style is a visual variant of that type. Inspect the existing properties and authoring defaults for scope, unset state and editor placement. Prepare additive producer and Publisher projection revisions without replacing the frozen contract. Update the owned implementation map and the Theme manifest reference. User-facing pages need the authoring selection procedure and a maintainer example.

## arc42 impact

The runtime view can refer to the owned composition binding. Current deployment and system context views already explain the package and local catalog separation.

## User documentation impact

The current Theme guide covers Theme selection, inherited values and a local document example. Add task-focused sections for changing a Title Slide style with an existing Theme and for defining local edge decoration. Keep the existing layout and Table explanations as the option owners and link from the Theme guide. Extend the manifest reference with the single CSS resource role.
