import {nativeDefaultOverride,setExplicitNativeDefault} from './default-settings.js';
import { configureNativeDefault, DEFAULT_CHOICE } from './authoring-defaults.js';
import { labelDecision, emptyVisibilityDecision, HIDE_EMPTY } from './property-display.js';
import { checkChoiceNode, CHOICE_ORIGIN, CHOICE_LINK } from './choices.js';
import { contextualError, errorText } from './errors.js';
import { assertOwned, attr, entityId, entityIdent, entityTitle, entityUuid, propertyType, propertyCardinality, normalizePrefix, mergeSnapshots, referenceIds, keyword, PLUGIN_ID } from './model.js';
import { GraphSession } from './api.js';

const INSTALL_PHASES = [
  'Check the graph and existing schema',
  'Define tags and properties',
  'Apply labels and display settings',
  'Link tags and fields',
  'Configure choices and allowed tags',
  'Apply defaults and retire old field links',
  'Verify the stored schema'
];

/** Stored blocks by UUID in batches; a gateway without a batch read is asked per UUID. */
async function storedBlocks(gateway, uuids) {
  if (!uuids.length) return new Map();
  const rows = gateway.blocks ? await gateway.blocks(uuids) : await Promise.all(uuids.map(uuid => gateway.byUuid(uuid)));
  return new Map(rows.filter(Boolean).map(node => [entityUuid(node), node]));
}

// Keep retired identities available to readers and diagnostics only.
export function installableSchema(schema) {
  if (schema.version < 27) return schema;
  const removed = new Set(['callout','exercise','question']);
  const tags = schema.tags.filter(t => !removed.has(t.key));
  const properties = schema.properties.filter(p => p.key !== 'callout_kind').map(p => {
    if (p.key === 'block_type') return {...p, choices:p.choices.filter(c => !removed.has(c.key))};
    if (/^(presentation_|document_)?(view|tone)$/.test(p.key)) return {...p, choices:p.choices.filter(c => !c.legacy)};
    return p;
  });
  const retiredAssociations = schema.retiredAssociations?.filter(item => !removed.has(item.tag));
  return {...schema,tags,properties,retiredAssociations};
}

/** Engine is UI-independent and tested with an in-memory gateway. */
export class SchemaInstaller {
  constructor(gateway, schema, store, progress = () => {}, { setupGateway = gateway, fingerprint = null } = {}) {
    Object.assign(this, { gateway, schemaForReading:schema, setupGateway, schema:installableSchema(schema), store, progress, fingerprint }); this.busy = false; this.epoch = 0;
  }
  graphChanged() { this.epoch++; }
  async session() { return new GraphSession(this.gateway, await this.gateway.requireDb(), this.epoch, () => this.epoch); }
  async exclusive(fn) {
    if (this.busy) throw new Error('Another Lecturer operation is running.');
    this.busy = true;
    try { return await fn(); } finally { this.busy = false; }
  }
  async inventory(schema = this.schemaForReading, gateway = this.gateway) {
    const epoch=this.epoch,graph=await gateway.graphToken();
    const tags = new Map(), properties = new Map(), choices = new Map();
    const definitions=await gateway.schemaDefinitions(schema.tags.map(t=>t.uuid),schema.properties.map(p=>p.apiKey));
    const requestedTags=new Set(schema.tags.map(t=>t.uuid));
    const requestedProperties=new Set(schema.properties.map(p=>`plugin.property.${PLUGIN_ID}/${p.apiKey}`));
    const tagsByUuid=new Map(),propertiesByIdent=new Map();
    for(const tag of definitions.tags){
      const uuid=entityUuid(tag);
      if(!requestedTags.has(uuid))throw new Error('Unexpected tag identity in schema inventory.');
      if(tagsByUuid.has(uuid))throw new Error(`Duplicate tag identity: ${uuid}`);
      tagsByUuid.set(uuid,tag);
    }
    for(const property of definitions.properties){
      const ident=entityIdent(property);
      if(!requestedProperties.has(ident))throw new Error('Unexpected property identity in schema inventory.');
      if(propertiesByIdent.has(ident))throw new Error(`Duplicate property identity: ${ident}`);
      propertiesByIdent.set(ident,property);
    }
    for(const spec of schema.tags){
      const tag=tagsByUuid.get(spec.uuid);if(!tag)continue;
      assertOwned(tag,'class');
      if(!Number.isSafeInteger(entityId(tag))||entityId(tag)<=0)throw new Error(`Invalid tag entity ID: ${spec.name}`);
      tags.set(spec.key,tag);
    }
    for(const spec of schema.properties){
      const property=propertiesByIdent.get(`plugin.property.${PLUGIN_ID}/${spec.apiKey}`);if(!property)continue;
      assertOwned(property,'property');
      if(!entityUuid(property)||!Number.isSafeInteger(entityId(property))||entityId(property)<=0)throw new Error(`Invalid property identity: ${spec.key}`);
      properties.set(spec.key,{...property,apiKey:spec.apiKey});
    }
    // Include all registered choices, including user additions and custom names.
    const propertyIds=new Set([...properties.values()].map(entityId));
    for(const choice of await gateway.choicesForProperties([...propertyIds])){
      if(!referenceIds(attr(choice,'block/closed-value-property')).some(id=>propertyIds.has(id))||!entityUuid(choice))throw new Error('Unresolved closed-value identity in schema inventory.');
      choices.set(entityUuid(choice),choice);
    }
    if(epoch!==this.epoch||graph!==await gateway.graphToken())throw new Error('Graph changed while reading schema inventory.');
    return { tags, properties, choices };
  }
  async plan(prefix, options = {}, session) {
    const gateway = this.setupGateway;
    const {resetNames=false}=options;
    prefix = normalizePrefix(prefix); session ??= await this.session();
    this.progress('Preflight: checking database query inputs (read-only).');
    await gateway.checkQueryContract();
    await session.check();
    const old = this.store.get(session.token) ?? {};
    const inv = await this.inventory(this.schema, gateway), allTags = await gateway.allTags(), allProperties = await gateway.allProperties();
    const changes = [], conflicts = [], notes = [], conflictDetails = [], noteDetails = [];
    // Strings remain the full report; details let Setup phrase a concise summary.
    const conflict = (kind, title, message) => { conflicts.push(message); conflictDetails.push({ kind, title }); };
    const note = (kind, title, message) => { notes.push(message); noteDetails.push({ kind, title }); };
    // One batch read for every reserved UUID that the inventory did not find.
    const unknown = [...this.schema.tags.filter(t => !inv.tags.has(t.key)).map(t => t.uuid),
      ...this.schema.properties.flatMap(p => (p.choices ?? []).filter(c => !inv.choices.has(c.uuid)).map(c => c.uuid))];
    const stored = await storedBlocks(gateway, unknown);
    for (const t of this.schema.tags) {
      const existing = inv.tags.get(t.key), desired = prefix + t.name;
      if (!existing && stored.get(t.uuid)) conflict('uuid-occupied', desired, `Reserved tag UUID is occupied by a non-tag node: ${t.key}`);
      const currentTitle = entityTitle(existing);
      const lastTitle = old.tagNames?.[t.key];
      // Temporary upgrade for graphs opened without their original Setup checkpoint.
      const previousName = { publication:'Publication', 'publication-group':'PublicationGroup' }[t.key];
      const shippedTitle = previousName && currentTitle === (old.prefix ?? prefix) + previousName;
      const managedTitle = !existing || currentTitle === lastTitle || currentTitle === desired || shippedTitle;
      const rename = existing && currentTitle !== desired && (resetNames || managedTitle);
      if (!existing || rename) {
        if (allTags.some(other => entityTitle(other).toLowerCase() === desired.toLowerCase() && entityUuid(other) !== t.uuid)) conflict('tag-title-taken', desired, `Tag title already exists: ${desired}`);
        else changes.push({ action: existing ? 'rename-tag' : 'create-tag', key: t.key, title: desired, from: currentTitle });
      } else if (existing && !managedTitle) note('tag-title-kept', currentTitle, `Preserve custom title: ${currentTitle}. Select Reset custom tag names to rename it.`);
    }
    for (const p of this.schema.properties) {
      const existing = inv.properties.get(p.key);
      if (!existing) changes.push({ action: 'create-property', key: p.key, title: p.label });
      else if (propertyType(existing) !== p.type || propertyCardinality(existing) !== p.cardinality) conflict('property-shape', p.label, `Property ${p.label}: expected ${p.type}/${p.cardinality}; found ${propertyType(existing)}/${propertyCardinality(existing) ?? 'unknown'}. Explicit migration required.`);
      if (existing) {
        const decision = labelDecision(p,existing,old.propertyNames?.[p.key],allProperties);
        if (decision.action==='rename') changes.push({action:'rename-property',key:p.key,title:`${decision.from} -> ${decision.title}`});
        if (decision.action==='conflict') note('field-label-kept', p.label, `Property label collision: ${p.label}. Current label retained; no entities are merged.`);
        if (decision.action==='preserve') note('field-label-kept', decision.title, `Preserve custom property label: ${decision.title}.`);
        if (emptyVisibilityDecision(p,existing,old.propertyUi?.[p.key],options).action==='set') changes.push({action:'configure-empty-display',key:p.key,title:p.label});
      }
      if (existing && p.nodeTags?.length) {
        const actual = referenceIds(attr(existing, 'logseq.property/classes')).sort((a,b) => a-b);
        const desired = p.nodeTags.map(k => entityId(inv.tags.get(k))).sort((a,b) => a-b);
        if (actual.length && (desired.some(x => !Number.isInteger(x)) || actual.join(',') !== desired.join(','))) conflict('node-restriction', p.label, `Node restriction differs for ${p.label}; explicit migration required.`);
      }
      for (const c of p.choices ?? []) {
        const found = inv.choices.get(c.uuid);
        if (found) {
          try { checkChoiceNode(found,existing,c); } catch (error) { conflict('choice', p.label, errorText(error)); }
          if (attr(found,CHOICE_ORIGIN) == null) changes.push({ action:'prepare-choice', key:p.key, title:`${p.label} / ${c.label} (required provenance)`, uuid:c.uuid });
        }
        if (!found) {
          const orphan = stored.get(c.uuid) ?? null;
          if (orphan) {
            try { if (!existing) throw new Error(`Choice UUID belongs to another location: ${p.label} / ${c.label}`); checkChoiceNode(orphan, existing, c); }
            catch (error) { conflict('choice', p.label, errorText(error)); }
            if (existing && attr(orphan,CHOICE_ORIGIN) == null) changes.push({ action:'prepare-choice', key:p.key, title:`${p.label} / ${c.label} (required provenance)`, uuid:c.uuid });
          }
          const duplicate = [...inv.choices.values()].find(x => referenceIds(attr(x, 'block/closed-value-property'))[0] === entityId(existing) && entityTitle(x).toLowerCase() === c.label.toLowerCase());
          if (duplicate) conflict('choice', p.label, `Choice '${c.label}' already exists with a different identity in ${p.label}; no automatic adoption.`);
          changes.push({ action: 'create-choice', key: p.key, title: c.label, uuid: c.uuid });
        }
      }
    }
    for (const t of this.schema.tags) {
      const current = inv.tags.get(t.key);
      const parents = referenceIds(attr(current, 'logseq.property.class/extends'));
      const fields = referenceIds(attr(current, 'logseq.property.class/properties'));
      for (const parent of t.parents) if (!parents.includes(entityId(inv.tags.get(parent)))) changes.push({ action:'add-parent', key:t.key, title:`${prefix}${t.name} -> ${prefix}${this.schema.tags.find(x => x.key === parent).name}` });
      for (const key of t.properties) if (!fields.includes(entityId(inv.properties.get(key)))) changes.push({ action:'add-tag-property', key:t.key, title:`${prefix}${t.name} -> ${this.schema.properties.find(p => p.key === key).label}` });
    }
    for (const item of this.schema.retiredAssociations ?? []) {
      const fields=referenceIds(attr(inv.tags.get(item.tag),'logseq.property.class/properties'));
      for (const key of item.properties) if(fields.includes(entityId(inv.properties.get(key)))) changes.push({action:'retire-tag-field',key:item.tag,title:`${item.tag} -> ${key} (values and definition retained)`});
    }
    await session.check();
    return { prefix, token: session.token, changes, conflicts, notes, conflictDetails, noteDetails, inventory: inv, old };
  }
  async preview(prefix, options = {}) {
    return this.exclusive(async () => this.plan(prefix, options));
  }
  async verifyStored(session) {
    session ??= await this.session();
    const inventory = await this.inventory(this.schema, this.setupGateway);
    const { tags, properties, choices } = inventory;
    const problems = [], warnings = [];
    let fieldCount = 0, parentCount = 0, choiceCount = 0;
    for (const t of this.schema.tags) {
      const actual = tags.get(t.key);
      if (!actual) { problems.push(`Missing tag: ${t.name}`); continue; }
      const fields = referenceIds(attr(actual, 'logseq.property.class/properties'));
      const parents = referenceIds(attr(actual, 'logseq.property.class/extends'));
      let matches = 0;
      for (const key of t.properties) {
        if (fields.includes(entityId(properties.get(key)))) { matches++; fieldCount++; }
        else problems.push(`Missing tag-property assignment: ${entityTitle(actual)} -> ${this.schema.properties.find(p => p.key === key).label}`);
      }
      for (const key of t.parents) {
        if (parents.includes(entityId(tags.get(key)))) parentCount++;
        else problems.push(`Missing Extends assignment: ${entityTitle(actual)} -> ${key}`);
      }
      this.progress(`Verified #${entityTitle(actual)}: ${matches}/${t.properties.length} direct tag properties.`);
    }
    for (const p of this.schema.properties) {
      const actual = properties.get(p.key);
      if (!actual) { problems.push(`Missing property: ${p.label}`); continue; }
      if (propertyType(actual) !== p.type || propertyCardinality(actual) !== p.cardinality) problems.push(`Schema mismatch for property: ${p.label}`);
      if (attr(actual, 'logseq.property/hide?') === true) warnings.push(`Property may be hidden by its native visibility settings: ${p.label}`);
      for (const c of p.choices ?? []) {
        const node = choices.get(c.uuid);
        if (!node) { problems.push(`Missing registered choice: ${p.label} / ${c.label}`); continue; }
        try { checkChoiceNode(node,actual,c,{requireOrigin:true,requireLink:true}); choiceCount++; }
        catch (error) { problems.push(`${p.label}: ${errorText(error)}`); }
      }
      if(p.nativeDefaultChoice) {
        const pref=nativeDefaultOverride(this.schema,this.store.get(session.token)?.authoringDefaults??{},p);
        const actualDefault=referenceIds(attr(actual,DEFAULT_CHOICE));
        if(pref.explicit) {
          const wanted=pref.value===null?[]:[entityId(choices.get(p.choices.find(c=>c.key===pref.value).uuid))];
          if(JSON.stringify(actualDefault)!==JSON.stringify(wanted))problems.push(`Native default differs from configured start value: ${p.label}`);
        } else if(!actualDefault.length)problems.push(`Missing native default: ${p.label}`);
      }
      if (p.nodeTags?.length) {
        const allowed = referenceIds(attr(actual, 'logseq.property/classes'));
        if (p.nodeTags.some(key => !allowed.includes(entityId(tags.get(key))))) problems.push(`Missing Node restriction: ${p.label}`);
      }
    }
    await session.check();
    const counts = { tags:tags.size, properties:properties.size, choices:choiceCount, tagProperties:fieldCount, parents:parentCount };
    const expected = { tags:this.schema.tags.length, properties:this.schema.properties.length,
      choices:this.schema.properties.reduce((n,p) => n + (p.choices?.length ?? 0),0),
      tagProperties:this.schema.tags.reduce((n,t) => n + t.properties.length,0),
      parents:this.schema.tags.reduce((n,t) => n + t.parents.length,0) };
    return { ok:problems.length === 0, problems, warnings, counts, expected, inventory };
  }
  async verify() {
    return this.exclusive(async () => {
      const session = await this.session();
      await this.setupGateway.checkQueryContract();
      const result = await this.verifyStored(session);
      const state = this.store.get(session.token) ?? {};
      // An interrupted operation stays visible until Install / update completes it.
      if (result.ok && this.fingerprint && !['installing','failed','uninstalling'].includes(state.phase)) {
        // Record the plugin-local Setup status basis; graph data is not written.
        await session.check();
        await this.store.set(session.token, { ...state, phase:'installed', schemaFingerprint:this.fingerprint, verifiedAt:new Date().toISOString() });
      }
      return result;
    });
  }
  async install(prefix, { onProgress = () => {}, ...options } = {}) {
    return this.exclusive(async () => {
      const gateway = this.setupGateway;
      let session, state, lastStep = 'Open target DB graph';
      let completed = -1;
      const publishProgress = (detail = '') => onProgress({
        completed, total: INSTALL_PHASES.length, phase: INSTALL_PHASES[completed], detail
      });
      const beginPhase = detail => {
        completed++;
        publishProgress(detail);
      };
      const step = async (label, fn, write = false) => {
        lastStep = label; this.progress(label);
        publishProgress(label);
        try { return await (write ? session.write(fn) : fn()); }
        catch (error) { throw contextualError(`Installer step failed: ${label}`, error); }
      };
      try {
        beginPhase(lastStep);
        session = await this.session();
        const plan = await step('Preflight: read existing schema and check compatibility', () => this.plan(prefix, options, session));
        if (plan.conflicts.length) throw new Error(`Preflight blocked:
${plan.conflicts.join('\n')}`);
        const snapshot = mergeSnapshots(plan.old.snapshot, this.schema);
        state = { ...plan.old, prefix:plan.prefix, snapshot, phase:'installing', tagNames:{ ...plan.old.tagNames }, propertyNames:{...plan.old.propertyNames}, propertyUi:{...plan.old.propertyUi}, nativeDefaults:{...plan.old.nativeDefaults}, lastError:null };
        await this.store.set(session.token, state);
        const { tags, properties, choices } = plan.inventory;
        const createdProperties=new Set();
        beginPhase();
        for (const t of this.schema.tags) {
          const change = plan.changes.find(c => c.key === t.key && ['create-tag','rename-tag'].includes(c.action));
          if (!tags.has(t.key)) {
            const created = await step(`Create #${plan.prefix}${t.name}`, () => gateway.createTag(plan.prefix + t.name, t.uuid), true);
            if (!created || entityUuid(created) !== t.uuid) throw new Error(`Logseq did not create the expected tag identity for ${t.name}.`);
            assertOwned(created, 'class'); tags.set(t.key, created);
          } else if (change?.action === 'rename-tag') {
            await step(`Rename ${change.from} to ${change.title}`, () => gateway.renameTag(tags.get(t.key), change.title), true);
            const renamed = await gateway.tag(t.uuid);
            if (entityUuid(renamed) !== t.uuid || entityTitle(renamed) !== change.title)
              throw new Error('Tag rename read-back failed for ' + change.title);
            tags.set(t.key, renamed);
          } else this.progress(`Reuse #${entityTitle(tags.get(t.key))} (${t.uuid})`);
          if (change || entityTitle(tags.get(t.key)) === plan.prefix + t.name) state.tagNames[t.key] = plan.prefix + t.name;
        }
        // Define and attach fields before configuring choices. A later optional
        // schema failure must not leave every already-created tag fieldless.
        for (const p of this.schema.properties) {
          if (!properties.has(p.key)) {
            createdProperties.add(p.key);
            const created = await step(`Create property: ${p.label} [${p.apiKey}]`, () => gateway.createProperty(p), true);
            if (!created) throw new Error(`Property creation failed: ${p.label}`);
            assertOwned(created, 'property'); properties.set(p.key, { ...created, apiKey:p.apiKey });
          } else this.progress(`Reuse property: ${p.label}`);
        }
        beginPhase();
        const propertyCatalogue=await gateway.allProperties();
        for (const p of this.schema.properties) {
          let property=properties.get(p.key);
          const decision=labelDecision(p,property,state.propertyNames[p.key],propertyCatalogue);
          if(decision.action==='rename') {
            property={...await step(`Set property label: ${decision.from} -> ${decision.title}`,()=>gateway.renameProperty(property,decision.title,{catalogue:propertyCatalogue}),true),apiKey:p.apiKey};
            properties.set(p.key,property); state.propertyNames[p.key]=p.label;
            const index=propertyCatalogue.findIndex(item=>entityUuid(item)===entityUuid(property));if(index>=0)propertyCatalogue[index]=property;
          } else if(decision.action==='none') state.propertyNames[p.key]=p.label;
          else if(decision.action==='conflict') this.progress(`WARNING: Label '${p.label}' is already in use; retaining '${entityTitle(property)}'. No entities merged.`);
          const fresh=decision.action==='rename';
          const empty=emptyVisibilityDecision(p,property,state.propertyUi[p.key],{...options,newProperty:createdProperties.has(p.key)});
          if(empty.action==='set') {
            property={...await step(`Configure empty-field display: ${p.label}`,()=>gateway.setHideEmpty(property,empty.value,{fresh}),true),apiKey:p.apiKey};
            properties.set(p.key,property); state.propertyUi[p.key]=empty.value;
          } else if(empty.action==='none' && typeof empty.value==='boolean') state.propertyUi[p.key]=empty.value;
        }
        beginPhase();
        for (const t of this.schema.tags) {
          const tag = tags.get(t.key);
          const parentIds = referenceIds(attr(tag, 'logseq.property.class/extends'));
          const fieldIds = referenceIds(attr(tag, 'logseq.property.class/properties'));
          for (const parent of t.parents) if (!parentIds.includes(entityId(tags.get(parent)))) {
            await step(`Attach parent: #${entityTitle(tag)} -> #${entityTitle(tags.get(parent))}`, () => gateway.addParent(tag, tags.get(parent)), true);
          }
          const missing = t.properties.filter(key => !fieldIds.includes(entityId(properties.get(key))));
          if (missing.length) {
            await step(`Attach ${missing.length} field${missing.length === 1 ? '' : 's'}: #${entityTitle(tag)}`, () => gateway.addTagProperties(tag, missing.map(key => properties.get(key))), true);
          }
        }
        beginPhase();
        const storedChoices = await storedBlocks(gateway, this.schema.properties.flatMap(p => (p.choices ?? []).map(c => c.uuid)).filter(uuid => !choices.has(uuid)));
        for (const p of this.schema.properties) {
          const property = properties.get(p.key), configuredChoices = [];
          for (const c of p.choices ?? []) {
            let node = choices.get(c.uuid) ?? storedChoices.get(c.uuid) ?? null;
            if (!node) node = await step(`Create choice: ${p.label} / ${c.label}`, () => gateway.createChoice(property, c), true);
            else this.progress(`Reuse choice: ${p.label} / ${entityTitle(node)} (${c.uuid})`);
            // Rename only shipped labels explicitly listed in the schema; no re-keying.
            if(c.previousLabels?.includes(entityTitle(node))&&entityTitle(node)!==c.label) {
              const siblings=await gateway.choices(property);
              if(siblings.some(x=>entityUuid(x)!==c.uuid&&entityTitle(x).toLowerCase()===c.label.toLowerCase())) {
                this.progress(`WARNING: Choice label '${c.label}' is in use. Preserved '${entityTitle(node)}'.`);
              } else {
                await step(`Rename choice label: ${p.label} / ${entityTitle(node)} -> ${c.label}`,()=>gateway.renameTag(node,c.label),true);
                node=await gateway.byUuid(c.uuid);
                if(!node||entityTitle(node)!==c.label)throw new Error(`Choice label read-back failed: ${p.label} / ${c.label}`);
                checkChoiceNode(node,property,c);
              }
            }
            configuredChoices.push(node);
          }
          if (configuredChoices.length) await step(`Prepare and verify ${configuredChoices.length} choices: ${p.label}`, () => gateway.registerChoices(property, configuredChoices, p), true);
          if (p.nodeTags?.length && !referenceIds(attr(property, 'logseq.property/classes')).length) {
            await step(`Set allowed Node tags: ${p.label}`, () => gateway.restrictNodeTags(property, p.nodeTags.map(k => tags.get(k))), true);
          }
        }
        beginPhase();
        // Native defaults are single choices. Multi-select outputs are initialized
        // by the narrow authoring hook when a Lecture tag is newly applied.
        for(const p of this.schema.properties.filter(p=>p.nativeDefaultChoice)) {
          const read=await storedBlocks(gateway,(p.choices??[]).map(c=>c.uuid));
          for(const c of p.choices??[])choices.set(c.uuid,read.get(c.uuid)??null);
          const pref=nativeDefaultOverride(this.schema,state.authoringDefaults??{},p);
          if(pref.explicit){await step(`Configure explicit native start value: ${p.label}`,()=>setExplicitNativeDefault(gateway,session,properties.get(p.key),p,pref.value,{tags,properties,choices}));continue;}
          const result=await step(`Configure native default: ${p.label}`,()=>configureNativeDefault(gateway,p,properties.get(p.key),{tags,properties,choices},state.nativeDefaults[p.key]),true);
          if(result.status==='preserved')this.progress(result.message);else state.nativeDefaults[p.key]=result.key;
        }
        // Deliberate schema-v2 retirement of two managed UI associations only.
        // Node values are not changed; migration is a separate previewed action.
        for (const item of this.schema.retiredAssociations ?? []) {
          const tag=await gateway.tag(this.schema.tags.find(t=>t.key===item.tag).uuid);
          const raw=await gateway.pull(entityId(tag));
          for (const key of item.properties) if(referenceIds(attr(raw,'logseq.property.class/properties')).includes(entityId(properties.get(key)))) {
            await step(`Retire legacy tag field: ${item.tag} -> ${key} (data retained)`,()=>gateway.removeTagProperty(tag,properties.get(key)),true);
          }
        }
        beginPhase();
        const verification = await step('Verify stored schema: reread tag-property, parent and choice relationships', () => this.verifyStored(session));
        if (!verification.ok) throw new Error(`Stored schema verification failed; installation is NOT complete.
${verification.problems.join('\n')}`);
        for (const warning of verification.warnings) this.progress(`WARNING: ${warning}`);
        state.phase = 'installed'; state.installedAt = new Date().toISOString(); state.lastStep = 'Stored schema verified';
        state.verifiedCounts = verification.counts;
        if (this.fingerprint) { state.schemaFingerprint = this.fingerprint; state.verifiedAt = state.installedAt; }
        await session.check(); await this.store.set(session.token, state);
        return { ...plan, state, verification, inventory:verification.inventory };
      } catch (error) {
        if (state && session) {
          state.phase = 'failed'; state.lastStep = lastStep; state.lastError = errorText(error); state.failedAt = new Date().toISOString();
          try { await this.store.set(session.token, state); }
          catch (storeError) { this.progress(`Could not save failure checkpoint: ${errorText(storeError)}`); }
        }
        this.progress(`INSTALLATION FAILED. Last step: ${lastStep}. Existing graph data was not rolled back. Run Preview changes in the same graph before retrying.`);
        throw error;
      }
    });
  }
  /** Display-only recovery: no tag, choice, content or default initialization. */
  async configureEmptyDisplay() {
    return this.exclusive(async()=>{
      const session=await this.session();let verified=0,sent=0,lastProperty='',total=0;
      const state=this.store.get(session.token)??{};
      const validate=(actual,expected)=>{
        if(!actual||entityUuid(actual)!==entityUuid(expected)||entityId(actual)!==entityId(expected)||entityIdent(actual)!==entityIdent(expected))throw new Error('Property identity changed; refresh before continuing.');
        assertOwned(actual,'property');
        const spec=this.schema.properties.find(p=>p.apiKey===expected.apiKey);
        if(!spec||propertyType(actual)!==spec.type||propertyCardinality(actual)!==spec.cardinality)throw new Error('Property schema changed; run schema verification before continuing.');
      };
      try{
        this.progress('Native empty-field display: read current property definitions (no schema installation).');
        const definitions=await this.gateway.schemaDefinitions([],this.schema.properties.map(p=>p.apiKey));await session.check();
        const byIdent=new Map();for(const p of definitions.properties){const ident=entityIdent(p);if(byIdent.has(ident))throw new Error('Duplicate property identity.');byIdent.set(ident,p);}
        const properties=this.schema.properties.map(spec=>{const entity=byIdent.get(`plugin.property.${PLUGIN_ID}/${spec.apiKey}`);if(!entity)throw new Error(`Missing Lecturer property: ${spec.label}. Run Install / update first.`);const p={...entity,apiKey:spec.apiKey};validate(p,p);return p;});
        total=properties.length;
        const pending=properties.filter(p=>attr(p,HIDE_EMPTY)!==true);verified=total-pending.length;
        this.progress(`Native empty-field display: ${verified}/${total} already configured; ${pending.length} remaining.`);
        for(let start=0;start<pending.length;start+=12){
          const batch=pending.slice(start,start+12),ids=batch.map(entityId);
          const current=new Map((await this.gateway.pullMany(ids)).map(p=>[entityId(p),p]));await session.check();
          for(const property of batch){
            const actual=current.get(entityId(property));validate(actual,property);lastProperty=entityTitle(actual);
            if(attr(actual,HIDE_EMPTY)===true)continue;
            this.progress(`Native empty-field display: ${verified}/${total} verified; setting ${lastProperty}.`);
            // The identity was checked in the bounded batch above. Writes remain
            // sequential and guarded; an acknowledgement is never auto-retried.
            await session.write(()=>this.gateway.writeHideEmpty(actual,true));sent++;
          }
          const after=new Map((await this.gateway.pullMany(ids)).map(p=>[entityId(p),p]));await session.check();
          for(const property of batch){const actual=after.get(entityId(property));validate(actual,property);if(attr(actual,HIDE_EMPTY)!==true)throw new Error(`Native hide-empty verification failed: ${entityTitle(property)}.`);verified++;}
          this.progress(`Native empty-field display: ${verified}/${total} verified.`);
        }
        const propertyUi={...state.propertyUi};for(const p of this.schema.properties)propertyUi[p.key]=true;
        await session.check();await this.store.set(session.token,{...this.store.get(session.token),propertyUi,emptyDisplay:{phase:'complete',verified,total,sent,at:new Date().toISOString()}});
        return {verified,total,sent};
      }catch(error){
        // A failed verification can follow a successful write. A later explicit
        // run reads actual graph state instead of replaying remembered writes.
        const message=`Native display stopped at ${lastProperty||'preflight'}: ${verified}/${total} verified, ${sent} writes acknowledged. Earlier changes remain. Reload Logseq, then run Hide empty fields again; already configured fields will be skipped. ${errorText(error)}`;
        if(session.epoch===this.epoch)try{await session.check();await this.store.set(session.token,{...this.store.get(session.token),emptyDisplay:{phase:'failed',verified,total,sent,lastProperty,error:errorText(error),at:new Date().toISOString()}});}catch{}
        this.progress(message);throw new Error(message);
      }
    });
  }
  async uninstallPlan(session) {
    session ??= await this.session();
    const state = this.store.get(session.token) ?? {};
    const schema = mergeSnapshots(state.snapshot, this.schema);
    const inv = await this.inventory(schema);
    // Unexpected / user-added choices must not be silently deleted.
    const expectedChoices = new Set(schema.properties.flatMap(p => (p.choices ?? []).map(c => c.uuid)));
    const unknownChoices = [...inv.choices.values()].filter(c => !expectedChoices.has(entityUuid(c)));
    const managedChoices = [...inv.choices.values()].filter(c => expectedChoices.has(entityUuid(c)));
    // Include unfinished choices left by an interrupted install.
    for (const uuid of expectedChoices) if (!inv.choices.has(uuid)) {
      const c = await this.gateway.byUuid(uuid);
      if (c && [...inv.properties.values()].some(p => referenceIds(attr(c, 'block/parent')).includes(entityId(p)))) managedChoices.push(c);
    }
    const entities = [...inv.tags.values(), ...inv.properties.values(), ...managedChoices];
    const owned = new Set(entities.map(entityId));
    const usage = await this.gateway.usage(entities, [...inv.properties.values()]);
    const blockers = unknownChoices.map(c => `Unmanaged choice on a Lecturer property: ${entityTitle(c)} (entity ${entityId(c)}).`);
    const accounted = new Set(entities.map(entityUuid));
    for (const uuid of state.removalEntities ?? []) if (!accounted.has(uuid) && await this.gateway.byUuid(uuid)) blockers.push(`Residual entity from an interrupted removal: ${uuid}. Inspect it in Logseq; automatic permanent purging is not supported.`);
    for (const [source, attrName, target] of usage.incoming) if (!owned.has(source)) blockers.push(`External reference / tag use: entity ${source}, ${keyword(attrName)}, target ${target}.`);
    for (const [source, attrName] of usage.values) if (!owned.has(source)) blockers.push(`Property data still exists: entity ${source}, ${keyword(attrName)}.`);
    for (const [child, parent] of usage.children) if (!owned.has(child)) blockers.push(`User content on a schema page: entity ${child}, parent/page ${parent}.`);
    await session.check();
    return { state, schema, inventory: inv, managedChoices, entities, blockers: [...new Set(blockers)], token: session.token };
  }
  async previewUninstall() { return this.exclusive(() => this.uninstallPlan()); }
  async uninstall(confirmation) {
    if (confirmation !== 'UNINSTALL') throw new Error('Type UNINSTALL to confirm permanent removal of unused schema definitions.');
    return this.exclusive(async () => {
      const session = await this.session();
      const plan = await this.uninstallPlan(session);
      if (plan.blockers.length) throw new Error(`Uninstall refused; no definitions were deleted:\n${plan.blockers.join('\n')}`);
      const { tags, properties } = plan.inventory;
      await this.store.set(session.token, { ...plan.state, snapshot: plan.schema, phase: 'uninstalling', removalEntities: plan.entities.map(entityUuid) });
      // All content/usage checks pass before the first write. No forced purge.
      for (const t of [...plan.schema.tags].reverse()) if (tags.has(t.key)) {
        for (const p of t.properties) if (properties.has(p)) await session.write(() => this.gateway.removeTagProperty(tags.get(t.key), properties.get(p)));
        for (const parent of t.parents) if (tags.has(parent)) await session.write(() => this.gateway.removeParent(tags.get(t.key), tags.get(parent)));
      }
      for (const c of plan.managedChoices) {
        this.progress(`Remove unused choice: ${entityTitle(c)}`);
        await session.write(() => this.gateway.removeChoice(c));
      }
      for (const p of properties.values()) {
        this.progress(`Remove unused property: ${entityTitle(p)}`);
        await session.write(() => this.gateway.removeProperty(p));
      }
      for (const t of [...plan.schema.tags].reverse()) if (tags.has(t.key)) {
        this.progress(`Remove unused tag: ${entityTitle(tags.get(t.key))}`);
        await session.write(() => this.gateway.removeTag(tags.get(t.key)));
      }
      await session.check();
      const remaining = [];
      for (const entity of plan.entities) if (await this.gateway.byUuid(entityUuid(entity))) remaining.push(entityUuid(entity));
      if (remaining.length) throw new Error(`Logseq retained ${remaining.length} schema entity(s), possibly in its recycle mechanism. Removal is not complete; no automatic permanent purge was attempted. Review these UUIDs: ${remaining.join(', ')}`);
      await this.store.set(session.token, { prefix: plan.state.prefix ?? 'll.', phase: 'uninstalled', visibilityBackups:plan.state.visibilityBackups ?? [] });
      return plan;
    });
  }
}
