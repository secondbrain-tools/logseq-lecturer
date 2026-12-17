# Delta for authoring-ribbons

## MODIFIED Requirements

### Requirement: Preserve guarded editing and accessible feedback

During Edit publication, Authoring SHALL request a save when an author moves focus away from a changed ribbon text input, URL input or textarea in the outline editor or inspector. This applies to user-edited values and retains existing typed validation and missing-value semantics. Untouched fields, edits reverted to their starting value, preset previews, programmatic focus loss due to rerender or teardown, and window deactivation SHALL cause no automatic write. Structured list editors, numeric and date inputs, and choices SHALL retain their existing commit triggers. Explicit Save, Save changes and applicable keyboard shortcuts SHALL remain available. A focus departure accompanying an explicit commit of the same draft revision SHALL result in at most one write.

Authoring SHALL order ribbon mutations without blocking continued editing. Each accepted save request SHALL retain the graph, node, property and draft revision that the author submitted. Verified completion SHALL acknowledge only the submitted revision and preserve focus and later edits. A later commit in the same local draft sequence SHALL compare against the verified value from the preceding local commit. Other field baselines SHALL retain their own edit-start values. Authoring SHALL preserve the existing concurrent-value, graph, schema and applicability checks. An earlier local failure SHALL leave a newer same-field draft available for review without automatically submitting it against uncertain state.

Authoring SHALL show accessible pending, failure and verified outcomes. Failed, rejected and unverified saves SHALL preserve the relevant draft for review and provide a route to inspect current stored data before explicitly retrying or discarding. Batch commits SHALL retain partial-failure reporting. Discard SHALL abandon unsent drafts and SHALL NOT represent an in-flight or verified write as undone. Ambiguous writes SHALL receive no automatic retry.

Tab, header and detail controls SHALL retain keyboard operation, accessible names, visible focus, value/draft/error feedback and existing field-help access. Tab or detail navigation itself SHALL perform no additional graph queries or mutations. A concurrent user focus departure from an eligible edited field follows the commit rule above. Header and detail fields SHALL remain in field-search focus routing and local-value accounting where permitted.

#### Scenario: Tab through two text edits while the first save is pending
- **WHEN** an author edits Reference label and then tabs to Reference text on a figure with a stored caption, edits Reference text and tabs away before the first read-back returns
- **THEN** both fields are persisted in order, focus stays where the author moved it, and the first completion leaves the second edit visible until its own verification.

#### Scenario: Save and leave the same field
- **WHEN** an author clicks Save while a changed text input has focus
- **THEN** the focus departure and Save action produce one native write for that revision and one verified outcome.

#### Scenario: Edit a field again before its first save completes
- **WHEN** an author leaves a caption edited to First, returns and changes it to Second while First is pending, and then leaves again
- **THEN** the editor retains Second while First is verified and stores Second next unless a genuine concurrent change or another guard rejects it.

#### Scenario: Fail a save after another edit
- **WHEN** a native edit changes a reference label from Original to External before the ribbon checks its pending draft Local
- **THEN** the save reports a conflict, the graph still contains External, and Local remains available for review.

#### Scenario: Report an uncertain write
- **WHEN** a caption write returns an ambiguous transport error and the author has entered newer text in that field
- **THEN** the editor reports uncertain persistence, retains the newer text and offers a current-value review without automatically issuing another caption write.

#### Scenario: Change graphs with work queued
- **WHEN** a reference-label save is waiting behind a caption save and Logseq switches graphs before the reference-label save starts
- **THEN** the queued save reports the target change, leaves the replacement graph untouched and does not silently discard the reference-label draft.

#### Scenario: Switch tabs with an unsaved caption
- **WHEN** an author leaves an edited caption and its save reports a conflict, then switches to Design and returns to Figures
- **THEN** the caption draft and error indication remain present and switching tabs issues no additional save.

#### Scenario: Navigate by keyboard without extra host work
- **WHEN** an author uses arrow keys or Home/End for tabs, opens and closes a detail on an already loaded model, or leaves a text field after reverting it to its original input
- **THEN** selection and focus follow visible controls, help remains accessible, and there are no additional graph queries or mutations from those actions.

#### Scenario: Preview a preset
- **WHEN** an author previews a preset and tabs through one of the staged text values without editing it
- **THEN** its draft remains staged and the stored field changes only when the author explicitly applies the preview or saves the draft.
