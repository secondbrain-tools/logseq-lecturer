import {attr, entityId, entityIdent, entityUuid, referenceIds} from './model.js';
import {formattingTypes} from './formatting-context.js';

function ordinary(node) {
  return entityUuid(node) && !entityIdent(node) && !attr(node,'block/link') &&
    !attr(node,'block/closed-value-property') && !attr(node,'logseq.property/created-from-property');
}

// Check cardinality before referenceIds discards unresolved entries.
function singleReference(value) {
  if(Array.isArray(value) && value.length!==1)return null;
  const [id]=referenceIds(value);
  return Number.isSafeInteger(id) && id>0?id:null;
}

async function structure(lecture, schema, inv, reads) {
  const property=inv.properties.get('structure');
  const spec=schema.properties.find(field=>field.key==='structure');
  if(!property || !spec)return null;
  const raw=attr(lecture,entityIdent(property));
  if(raw==null || entityIdent(raw)==='logseq.property/empty-placeholder')return spec.nativeDefaultChoice;
  const id=singleReference(raw);
  if(id===null)return null;
  const choice=spec.choices.find(item=>entityId(inv.choices.get(item.uuid))===id);
  if(choice)return choice.key;
  // Logseq can store a reference to the empty placeholder after a reset.
  return entityIdent(await reads.pull(id))==='logseq.property/empty-placeholder'?spec.nativeDefaultChoice:null;
}

function structuralRole(node,inv,edges) {
  const roles=formattingTypes(node,inv,edges).filter(key=>key!=='structure' && key!=='node');
  return roles.length===1 ? roles[0] : null;
}

async function parent(node, reads) {
  const id=singleReference(attr(node,'block/parent')??attr(node,'block/page'));
  if(id===null || id===entityId(node))return null;
  const row=await reads.pull(id);
  return ordinary(row) && entityId(row)===id ? row : null;
}

// Suggestions use direct native parents. Never infer containment from the rendered depth.
export async function structureAction(node, schema, inv, edges, reads, page=false) {
  if(!ordinary(node) || !inv.tags.has('publication') || formattingTypes(node,inv,edges).length)return null;
  const uuid=entityUuid(node);
  if(page)return attr(node,'block/name') ? {uuid,key:'publication'} : null;
  if(attr(node,'block/name') || !inv.properties.has('structure'))return null;
  const owner=await parent(node,reads);
  if(!owner)return null;
  const role=structuralRole(owner,inv,edges);
  if(role!=='publication' && role!=='chapter')return null;
  const chapter=role==='chapter';
  const lecture=chapter?await parent(owner,reads):owner;
  if(chapter){
    if(!lecture || entityUuid(lecture)===uuid)return null;
    if(structuralRole(lecture,inv,edges)!=='publication')return null;
  }
  const mode=await structure(lecture,schema,inv,reads);
  if(mode!=='chapters' && (mode!=='flat'||chapter))return null;
  const key=chapter||mode==='flat'?'slide':'chapter';
  return inv.tags.has(key)?{uuid,key,parent:entityUuid(owner),lecture:entityUuid(lecture)}:null;
}

// A rendered offer is only a hint. Re-read all inputs inside the exclusive graph session.
export async function assignStructureTag(action, schema, inv, reads, session) {
  if(session.token!==action.graph)throw new Error('Graph changed. Select the page or block again.');
  const {uuid,key}=action;
  const node=await reads.block(uuid);
  const current=await structureAction(node,schema,inv,await reads.parentEdges(),reads,key==='publication');
  if(current?.uuid!==uuid || current.key!==key || current.parent!==action.parent ||
     current.lecture!==action.lecture || (key==='publication' && await reads.currentPageUuid()!==uuid)){
    throw new Error('The page or block changed. Check its position and tags before trying again.');
  }
  const tag=inv.tags.get(key);
  await session.write(()=>reads.addBlockTag(uuid,tag));
  const after=await reads.block(uuid);
  await session.check();
  if(entityUuid(after)!==uuid || !referenceIds(attr(after,'block/tags')).includes(entityId(tag))){
    throw new Error('Could not verify the new tag. Check the block in Logseq.');
  }
  return after;
}
