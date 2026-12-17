import {DEFAULT_NATIVE_STRUCTURAL_TAGS} from '../config/native-controls.js';
import {attr,entityId,entityIdent,referenceIds} from './model.js';

/** Missing setting uses shipped defaults; an empty list restores strict mode.
 * Reject wildcards, display names and user/plugin classes. There is deliberately
 * no catch-all namespace exception and no exception for property attributes.
 */
export function parseStructuralTagList(value) {
  if(value===undefined)return [...DEFAULT_NATIVE_STRUCTURAL_TAGS];
  if(typeof value!=='string'&&!Array.isArray(value))throw new Error('Structural tags must be a list of exact logseq.class/... identifiers.');
  const items=typeof value==='string'?value.split(/[\s,]+/):value;
  if(items.length>200)throw new Error('Structural tag list is too large (maximum 64 distinct identifiers).');
  const result=[];
  for(const item of items){
    if(typeof item!=='string')throw new Error('Every structural tag must be a text identifier.');
    const ident=item.trim().replace(/^:/,'');
    if(!ident)continue;
    if(!/^logseq\.class\/[A-Za-z][A-Za-z0-9_-]*$/.test(ident))throw new Error('Use exact built-in identifiers such as logseq.class/Page. Display names, wildcards and user/plugin tags are not accepted.');
    if(!result.includes(ident))result.push(ident);
  }
  if(result.length>64)throw new Error('Structural tag list is too large (maximum 64 distinct identifiers).');
  return result;
}

/** A fresh, bounded, read-only snapshot per outline refresh or diagnostic.
 * Only followed managed/allowlisted definitions are traversed. Unresolved and
 * unlisted definitions remain blockers; resolving a title never grants trust.
 * Caller guards graph/generation before using the returned context.
 */
export class StructuralTagResolver {
  constructor(gateway,managedTags,setting,{limit=200}={}) {
    this.gateway=gateway;this.managed=new Map([...managedTags.values()].map(e=>[entityId(e),e]));
    this.entities=new Map(this.managed);this.attempted=new Set(this.entities.keys());
    this.visited=new Set();this.issues=[];this.limit=limit;this.readCount=0;
    try {this.idents=parseStructuralTagList(setting);}
    catch {this.idents=[];this.issues.push({code:'structural-allowlist-invalid'});}
    this.allowed=new Set(this.idents);
  }
  async resolveForNode(node){
    if(!this.allowed.size||this.issues.length)return this.context();
    let pending=new Set(referenceIds(attr(node,'block/tags')));
    while(pending.size){
      const current=[...pending];pending=new Set();
      const unknown=current.filter(id=>!this.attempted.has(id));
      const available=Math.max(0,this.limit-this.readCount),read=unknown.slice(0,available);
      for(const id of unknown)this.attempted.add(id);
      if(unknown.length>read.length)this.issues.push({code:'structural-lookup-limit'});
      if(read.length){
        this.readCount+=read.length;
        try {
          const found=await this.gateway.pullMany(read);
          if(!Array.isArray(found))throw new Error('Unsupported definition lookup.');
          const requested=new Set(read);
          for(const item of found){const id=entityId(item);if(requested.has(id))this.entities.set(id,item);}
        }catch {this.issues.push({code:'structural-lookup-failed'});}
      }
      for(const id of current){
        if(this.visited.has(id))continue;this.visited.add(id);
        const tag=this.entities.get(id);
        if(!tag||(!this.managed.has(id)&&!this.allowed.has(entityIdent(tag))))continue;
        for(const parent of referenceIds(attr(tag,'logseq.property.class/extends')))
          if(!this.visited.has(parent))pending.add(parent);
      }
    }
    return this.context();
  }
  context(){return {idents:[...this.idents],entities:this.entities,issues:[...this.issues]};}
}
