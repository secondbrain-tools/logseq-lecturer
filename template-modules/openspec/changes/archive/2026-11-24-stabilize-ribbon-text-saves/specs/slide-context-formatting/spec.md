# Delta for slide-context-formatting

## MODIFIED Requirements

### Requirement: Save contextual properties against current host state

A contextual Edit publication operation SHALL begin on an explicit save or a focus departure eligible under the [guarded ribbon editing requirement](../authoring-ribbons/spec.md#requirement-preserve-guarded-editing-and-accessible-feedback). It SHALL complete only after the requested native typed field is read back from the same graph/node. It SHALL revalidate current containment, detected content, the permitted contextual field set, existing activation conditions, schema identity and concurrent values before writing. Excluded or stale fields SHALL be rejected even if requested through an old control or direct application call. Successful saves SHALL preserve tags, content, unrelated values and other plugins' data. Ambiguous failures SHALL NOT cause automatic retry; failed read-back SHALL report unverified persistence without speculative rollback.

#### Scenario: Save a supported override
- **WHEN** an author explicitly enables line numbers on eligible untagged code
- **THEN** the checkbox reads back on the same node, the node gains no Publisher tag, and its content summary offers editing when activated.

#### Scenario: A stale broad menu requests a generic field
- **WHEN** an old contextual control requests a margin, visibility or whole-block reveal-index write on an untagged code node
- **THEN** the application rejects it without writing, even though that native property still exists.

#### Scenario: Move out of the Slide before saving
- **WHEN** a block is moved outside its Slide after content options open
- **THEN** the stale editor is removed or its save is rejected with refresh guidance, and its draft is not written.

#### Scenario: Content changes before save
- **WHEN** code is replaced by ordinary text while its code editor remains open
- **THEN** the old code-field save is rejected and previously stored values are preserved.

#### Scenario: Another editor changes a native value node
- **WHEN** another editor changes highlighted lines from 2 to 3, including by changing the content behind an unchanged value-node ID, before a pending save of 4
- **THEN** the save reports a concurrent change and preserves 3.

#### Scenario: Graph or schema changes
- **WHEN** the graph switches or a required property/Slide definition is replaced before save
- **THEN** the stale operation is rejected without writing into the replacement context.

#### Scenario: A host write times out
- **WHEN** a native write returns an ambiguous transport failure
- **THEN** the extension reports uncertainty and offers a fresh read/reopen path without automatically repeating the mutation.

#### Scenario: Leave an edited contextual text field
- **WHEN** an author enters 1,3-5 in Highlighted lines on eligible untagged code and tabs to another control
- **THEN** the native field on that code block reads back as 1,3-5, the block gains no tag and the destination control keeps focus.
