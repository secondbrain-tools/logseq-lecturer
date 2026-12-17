# Proposal: Always include the built-in catalog

## Why and outcome

A lecturer who lists a template folder in Settings loses the built-in catalog unless they also turn on "Include built-in catalog alongside custom directories". A folder with Themes only, which is the usual case, then supplies no Template. Every run fails, and the report says only "Lecturer hit an internal problem". After this change custom folders add to the built-in catalog. Leaving the built-in catalog out is a deliberate choice, which Settings offers only when the custom folders can replace it.

## Scope and acceptance

- The built-in catalog is searched together with every listed template folder.
- Settings replaces the box with "Use only custom directories". It is off by default and available only while the listed folders together contain a Template and a Theme.
- The earlier setting has no effect, because each saved settings file holds its default value and it therefore shows no choice.
- A missing artifact is reported by its type and ID, with the setting that can supply it.

## Owning contexts and architecture

Publishing owns the composition catalog, the settings file and the Settings dialog. No context boundary changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `suite-distribution` owns how built-in and custom catalogs are composed.
- `command-line-automation` names the setting in *Copy a bundled template from the command line*.

## Decisions and risks

The maintainer decided on 2026-12-15 that the built-in catalog is always included and that the box is inverted. A custom folder that repeats a built-in ID was valid on its own before and is now reported as a duplicate. The report names the ID and both remedies.
