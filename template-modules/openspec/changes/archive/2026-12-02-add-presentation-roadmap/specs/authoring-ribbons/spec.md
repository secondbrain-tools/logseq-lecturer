# Delta for authoring-ribbons

## MODIFIED Requirements

### Requirement: Organize dense tasks with discoverable details
Authoring SHALL distinguish table structure/dimensions/images, outer/inner spacing, media size/appearance/playback, diagram layers/viewport, automatic/explicit contents, composition families, theme families and bibliographic identification tasks. Less common related values MAY use explicit detail editing, but locally stored values, pending edits and validation errors in collapsed details SHALL remain discoverable at their entry. Collapsing, opening or navigating details SHALL NOT initialize, delete or silently save values.

In the shared Contents tab, Authoring SHALL distinguish the automatic Chapter-start slide controls from the independently configured document contents, chapter heading controls, and explicitly placed Contents block controls. It SHALL expose Off, Presentation roadmap, Chapter contents and Both on applicable automatic settings and on placed Contents, with an unset state that explains the existing default or scope behavior. Side by side and Stacked SHALL appear as layout choices for Both. Highlight current chapter SHALL be applicable to the roadmap component in the new modes, with the existing legacy controls reachable where their compatibility behavior applies. Image and image-position controls for placed Contents blocks SHALL remain discoverable. The existing Slide Include in contents control SHALL explain that it changes list inclusion while preserving Slide visibility and its Chapter's roadmap membership. Hidden inapplicable overrides SHALL be preserved when switching modes. Selecting or resetting a presentation control SHALL preserve existing document settings.

For each list included by the applicable presentation mode, Authoring SHALL expose an optional single-line heading field beside the other automatic or placed Contents settings in the existing outline and inspector. Both SHALL expose both fields. Off SHALL make both inapplicable. When the Chapter mode is unset, the automatic headings SHALL remain discoverable for authors who want to override a heading while inheriting the mode. Authoring SHALL use the normal text draft, save and reset behavior. Temporarily hiding an inapplicable field SHALL preserve its stored value. Empty or whitespace-only input SHALL clear the local override.

Authoring SHALL show the existing chapter overview enablement, output, depth and highlight controls under Additional settings. The automatic Overview image and Position fields SHALL be available through native graph properties only. Authoring SHALL preserve their stored values and omit the fields from the Outline and Inspector ribbons, search and compact summaries.

#### Scenario: Preserve a side override
- **WHEN** a Block has a margin shorthand and an explicit left-side override and the author opens Spacing
- **THEN** Outer spacing exposes its shorthand and indicates the existing side detail; opening and closing that detail preserves both values and their existing precedence.

#### Scenario: Edit an artifact list
- **WHEN** an author edits Plugins in Composition and enters an invalid artifact list
- **THEN** explicit save reports validation failure, keeps the draft available and preserves the previous stored list, including the distinction between an explicit empty list and no local override.

#### Scenario: Configure a chapter overview
- **WHEN** an author opens the Contents ribbon on a Chapter with a stored overview image and opens field search
- **THEN** the automatic Overview image and Position fields are absent from both surfaces, the stored native values remain available, and the chapter overview output controls are reachable in Additional settings.

#### Scenario: Set both lists without changing document contents
- **WHEN** a Publication already has document contents enabled and the author selects Both and Stacked under Chapter-start slide
- **THEN** the two selections are available on reopening in the outline and inspector, Highlight current chapter applies to the roadmap, and the stored document contents option is preserved.

#### Scenario: Turn off an inherited chapter-start slide and reset it
- **WHEN** an author selects Off on a Chapter that inherits Presentation roadmap, then clears the local selection
- **THEN** Off is first shown as a local override and reset removes only the local mode so the Chapter follows Publication defaults again.

#### Scenario: Apply a layout and switch away from it
- **WHEN** an author sets Stacked under Both on a Contents block, switches to Presentation roadmap, and later returns to Both
- **THEN** the layout control becomes inapplicable in the single-list mode and Stacked is available again without authoring a second layout choice.

#### Scenario: Edit and reset list headings from the existing Contents group
- **WHEN** an author chooses Both, saves custom headings in the outline, switches to Presentation roadmap, then returns to Both in the inspector and clears the Chapter contents heading
- **THEN** the Chapter contents heading returns with its saved text after the mode switch, clearing it removes only that local override, and the saved Presentation roadmap heading stays available in both editors.
