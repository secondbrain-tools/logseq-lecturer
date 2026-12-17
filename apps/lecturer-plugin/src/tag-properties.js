/**
 * Compatibility boundary for native Tag Properties membership.
 *
 * Some desktop builds reject addTagProperty's case-page result as "Not a valid
 * tag", although getTag and database membership both recognize the same UUID.
 * Prefer the dedicated API for a single change; only that precise validation failure
 * permits the public upsertBlockProperty fallback. The installer links the fields of a
 * tag with `attach`, one checked write of the relation. No raw transaction or title
 * lookup is used.
 */
import { attr, assertOwned, entityId, entityUuid, entityIdent, entityTitle, propertyType, propertyCardinality, referenceIds, UUID_RE } from './model.js';
import { currentGraph, isGraph } from './graph-check.js';
import { contextualError, errorText } from './errors.js';

export const TAG_PROPERTIES = 'logseq.property.class/properties';
const classTypes = { class:'Tag', property:'Property' };
const validationFailure = error => /^Not a valid (tag|property)[.!]?$/.test(errorText(error).trim());
const describe = e => ({ uuid:entityUuid(e), id:entityId(e), ident:entityIdent(e), title:entityTitle(e) });

export class TagPropertyCompatibility {
  constructor(gateway, sdk, diagnostic = () => {}) {
    Object.assign(this, { gateway, sdk, diagnostic });
  }
  async definition(expected, kind) {
    const uuid = entityUuid(expected), nativeType = classTypes[kind];
    if (!nativeType || !UUID_RE.test(uuid)) throw new Error(`Invalid ${kind} UUID in tag-property operation.`);
    // Join the built-in type in the database, not a shallow SDK tag-page shape.
    const rows = await this.gateway.rows(`[:find (pull ?e [*]) :in $ :where [?e :block/uuid #uuid "${uuid}"] [?e :block/tags ?type] [?type :db/ident :logseq.class/${nativeType}]]`);
    const actual = rows[0]?.[0];
    if (rows.length !== 1 || !actual || entityUuid(actual) !== uuid) throw new Error(`Expected a stored native ${nativeType} at UUID ${uuid}; refusing schema changes.`);
    assertOwned(actual, kind);
    if (!Number.isSafeInteger(entityId(actual)) || entityId(actual) <= 0 || entityId(actual) !== entityId(expected) || entityIdent(actual) !== entityIdent(expected)) {
      throw new Error(`Schema identity changed for ${uuid}; refresh the current graph before retrying.`);
    }
    if (attr(actual, 'logseq.property/deleted-at') != null) throw new Error(`Schema definition is recycled: ${uuid}. No automatic restore or replacement was attempted.`);
    return actual;
  }
  async sameGraph(token) {
    if (!await isGraph(this.gateway, token)) throw new Error('Graph changed during tag-property attachment. No further writes were attempted.');
  }
  async builtInRelation() {
    const relation = await this.gateway.property(TAG_PROPERTIES);
    if (!relation || entityIdent(relation) !== TAG_PROPERTIES || propertyType(relation) !== 'property' || propertyCardinality(relation) !== 'many') {
      throw new Error('Native Tag Properties relation is missing or has an unsupported schema. No replacement definition was created.');
    }
  }
  async verify(tag, property, before, present) {
    const after = await this.definition(tag, 'class');
    const fieldId = entityId(property), ids = referenceIds(attr(after, TAG_PROPERTIES));
    if (ids.includes(fieldId) !== present) {
      throw new Error(`${present ? 'Missing' : 'Remaining'} tag-property assignment: ${entityTitle(after)} -> ${entityTitle(property)}. The host did not persist the requested relationship.`);
    }
    const unrelated = before.filter(id => id !== fieldId);
    if (unrelated.some(id => !ids.includes(id))) throw new Error('Unrelated tag-property assignments changed during the operation. Stop and inspect the graph; automatic rollback was not attempted.');
    this.diagnostic(`Stored field ${present ? 'link' : 'removal'} verified: #${entityTitle(after)} -> ${entityTitle(property)}.`);
    return after;
  }
  /**
   * Link several fields to one tag with one write of the whole Tag Properties relation
   * (todo.md P1). Logseq 2.0.2 rejects Editor.addTagProperty for a tag made by createTag,
   * so a link per field costs one compatibility write each; the relation is a plain
   * many-reference property, which upsertBlockProperty sets as a whole. The fields read
   * before stay, and every requested field must be stored afterwards.
   */
  async attach(tag, properties, { current = null } = {}) {
    const token = await currentGraph(this.gateway);
    let detail = { tag:describe(tag), properties:properties.map(describe) };
    try {
      const actualTag = current && entityUuid(current) === entityUuid(tag) && entityId(current) === entityId(tag) ? current : await this.definition(tag, 'class');
      const actual = [];
      for (const property of properties) actual.push(await this.definition(property, 'property'));
      const before = referenceIds(attr(actualTag, TAG_PROPERTIES));
      const missing = actual.filter(property => !before.includes(entityId(property)));
      await this.sameGraph(token);
      if (!missing.length) return actualTag;
      await this.builtInRelation();
      await this.sameGraph(token);
      detail = { ...detail, method:'Editor.upsertBlockProperty', args:[entityUuid(actualTag), TAG_PROPERTIES, [...before, ...missing.map(entityId)], { reset:true, entityId:true }] };
      await this.sdk.Editor.upsertBlockProperty(...detail.args);
      await this.sameGraph(token);
      const after = await this.definition(actualTag, 'class');
      const ids = referenceIds(attr(after, TAG_PROPERTIES));
      const lost = missing.find(property => !ids.includes(entityId(property)));
      if (lost) throw new Error(`Missing tag-property assignment: ${entityTitle(after)} -> ${entityTitle(lost)}. The host did not persist the requested relationship.`);
      if (before.some(id => !ids.includes(id))) throw new Error('Unrelated tag-property assignments changed during the operation. Stop and inspect the graph; automatic rollback was not attempted.');
      this.diagnostic(`Stored ${missing.length} field link${missing.length === 1 ? '' : 's'} verified: #${entityTitle(after)}.`);
      await this.sameGraph(token);
      return after;
    } catch (error) {
      throw contextualError(`Tag-property attachment failed.\nResolved identities and API arguments: ${JSON.stringify(detail)}`, error);
    }
  }
  /** `current` may be the tag definition that the previous change of the same tag returned and verified. */
  async change(tag, property, present, { current = null } = {}) {
    const token = await currentGraph(this.gateway);
    let detail = { tag:describe(tag), property:describe(property) };
    try {
      let actualTag = current && entityUuid(current) === entityUuid(tag) && entityId(current) === entityId(tag) ? current : await this.definition(tag, 'class');
      let actualProperty = await this.definition(property, 'property');
      let before = referenceIds(attr(actualTag, TAG_PROPERTIES));
      await this.sameGraph(token);
      if (before.includes(entityId(actualProperty)) === present) return actualTag;
      const method = present ? 'addTagProperty' : 'removeTagProperty';
      const args = [entityUuid(actualTag), entityUuid(actualProperty)];
      detail = { ...detail, method:`Editor.${method}`, args };
      try {
        await this.sdk.Editor[method](...args);
      } catch (error) {
        // Permission errors, timeouts, transport errors and unknown failures are
        // never converted into retries of a possibly already-applied mutation.
        if (!validationFailure(error)) throw error;
        this.diagnostic(`Compatibility: Editor.${method} rejected a database-verified definition (${errorText(error)}). Using the checked native Tag Properties relation.`);
        await this.sameGraph(token);
        actualTag = await this.definition(tag, 'class');
        actualProperty = await this.definition(property, 'property');
        before = referenceIds(attr(actualTag, TAG_PROPERTIES));
        await this.builtInRelation();
        await this.sameGraph(token);
        const fieldId = entityId(actualProperty);
        if (before.includes(fieldId) !== present) {
          if (present) {
            // A scalar reference, not an array, is appended without replacing
            // existing fields. Never turn it into a literal numeric property.
            detail = { ...detail, fallback:'Editor.upsertBlockProperty', fallbackArgs:[entityUuid(actualTag), TAG_PROPERTIES, fieldId, { reset:false, entityId:true }] };
            await this.sdk.Editor.upsertBlockProperty(...detail.fallbackArgs);
          } else {
            // Removal is only invoked after the installer's unused-schema check.
            // Keep every other current assignment; don't delete user field data.
            const keep = before.filter(id => id !== fieldId);
            detail = { ...detail, fallback:keep.length ? 'Editor.upsertBlockProperty' : 'Editor.removeBlockProperty' };
            if (keep.length) {
              detail.fallbackArgs = [entityUuid(actualTag), TAG_PROPERTIES, keep, { reset:true, entityId:true }];
              await this.sdk.Editor.upsertBlockProperty(...detail.fallbackArgs);
            } else {
              detail.fallbackArgs = [entityUuid(actualTag), TAG_PROPERTIES];
              await this.sdk.Editor.removeBlockProperty(...detail.fallbackArgs);
            }
          }
        }
      }
      await this.sameGraph(token);
      const after = await this.verify(actualTag, actualProperty, before, present);
      await this.sameGraph(token);
      return after;
    } catch (error) {
      throw contextualError(`Tag-property ${present ? 'attachment' : 'removal'} failed.\nResolved identities and API arguments: ${JSON.stringify(detail)}`, error);
    }
  }
}
