/** Native outline facts. One resolver belongs to one graph revision. */
import {attr,entityId,entityIdent,entityUuid,propertyCardinality,propertyType,referenceIds} from './model.js';
import {decodePropertyValue,propertyReferenceIds} from './api.js';
import {publicationReferences} from './slide-reference.js';

const unknown=()=>({firstSlide:null,reference:null,reason:'Lecture slide order could not be established.'});
const relevant=['slide','chapter','contents'];
const fields={
  publication:['outputs','chapter_start_mode'],
  chapter:['chapter_start_mode'],
  slide:['slide_type','include_in_toc'],
  contents:['contents_outputs','presentation_contents_mode','contents_scope','presentation_contents_depth'],
  'design-profile':['chapter_start_mode'],
};

async function pullBatches(gateway,ids){
  const result=[];
  for(let i=0;i<ids.length;i+=100){
    const batch=ids.slice(i,i+100);
    result.push(...(gateway.pullMany?await gateway.pullMany(batch):await Promise.all(batch.map(id=>gateway.pull(id)))));
  }
  return new Map(result.filter(Boolean).map(row=>[entityId(row),row]));
}

function readValue(raw,spec,property,refs){
  if(raw===undefined)return null;
  if(raw===null)return 'unknown';
  if(entityIdent(raw)==='logseq.property/empty-placeholder')return null;
  if(!spec||propertyType(property)!==spec.type||propertyCardinality(property)!==spec.cardinality)return 'unknown';
  if(spec.cardinality==='one'&&Array.isArray(raw))return 'unknown';
  const ids=propertyReferenceIds(raw,spec);
  if(ids.some(id=>!refs.has(id)))return 'unknown';
  const placeholder=id=>entityIdent(refs.get(id))==='logseq.property/empty-placeholder';
  if(ids.length&&ids.every(placeholder))return null;
  const choices=new Map();
  if(spec.choices){
    for(const id of ids.filter(id=>!placeholder(id))){
      const choice=refs.get(id);
      const owners=referenceIds(attr(choice,'block/closed-value-property'));
      owners.push(...referenceIds(attr(choice,'logseq.property/created-from-property')));
      const specChoice=spec.choices.find(value=>value.uuid===entityUuid(choice));
      if(!specChoice||!owners.includes(entityId(property)))return 'unknown';
      choices.set(id,specChoice);
    }
    const count=Array.isArray(raw)?raw.length:1;
    if(ids.length!==count)return 'unknown';
  }
  const value=decodePropertyValue(raw,spec,choices,refs);
  if(spec.cardinality==='many'&&spec.choices){
    if(!value.length||new Set(value).size!==value.length)return 'unknown';
    if(value.includes('none'))return value.length===1?[]:'unknown';
  }
  if(value==='inherit')return null;
  if(spec.type==='checkbox'&&typeof value!=='boolean')return 'unknown';
  if(spec.type==='number'&&(!Number.isInteger(value)||value<1||value>6))return 'unknown';
  return value??null;
}

export function createFirstSlideResolver(inv,gateway,{schema,edges=[],authoredOnly=false}={}) {
  let index;
  const byTag=new Map([...inv.tags].map(([key,row])=>[entityId(row),key]));
  const parentsByTag=new Map();
  for(const [child,parent] of edges){
    if(!parentsByTag.has(child))parentsByTag.set(child,[]);
    parentsByTag.get(child).push(parent);
  }
  const typeCache=new Map();
  const types=id=>{
    if(!typeCache.has(id)){
      const pending=[id],seen=new Set(),keys=new Set();
      while(pending.length){
        const tag=pending.pop();
        if(seen.has(tag))continue;
        seen.add(tag);
        if(byTag.has(tag))keys.add(byTag.get(tag));
        pending.push(...(parentsByTag.get(tag)??[]));
      }
      typeCache.set(id,keys);
    }
    return typeCache.get(id);
  };
  const tags=node=>referenceIds(attr(node,'block/tags'));
  const kind=node=>{
    const keys=new Set(tags(node).flatMap(id=>[...types(id)]));
    return ['publication',...relevant,'design-profile','output-note','slide-background','block-background','logo']
      .find(key=>keys.has(key))??'block';
  };
  const parentOf=node=>{
    const parent=referenceIds(attr(node,'block/parent')??attr(node,'block/page'));
    return parent.length===1?parent[0]:null;
  };
  const specs=new Map((schema?.properties??[]).map(spec=>[spec.key,spec]));
  const raw=(node,key)=>{
    const property=inv.properties?.get(key);
    return attr(node,property?entityIdent(property):'plugin.property.logseq-lecturer/logseq_lecturer_'+key);
  };
  const keysFor=node=>authoredOnly?[]:['visibility',...(fields[kind(node)]??[])];
  const build=async()=>{
    const ids=[...new Set([...byTag.keys(),...parentsByTag.keys()])]
      .filter(id=>relevant.some(key=>types(id).has(key)));
    const tagged=await gateway.taggedNodes(ids);
    if(tagged.length>3000)return new Map();
    const entities=new Map(tagged.map(row=>[entityId(row),row]));
    let frontier=tagged;
    const requested=new Set(entities.keys());
    for(let depth=0;frontier.length&&depth<100;depth++){
      const missing=[...new Set(frontier.filter(row=>kind(row)!=='publication').map(parentOf))]
        .filter(id=>id!=null&&!requested.has(id));
      missing.forEach(id=>requested.add(id));
      if(requested.size>3000)return new Map();
      const found=await pullBatches(gateway,missing);
      for(const [id,row] of found)entities.set(id,row);
      frontier=[...found.values()];
    }
    const paths=new Map();
    const ancestry=(node,seen=new Set())=>{
      const id=entityId(node);
      if(id==null||seen.has(id)||seen.size>=100)return null;
      if(paths.has(id)){
        const cached=paths.get(id);
        return cached&&cached.path.length+seen.size<100?cached:null;
      }
      if(kind(node)==='publication')return {publication:id,path:[]};
      const next=entities.get(parentOf(node));
      if(!next)return null;
      seen.add(id);
      const parent=ancestry(next,seen);
      seen.delete(id);
      const result=parent?{publication:parent.publication,path:[...parent.path,attr(node,'block/order')]}:null;
      paths.set(id,result);
      return result;
    };
    const groups=new Map(),unplacedPages=new Set();
    for(const node of entities.values()){
      if(kind(node)==='publication')continue;
      const location=ancestry(node);
      if(!location){
        if(relevant.includes(kind(node)))for(const page of referenceIds(attr(node,'block/page')))unplacedPages.add(page);
        continue;
      }
      if(!groups.has(location.publication))groups.set(location.publication,[]);
      groups.get(location.publication).push([node,location.path]);
    }
    const profileIds=node=>authoredOnly?[]:referenceIds(raw(node,'design_profile'));
    const profiles=await pullBatches(gateway,[...new Set([...groups.keys()].flatMap(id=>profileIds(entities.get(id))))]);
    const refIds=new Set();
    for(const node of [...entities.values(),...profiles.values()]){
      for(const key of keysFor(node)){
        const spec=specs.get(key);
        if(spec)for(const id of propertyReferenceIds(raw(node,key),spec))refIds.add(id);
      }
    }
    if(refIds.size>3000)return new Map();
    const refs=await pullBatches(gateway,[...refIds]);
    const values=node=>Object.fromEntries(keysFor(node).map(key=>[key,readValue(raw(node,key),specs.get(key),inv.properties?.get(key),refs)]));
    const keyOf=node=>kind(node)==='publication'?entityId(node):entityUuid(node);
    const result=new Map();
    for(const [id,group] of groups){
      const root=entities.get(id);
      const page=referenceIds(attr(root,'block/page'))[0]??id;
      if(unplacedPages.has(page))continue;
      const ids=profileIds(root),profile=ids.length===1?profiles.get(ids[0]):null;
      const profileFields=kind(profile)==='design-profile'?values(profile):
        !authoredOnly&&raw(root,'design_profile')!=null?{chapter_start_mode:'unknown'}:{};
      const nodes=group.map(([node,path])=>{
        const local=values(node);
        if(local.visibility==null&&local.slide_type==='title')local.visibility='presentation';
        return {uuid:keyOf(node),path,parent:keyOf(entities.get(parentOf(node))),kind:kind(node),tagged:tags(node).length>0,fields:local};
      });
      const numbered=publicationReferences({uuid:id,fields:values(root)},nodes,profileFields);
      if(!numbered)continue;
      for(const [uuid,reference] of numbered.slides)result.set(uuid,{firstSlide:uuid===numbered.firstSlide,reference,publication:id});
      for(const [uuid,chapter] of numbered.chapters)result.set(uuid,{chapter,publication:id});
    }
    return result;
  };
  return async node=>{
    if(!['slide','chapter'].includes(kind(node)))return unknown();
    try{
      index??=build().catch(error=>{index=null;throw error;});
      return (await index).get(entityUuid(node))??unknown();
    }catch{return unknown();}
  };
}

export async function firstSlideContext(node,inv,gateway,options) {
  return createFirstSlideResolver(inv,gateway,options)(node);
}
