# Domain model and language changes: modularize-presentation-appearance

## Assessment

Reuse Template, Theme, Base theme, Design profile, Edit publication, Plan output and Publish generation. Existing Slide type, Table view and layout meanings stay authoritative. Document the distinction between their existing meanings and an authored Title Slide style.

## Changed meaning and terminology

A Title Slide style selects a presentation appearance for an existing Title Slide. It adds an appearance value to the existing Slide and Design profile contracts. The default Theme provides the plain style. Edge decoration describes Theme-owned visuals outside the scaled slide canvas, such as the right and bottom rails. It has no graph identity or independent selection. Theme-defined defaults and local choices use existing inheritance concepts. The two requirement deltas own behavior.

## Consequences and open questions

Existing graphs without a style value remain valid. A legacy template can retain its own appearance when no style is authored. Theme-only decoration resources are part of the captured presentation. Neither concept requires a new glossary entry or a separate model artifact.

## Publication mapping

Reconcile the additive field definition in the owned Authoring contract and its packaged consumer projection. Use the existing Theme and Slide definitions. The feature requirements own the new style choice and decoration behavior.
