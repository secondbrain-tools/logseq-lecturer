# Domain model and language changes: Simplify Views and expand Tones

## Assessment

**Change required in Authoring.** The current design-schema.js carries retired View and Tone values and tags. The proposed vocabulary below clarifies the two independently authored dimensions in the suite-foundation model.

**Reuse existing in Publishing.** Plan output continues resolving appearance.view and appearance.tone independently. Install schema, Edit publication and both publication processes retain their triggers and completion conditions.

## Changed meaning and terminology

### View

A View is the presentation form selected for content. A Card frames content. A Callout emphasises it with a side marker. A Table has its own set of Views.

### Tone

A Tone expresses the author's communicative intent for content. Neutral leaves intent unmarked. Info provides context, Success confirms a positive result, Warning signals caution, Danger signals a serious hazard, Important stresses a point and Tip offers practical advice.

Question invites a response. Exercise asks the audience to perform a task. Solution presents an answer or worked resolution. Definition establishes a meaning. Example illustrates a concept. Summary collects the main points. These are independent choices. Solution implies no automatic pairing, grading or reveal.

## Consequences and open questions

The two rows organise one choice. Question as a retired View does not supply a Tone. Question and Tip as stored Tones regain meaning. Exercise has no implied new Block type. Layout and Quote attribution remain independent.

## Publication mapping

Prepare the two Authoring entries for openspec/specs/suite-foundation/domain-model.md and corresponding alphabetical links in openspec/system-architecture/glossary.md. Check the domain-model.md book include and consumer translations in the owned implementation map. Publish only during authorised integration.
