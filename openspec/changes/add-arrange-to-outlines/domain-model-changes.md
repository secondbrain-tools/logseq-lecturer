# Domain model and language changes for Arrange

## Assessment

Authoring and Publishing both require additions to the [suite model](../../specs/suite-foundation/domain-model.md). Edit lecture already includes explicit structure changes. Plan output already owns target visibility and layout. Neither defines the depth at which an outline becomes cell content. The following entries are proposed additions. View and Tone retain the meanings proposed in [simplify-views-and-expand-tones](../simplify-views-and-expand-tones/domain-model-changes.md).

## Changed meaning and terminology

### Authoring

#### Arrange

An operation within Edit lecture. Its [feature contract](specs/arrange-outline/spec.md#requirement-arrange-an-existing-owner-or-a-selection) owns its trigger, scope, cancellation and completion. The visible action is **Arrange**.

#### Arrangement

An author's choice of how to interpret and present an outline owner's children for an output. The owner is a Slide, a Group or a content Block that supports child layouts. Its native identity survives a change of arrangement. The choice carries no independent block identity. Layout is the existing direct-child option. Tree, Table and Swimlanes add interpretations that can inspect deeper branches. A Table arrangement and the existing tagged Table can look alike while having different sources.

#### Editor-only name

An optional Group identifier for the reader of the outline. Its value is separate from the Group's published text and its native identity. A generated hint is transient, such as a column heading shown beside an untitled cell. An absent name leaves the hint available.

### Publishing

#### Interpretation

The assignment of roles to eligible source occurrences for one owner and output. A collection has ordered items. A hierarchy has parent-child edges. A matrix has two ordered axes with a cell at each intersection. A block's text can supply a label in one interpretation and ordinary content in another. These roles have no independent native identity.

#### Structural depth

The number of descendant levels interpreted from an owner at level zero. A node at the limit can still have a body and descendants. Unbounded depth ends at the leaves or an arrangement boundary. An unknown stored value is distinct from an absent limit.

#### Arrangement boundary

The root of an independently arranged subtree as seen by an enclosing interpretation in the same output. It occupies one item or content position. Its own arrangement controls its interior. Another output can have a different boundary at the same occurrence.

#### Matrix cell

The content associated with one pair of axis entries. It can contain an entire outline. A missing intersection is distinct from a present cell without own text. In a positional matrix, source positions establish correspondence. In a named matrix, category titles establish correspondence. Equal numbers of children alone imply no semantic correspondence.

## Consequences and open questions

The proposed terms add no new native tags or classification fields on descendants. The [design](design.md#native-contract-and-compatibility) maps them to proposed fields and existing layout aliases. The enclosing process is [Edit lecture](../../specs/suite-foundation/domain-model.md#edit-lecture). No new user translation catalogue is proposed.

## Publication mapping

| Basis | Change-local material | Protected destination |
| --- | --- | --- |
| Suite model, Authoring | The three Authoring entries above, with the Arrange behavior reference retargeted to the integrated requirement | `openspec/specs/suite-foundation/domain-model.md` under Authoring |
| Suite model, Publishing | The four Publishing entries above | `openspec/specs/suite-foundation/domain-model.md` under Publishing |
| Existing handbook model include and glossary | Add alphabetical links under each owning context for the seven headings. Use Operation for Arrange and the relevant value or relationship kind for the others. | `openspec/system-architecture/glossary.md` linking to the included headings in `domain-model.md`. Check the rendered anchors and the process reference. |
