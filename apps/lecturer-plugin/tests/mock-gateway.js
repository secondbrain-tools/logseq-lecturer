import { attr, entityId, entityUuid, entityIdent, referenceIds } from '../src/model.js';
const copy = value => value == null ? value : structuredClone(value);
/** Behavioral mock, not an implementation of Logseq or a Datalog interpreter. */
export class MemoryGateway {
  constructor() { this.entities = new Map(); this.counter = 100; this.token = 'logseq_db_test'; this.writes = []; this.db = true; this.afterWrite = null; }
  async checkQueryContract() {}
  async graphToken() { return this.token; }
  async requireDb() { if (!this.db) throw new Error('DB graph required'); return this.token; }
  insert(data) { const e = { 'db/id':this.counter++, 'block/uuid':crypto.randomUUID(), ...data }; this.entities.set(entityId(e),e); return e; }
  written(name) { this.writes.push(name); this.afterWrite?.(name); }
  get(entity) { return this.entities.get(entityId(entity)); }
  async byUuid(uuid) { return copy([...this.entities.values()].find(e => entityUuid(e) === uuid) ?? null); }
  async pull(id) { return copy(this.entities.get(id) ?? null); }
  async tag(uuid) { const e = await this.byUuid(uuid); return e?.kind === 'tag' ? e : null; }
  async schemaDefinitions(uuids,keys){
    const idents=new Set(keys.map(key=>'plugin.property.logseq-lecturer/'+key));
    return {tags:copy([...this.entities.values()].filter(e=>e.kind==='tag'&&uuids.includes(entityUuid(e)))),properties:copy([...this.entities.values()].filter(e=>e.kind==='property'&&idents.has(entityIdent(e))))};
  }
  async choicesForProperties(ids){return copy([...this.entities.values()].filter(e=>referenceIds(e['block/closed-value-property']).some(id=>ids.includes(id))));}
  async allTags() { return copy([...this.entities.values()].filter(e => e.kind === 'tag')); }
  async property(apiKey) { return copy([...this.entities.values()].find(e => e.apiKey === apiKey) ?? null); }
  async setDefinitionReference(p,key,id){this.get(p)[key]=id;this.written('set-definition-ref');}
  async clearDefinitionReference(p,key){delete this.get(p)[key];this.written('clear-definition-ref');}
  async allProperties() {return copy([...this.entities.values()].filter(e=>e.kind==='property'));}
  async renameProperty(p,title) {const e=this.get(p);e['block/title']=title;this.written('rename-property');return copy(e);}
  async writeHideEmpty(p,value){return this.setHideEmpty(p,value);}
  async setHideEmpty(p,value) {const e=this.get(p);e['logseq.property/hide-empty-value']=value;this.written('hide-empty');return copy(e);}
  async block(uuid) {return this.byUuid(uuid);}
  async setValue(uuid,p,value,opts={}) {const e=this.get(await this.byUuid(uuid));if(value===null)delete e[entityIdent(p)];else e[entityIdent(p)]=value;this.written('set-value');}
  async addBlockTag(uuid,tag) {this.addRef(await this.byUuid(uuid),'block/tags',tag);this.written('add-node-tag');}
  async removeBlockTag(uuid,tag) {this.removeRef(await this.byUuid(uuid),'block/tags',tag);this.written('remove-node-tag');}
  async nodesWithProperties(props) {const idents=props.map(entityIdent);return copy([...this.entities.values()].filter(e=>idents.some(k=>e[k]!=null)));}
  async choices(p) { return copy([...this.entities.values()].filter(e => referenceIds(e['block/closed-value-property']).includes(entityId(p)))); }
  async createTag(name,uuid) {
    if (await this.byUuid(uuid)) throw new Error('UUID collision');
    const e = this.insert({kind:'tag','block/uuid':uuid,'block/title':name,'db/ident':'plugin.class.logseq-lecturer/' + name}); this.written('create-tag'); return copy(e);
  }
  async createProperty(p) {
    const e = this.insert({kind:'property',apiKey:p.apiKey,'block/title':p.label,'db/ident':'plugin.property.logseq-lecturer/' + p.apiKey,'logseq.property/type':p.type,'db/cardinality':'db.cardinality/' + p.cardinality}); this.written('create-property'); return copy(e);
  }
  async createChoice(p,c) {
    const e = this.insert({kind:'choice','block/uuid':c.uuid,'block/title':c.label,'block/parent':entityId(p),'block/page':entityId(p),'block/order':'a0','block/created-at':1,'block/updated-at':1}); this.written('create-choice'); return copy(e);
  }
  async registerChoices(p,choices,spec) {
    // High-level installer mock prepares provenance. Calls from the SDK fixture
    // omit spec and model the native API, which does NOT synthesize provenance.
    if (spec) for (const c of choices) {
      const raw = this.get(c);
      if (raw['logseq.property/created-from-property'] == null) { raw['logseq.property/created-from-property'] = entityId(p); this.written('prepare-choice'); }
    }
    for (const c of choices) if (referenceIds(this.get(c)['logseq.property/created-from-property'])[0] !== entityId(p)) throw new Error('DB write failed with invalid data');
    for (const c of choices) this.get(c)['block/closed-value-property'] = [entityId(p)];
    this.written('register-choices');
  }
  async restrictNodeTags(p,tags) { this.get(p)['logseq.property/classes'] = tags.map(entityId); this.written('restrict-node'); }
  async renameTag(tag,title) { this.get(tag)['block/title'] = title; this.written('rename-tag'); }
  addRef(e,key,v) { const item = this.get(e); item[key] = [...new Set([...(item[key] ?? []),entityId(v)])]; }
  removeRef(e,key,v) { const item = this.get(e); item[key] = (item[key] ?? []).filter(x => x !== entityId(v)); }
  async addParent(t,p) { this.addRef(t,'logseq.property.class/extends',p); this.written('add-parent'); }
  async removeParent(t,p) { this.removeRef(t,'logseq.property.class/extends',p); this.written('remove-parent'); }
  async addTagProperty(t,p) { this.addRef(t,'logseq.property.class/properties',p); this.written('add-field'); }
  async addTagProperties(t,ps) { for (const p of ps) this.addRef(t,'logseq.property.class/properties',p); this.written('add-fields'); }
  async removeTagProperty(t,p) { this.removeRef(t,'logseq.property.class/properties',p); this.written('remove-field'); }
  async removeChoice(c) { this.entities.delete(entityId(c)); this.written('remove-choice'); }
  async removeProperty(p) { this.entities.delete(entityId(p)); this.written('remove-property'); }
  async removeTag(t) { this.entities.delete(entityId(t)); this.written('remove-tag'); }
  async parentEdges() { return [...this.entities.values()].flatMap(e => (e['logseq.property.class/extends'] ?? []).map(p => [entityId(e),p])); }
  async taggedNodes(ids) { return copy([...this.entities.values()].filter(e => (e['block/tags'] ?? []).some(t => ids.includes(entityId(t))))); }
  async pullMany(ids) { return copy(ids.map(id => this.entities.get(id)).filter(Boolean)); }
  async usage(entities,properties) {
    const ids = new Set(entities.map(entityId)), idents = new Set(properties.map(entityIdent));
    const incoming = [], values = [], children = [];
    for (const e of this.entities.values()) for (const [key,value] of Object.entries(e)) {
      if (['db/id','kind','apiKey'].includes(key)) continue;
      for (const v of Array.isArray(value) ? value : [value]) {
        const id = entityId(v);
        if (ids.has(id)) {
          incoming.push([entityId(e),key,id]);
          if (['block/parent','block/page'].includes(key)) children.push([entityId(e),id]);
        }
        if (idents.has(key)) values.push([entityId(e),key,v]);
      }
    }
    return {incoming,values,children};
  }
}
export class MemoryStore {
  constructor() { this.data = new Map(); }
  get(key) { return copy(this.data.get(key)); }
  async set(key,value) { this.data.set(key,copy(value)); }
}
