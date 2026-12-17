# Domain model and language changes: migrate-local-template-designs

## Assessment

Reuse Template, Theme, Base theme, Preset and Plan output. Existing exact IDs still identify catalog artifacts. Retired Template IDs describe historical selections and remain ordinary stored values until their authors change them.

## Changed meaning and terminology

An **App Preset** is a Preset limited to choosing apps and adding or removing plugins and runtimes. It has no fields that select a Template, change asset mode, or supply authoring defaults. A Theme describes appearance compatible with a Template. Both are inputs to the existing Plan output process.

App Presets use the existing Preset artifact type and identity. The native preset field, CLI and configuration continue to resolve stored Preset IDs. The four local presets retain their IDs when narrowed to App Presets.

## Publication mapping

Keep the Template and Theme definitions with the prerequisite. During integration, publish the App Preset restriction with the owning Publishing composition requirements and link it from the glossary. Keep the existing Preset references as the entry point for the stored representation.
