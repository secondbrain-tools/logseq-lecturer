# Delta: authoring-ribbons

## MODIFIED Requirements

### Requirement: Show concise visibility choices without changing stored meaning

For applicable explicitly typed elements other than Publication, Authoring SHALL label the existing visibility choices Always, Presentation only, Document only and Hidden. It SHALL present the normal unset fallback using the Plan output rule in `suite-foundation` for a Title Slide and Always for other elements. It SHALL omit Inherit and distinguish an unset value from an explicitly stored choice through the existing local-value indication and accessible description. Selecting Always explicitly SHALL store the existing `show` value. Resetting a local value SHALL retain the existing missing-value representation. Help SHALL distinguish the local setting and fallback from actual export eligibility and SHALL NOT claim an effective-export preview.

#### Scenario: Use the normal fallback without authoring a value

- **WHEN** an author opens a Block with no local visibility in the normal default configuration and closes it unchanged
- **THEN** the selector reads Always without a local-value marker and no visibility field is written

#### Scenario: Explicitly select Always and reset it

- **WHEN** an author changes Hidden to Always and later resets the local field
- **THEN** the first save reads back `show` with a local marker and the reset removes the local field and marker while retaining the normal Always fallback

#### Scenario: Reset a Title Slide to the presentation fallback

- **WHEN** an author opens a Title Slide with unset Visibility, selects Always, and then resets Visibility
- **THEN** the selector initially displays Presentation only (default) without a local marker, shows Always with a local marker after the save, and returns to Presentation only (default) after reset with no stored Visibility value
