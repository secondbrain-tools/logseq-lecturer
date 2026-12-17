# Proposal: Simplify Views and expand Tones

## Why and outcome

An author can ask “Would you change your bet?” in the existing Card without labelling it Information. Readers recognise the question by the same symbol the author selected. The five content Views stay independent of the thirteen Tones.

## Scope and acceptance

Choose Question in the second row, keep Card, then switch to Hero. The question mark survives the switch and appears beside the text in Suite Default Slides and Documents. Exercise and Solution distinguish a task from its answer. Neutral adds no output decoration. Danger uses an octagon.

Remove obsolete choices and specialised tags from the new schema. Leave existing graphs untouched. Exclude automatic migration, Table redesign, changes to authored headings and forced restyling of custom Templates.

## Owning contexts and architecture

Authoring owns Install schema and Edit publication. Publishing consumes the versioned projection during Plan output and renders both targets using packaged assets.

## Capabilities

### New Capabilities

- `block-tones` defines the vocabulary, schema transition and shared symbols.

### Modified Capabilities

- `authoring-ribbons` replaces colour dots with two rows of named controls.
- `neutral-default-theme` replaces visible Tone names with accessible icons in Suite Default.

## Decisions and risks

This is a breaking schema revision. Existing Question and Tip Tone values can acquire visible meaning. Review stored choices before upgrade. Validate narrow editors and actual compiled PDFs because extra icons can crowd controls or move content.
