/**
 * Native text-choice registration.
 *
 * Logseq's closed-value validator REQUIRES created-from-property. insertBlock
 * creates a normal block; addPropertyValueChoices sets closed-value-property,
 * parent and page but does not add that required provenance field. Prepare it
 * through the host's ordinary property API before calling the choice API.
 * Never bypass validation, change a property datatype, or recreate existing IDs.
 */
import { attr, entityId, entityUuid, entityIdent, entityTitle, propertyType, propertyCardinality, referenceIds, UUID_RE, identity, KEY_PREFIX } from './model.js';
import { currentGraph, isGraph } from './graph-check.js';
import { contextualError } from './errors.js';

export const CHOICE_ORIGIN = 'logseq.property/created-from-property';
export const CHOICE_LINK = 'block/closed-value-property';
const summary = e => ({ uuid:entityUuid(e), id:entityId(e), ident:entityIdent(e), title:entityTitle(e),
  parent:referenceIds(attr(e,'block/parent')), page:referenceIds(attr(e,'block/page')),
  origin:referenceIds(attr(e,CHOICE_ORIGIN)), choiceProperties:referenceIds(attr(e,CHOICE_LINK)), order:attr(e,'block/order') });

/** Pure checks shared with the installer's read-only preflight and final audit. */
export function checkChoiceNode(node, property, expected, { requireOrigin = false, requireLink = false } = {}) {
  const id = entityId(property);
  if (!node || entityUuid(node) !== expected.uuid || !UUID_RE.test(expected.uuid) || !Number.isSafeInteger(entityId(node)) || entityId(node) <= 0) throw new Error(`Missing or unexpected choice identity: ${expected.label}.`);
  if (entityIdent(node) || attr(node,'block/name') != null || attr(node,'logseq.property/deleted-at') != null) throw new Error(`Choice is a schema/page/recycled entity, not an owned value block: ${expected.uuid}.`);
  const parent = referenceIds(attr(node,'block/parent')), page = referenceIds(attr(node,'block/page'));
  if (parent.length !== 1 || page.length !== 1 || parent[0] !== id || page[0] !== id) throw new Error(`Choice UUID belongs to another location: ${expected.label}. Parent and page must be the expected property.`);
  if (!String(entityTitle(node)).trim() || typeof attr(node,'block/order') !== 'string' || !attr(node,'block/order')) throw new Error(`Choice lacks the required title or outline order: ${expected.label}.`);
  const raw = attr(node,CHOICE_ORIGIN), origin = referenceIds(raw);
  if (raw != null && (origin.length !== 1 || origin[0] !== id)) throw new Error(`Conflicting choice provenance: ${expected.label}. Existing created-from-property is not overwritten.`);
  if (requireOrigin && (origin.length !== 1 || origin[0] !== id)) throw new Error(`Missing choice provenance: ${expected.label} / ${CHOICE_ORIGIN}.`);
  const links = referenceIds(attr(node,CHOICE_LINK));
  if (links.some(target => target !== id)) throw new Error(`Choice belongs to a different closed-value property: ${expected.label}.`);
  if (requireLink && !links.includes(id)) throw new Error(`Missing registered choice: ${expected.label}.`);
  return node;
}

export class ChoiceRegistration {
  constructor(gateway, sdk, diagnostic = () => {}) { Object.assign(this,{gateway,sdk,diagnostic}); }
  async sameGraph(token) {
    if (!await isGraph(this.gateway, token)) throw new Error('Graph changed during choice registration. No further writes were attempted.');
  }
  /** Stored blocks by UUID; a gateway without a batch read is asked per UUID. */
  async stored(uuids) {
    const rows = this.gateway.blocks ? await this.gateway.blocks(uuids) : await Promise.all(uuids.map(uuid => this.gateway.byUuid(uuid)));
    return new Map(rows.filter(Boolean).map(node => [entityUuid(node), node]));
  }
  async originDefinition() {
    const field = await this.gateway.property(CHOICE_ORIGIN);
    const cardinality = propertyCardinality(field);
    if (!field || entityIdent(field) !== CHOICE_ORIGIN || propertyType(field) !== 'entity' || (cardinality != null && cardinality !== 'one')) {
      throw new Error('The native Created from property field is unavailable or incompatible. No substitute property was created.');
    }
  }
  async register(expectedProperty, candidates, spec) {
    let detail = { property:summary(expectedProperty), choices:candidates.map(summary), stage:'Validate existing choice blocks' };
    try {
      if (!spec || !/^[a-z][a-z0-9_]*$/.test(spec.key) || spec.apiKey !== KEY_PREFIX + spec.key || expectedProperty.apiKey !== spec.apiKey || spec.type !== 'default' || !Array.isArray(spec.choices)) throw new Error('Choice registration requires the matching Lecturer text-property manifest.');
      const token = await currentGraph(this.gateway);
      // Reuse the independent native Property + plugin ownership validation.
      const property = await this.gateway.tagProperties.definition(expectedProperty,'property');
      if (propertyType(property) !== 'default' || propertyCardinality(property) !== spec.cardinality) throw new Error('Choice property schema changed; no metadata or choices were written.');
      const requested = new Set();
      const nodes = [];
      for (const candidate of candidates) {
        const uuid = entityUuid(candidate), expected = spec.choices.find(c => c.uuid === uuid);
        if (!expected || expected.uuid !== await identity(`choice:${spec.key}:${expected.key}`) || requested.has(uuid)) throw new Error('Choice identity is not a unique deterministic Lecturer manifest identity.');
        requested.add(uuid);
      }
      // One read per stage for all choices of the property, not one per choice.
      const read = async () => { const found = await this.stored([...requested]); return uuid => found.get(uuid) ?? null; };
      const validated = await read();
      for (const candidate of candidates) {
        const uuid = entityUuid(candidate), expected = spec.choices.find(c => c.uuid === uuid);
        const node = checkChoiceNode(validated(uuid),property,expected);
        if (entityId(node) !== entityId(candidate)) throw new Error('Choice graph-local identity changed; refresh the graph before retrying.');
        nodes.push({node,expected});
      }
      if (!nodes.length) return [];
      const before = await this.gateway.choices(property);
      for (const {node} of nodes) if (before.some(other => entityUuid(other) !== entityUuid(node) && entityTitle(other).toLowerCase() === entityTitle(node).toLowerCase())) throw new Error(`Another choice already uses this label in ${spec.label}; no automatic adoption or replacement.`);
      const needsOrigin = nodes.filter(({node}) => attr(node,CHOICE_ORIGIN) == null);
      if (needsOrigin.length) await this.originDefinition();
      await this.sameGraph(token);
      // The complete set was validated before the first write; prepare missing
      // provenance on the same nodes left by a previous interrupted install.
      for (const item of needsOrigin) {
        detail = { ...detail, stage:'Prepare required choice provenance', choice:summary(item.node), method:'Editor.upsertBlockProperty', args:[item.expected.uuid,CHOICE_ORIGIN,entityId(property),{reset:false,entityId:true}] };
        await this.sameGraph(token);
        this.diagnostic(`Prepare choice provenance: ${spec.label} / ${entityTitle(item.node)}.`);
        await this.sdk.Editor.upsertBlockProperty(...detail.args);
        await this.sameGraph(token);
      }
      // Reread all inputs so registration cannot proceed after a silent no-op.
      const prepared = await read();
      for (const item of nodes) item.node = checkChoiceNode(prepared(item.expected.uuid),property,item.expected,{requireOrigin:true});
      const pending = nodes.filter(({node}) => !referenceIds(attr(node,CHOICE_LINK)).includes(entityId(property)));
      if (pending.length) {
        detail = { ...detail, stage:'Register prepared native choices', method:'Editor.addPropertyValueChoices', args:[entityUuid(property),pending.map(({expected})=>expected.uuid)], choices:nodes.map(({node})=>summary(node)) };
        await this.sameGraph(token);
        await this.sdk.Editor.addPropertyValueChoices(...detail.args);
        await this.sameGraph(token);
      }
      const verified = [], registered = await read();
      for (const item of nodes) verified.push(checkChoiceNode(registered(item.expected.uuid),property,item.expected,{requireOrigin:true,requireLink:true}));
      const after = await this.gateway.choices(property), remaining = new Set(after.map(entityUuid));
      if (before.some(node => !remaining.has(entityUuid(node)))) throw new Error('Unrelated existing choices disappeared during registration. Stop and inspect the graph; no automatic rollback was attempted.');
      await this.sameGraph(token);
      this.diagnostic(`Stored choices verified: ${spec.label}: ${verified.length}/${nodes.length} (origin + choice links).`);
      return verified;
    } catch (error) {
      // A generic invalid-data error is not converted to a fallback transaction.
      throw contextualError(`Native choice registration failed.\nResolved metadata and API arguments: ${JSON.stringify(detail)}`,error);
    }
  }
}
