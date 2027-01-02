import {attr, entityId, entityIdent, entityUuid, referenceIds} from './model.js';
import {choiceAllowed} from './conditions.js';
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
  // A concrete Group or Browser normally inherits Block. An unrelated
  // second role, or an unknown subtype, cannot establish containment.
  const concrete=roles.filter(key=>key!=='block');
  if(concrete.length!==1)return null;
  const [role]=concrete;
  if(roles.includes('block') && role!=='group' && role!=='browser')return null;
  return referenceIds(attr(node,'block/tags')).includes(entityId(inv.tags.get(role)))?role:null;
}

async function parent(node, reads) {
  const id=singleReference(attr(node,'block/parent')??attr(node,'block/page'));
  if(id===null || id===entityId(node))return null;
  const row=await reads.pull(id);
  return ordinary(row) && entityId(row)===id ? row : null;
}

const commonTypes=['block','group','quote','table','browser','browser-pane','app-component'];
const browserEntries=['browser-pane','group'];

function blockOffer(schema, inv, browser, path, mode) {
  const preferred=browser?browserEntries:commonTypes;
  const property=schema.properties.find(field=>field.key==='block_type');
  const values={$context:['slide'],$insideBrowser:browser};
  const choices=[];
  for(const choice of property?.choices??[]){
    const {key,label}=choice;
    if(browser && !preferred.includes(key))continue;
    const tag=inv.tags.get(key);
    if(!entityUuid(tag) || !entityId(tag) || !choiceAllowed(choice,values,'content'))continue;
    const spec=schema.tags.find(item=>item.key===key);
    if(!spec || spec.abstract || spec.legacy || spec.uuid!==entityUuid(tag) || !spec.contexts?.includes('slide'))continue;
    const rank=preferred.indexOf(key);
    choices.push({key,label,id:entityId(tag),uuid:entityUuid(tag),rank:rank<0?preferred.length:rank,more:rank<0});
  }
  if(!choices.length)return null;
  choices.sort((a,b)=>a.rank-b.rank);
  const key=choices[0].key===preferred[0]?preferred[0]:null;
  return {key,choices,scope:JSON.stringify([mode,path])};
}

// Walk only actual container roles. Ordinary paragraphs, Browser Panes and
// reference surfaces are boundaries even if a Slide is further up the tree.
async function containment(node,inv,edges,reads) {
  const seen=new Set([entityUuid(node)]),path=[];
  let browser=false,slide=false,chapter=false;
  while(path.length<128){
    const row=await parent(node,reads);
    if(!row || seen.has(entityUuid(row)))return null;
    const role=structuralRole(row,inv,edges);
    seen.add(entityUuid(row));
    path.push([entityUuid(row),role]);
    if(role==='publication'){
      if(!slide && !chapter && path.length>1)return null;
      return {lecture:row,path,browser,slide,chapter};
    }
    if(chapter)return null;
    if(role==='chapter'){
      if(!slide && path.length>1)return null;
      chapter=true;
    }
    else if(slide)return null;
    else if(role==='slide')slide=true;
    else if(role==='browser' && !browser)browser=true;
    else if(role!=='group')return null;
    node=row;
  }
  return null;
}

export async function structureAction(node, schema, inv, edges, reads, page=false) {
  if(!ordinary(node) || !inv.tags.has('publication') || formattingTypes(node,inv,edges).length)return null;
  const uuid=entityUuid(node);
  if(page)return attr(node,'block/name') ? {uuid,key:'publication'} : null;
  if(attr(node,'block/name') || !inv.properties.has('structure'))return null;
  const context=await containment(node,inv,edges,reads);
  if(!context)return null;
  const {lecture,path,browser,slide,chapter}=context;
  const mode=await structure(lecture,schema,inv,reads);
  if(mode!=='chapters' && mode!=='flat')return null;
  if(chapter && mode!=='chapters')return null;
  const target={uuid,parent:path[0][0],lecture:entityUuid(lecture)};
  if(slide){
    if(chapter!==(mode==='chapters'))return null;
    const offer=blockOffer(schema,inv,browser,path,mode);
    return offer?{...target,...offer}:null;
  }
  const key=chapter||mode==='flat'?'slide':'chapter';
  return inv.tags.has(key)?{...target,key}:null;
}

function stillOffered(current, action) {
  if(!current || !action.key || current.uuid!==action.uuid || current.parent!==action.parent ||
      current.lecture!==action.lecture || current.scope!==action.scope)return false;
  if(!current.choices)return current.key===action.key;
  const selected=action.choices?.find(c=>c.key===action.key);
  return selected && current.choices.some(c=>c.key===selected.key && c.uuid===selected.uuid && c.id===selected.id);
}

// A rendered offer is only a hint. Re-read all inputs inside the exclusive graph session.
export async function assignStructureTag(action, schema, inv, reads, session) {
  if(session.token!==action.graph)throw new Error('Graph changed. Select the page or block again.');
  const {uuid,key}=action;
  const node=await reads.block(uuid);
  const current=await structureAction(node,schema,inv,await reads.parentEdges(),reads,key==='publication');
  if(!stillOffered(current,action) || (key==='publication' && await reads.currentPageUuid()!==uuid)){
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
