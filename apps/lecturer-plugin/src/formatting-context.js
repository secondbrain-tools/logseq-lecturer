/** Derived editing scope, never native tag membership. All host reads are injected. */
import {attr,entityId,entityIdent,referenceIds,inheritedPropertyKeys} from './model.js';
export function formattingTypes(node,inv,edges=[]) {
  const known=new Map([...inv.tags].map(([key,e])=>[entityId(e),key]));
  const seen=new Set(),pending=[...referenceIds(attr(node,'block/tags'))],types=[];
  while(pending.length){const id=pending.pop();if(seen.has(id))continue;seen.add(id);if(known.has(id))types.push(known.get(id));for(const [child,parent]of edges)if(child===id)pending.push(parent);}
  return types;
}
/** Content classification is independent of native Block schema membership.
 * Keep conditional fields in the set so drafts can disclose their dependants;
 * fieldIsRelevant still governs their current activation. */
export function contextualFieldKeys(schema,values={}) {
  const content=new Set(values.$content??[]),available=new Set(inheritedPropertyKeys(schema,['block']));
  const media=['image','video','diagram'].some(kind=>content.has(kind));
  const figure=['image','diagram','table'].some(kind=>content.has(kind));
  const code=new Set(['code_line_numbers','code_highlights','code_width','code_max_height','code_break_lines']);
  return schema.properties.filter(p=>available.has(p.key)&&!p.deprecated&&(
    content.has('code')&&code.has(p.key)||
    media&&/^(?:(?:presentation_|document_)?media_)/.test(p.key)||
    (content.has('image')||content.has('diagram'))&&p.key==='lightbox'||
    content.has('video')&&p.key==='video_loop'||
    content.has('diagram')&&p.key.startsWith('drawio_')||
    figure&&['figure_caption','presentation_figure_caption','document_figure_caption','figure_label','figure_reference'].includes(p.key)
  )).map(p=>p.key);
}
export function formattingAncestor(types){
  if(types.includes('publication'))return 'boundary';
  if(types.includes('slide'))return types.some(t=>['chapter','configuration','source','source-contributor'].includes(t))?'boundary':'slide';
  return types.some(t=>['chapter','configuration','source','source-contributor'].includes(t))?'boundary':'container';
}
export async function resolveFormattingContext(node,inv,edges,reads,{maxDepth=128}={}) {
  const unavailable=reason=>({kind:'unavailable',reason});
  if(!node||entityIdent(node)||attr(node,'block/link'))return unavailable('unsupported-node');
  const visited=new Set([entityId(node)]);let current=node;
  try{
    for(let depth=0;depth<maxDepth;depth++){
      const raw=attr(current,'block/parent'),items=Array.isArray(raw)?raw:raw==null?[]:[raw];
      const ids=referenceIds(raw);
      if(items.length!==1||ids.length!==1)return unavailable('parent-unavailable');
      const id=ids[0];if(visited.has(id))return unavailable('parent-cycle');visited.add(id);
      current=await reads.pull(id);
      if(!current||entityId(current)!==id||entityIdent(current)||attr(current,'block/link'))return unavailable('parent-unavailable');
      const role=formattingAncestor(formattingTypes(current,inv,edges));
      if(role==='boundary')return unavailable('structural-boundary');
      if(role==='slide')return {kind:'contextual',slideId:id};
    }
    return unavailable('depth-limit');
  }catch(error){return {...unavailable('parent-read-failed'),error};}
}
