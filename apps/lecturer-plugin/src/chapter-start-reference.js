/** Graph-only eligibility. Inputs use null for absence and "unknown" for unreadable values.
 * Retired chapter overview values take no part in presence (refine-content-ribbons). */

const NO=0, MAYBE=1, YES=2;
const truth=value=>value==='unknown'?MAYBE:value?YES:NO;
const permits=value=>truth(value==='unknown'?value:value==null||['presentation','both','show'].includes(value));
const includes=(mode,list)=>truth(mode==='unknown'?mode:mode==='both'||mode===list);
const lists=['roadmap','chapter-contents'];

function chapterMode(local,defaults){
  if(local.chapter_start_mode!=null)return local.chapter_start_mode;
  return defaults.find(value=>value!=null);
}

export function chapterStartPositions(root,nodes,profile){
  const outputs=root.fields.outputs;
  const enabled=truth(outputs==='unknown'?outputs:outputs==null||outputs.includes('presentation'));
  const context=new Map([[root.uuid,{visible:Math.min(enabled,permits(root.fields.visibility)),structure:'publication'}]]);
  const chapters=new Map(),conditions=new Map();
  for(const node of nodes){
    const parent=context.get(node.parent);
    const fields=node.fields;
    const inNote=parent.inNote||node.kind==='output-note';
    const loose=node.kind==='block'&&!node.tagged&&!inNote&&['publication','chapter'].includes(parent.structure);
    const removed=loose||['block-background','slide-background','logo'].includes(node.kind);
    const localVisibility=Math.min(permits(fields.visibility),
      node.kind==='contents'?permits(fields.contents_outputs):YES,
      inNote||removed?NO:YES);
    const visible=Math.min(parent.visible,localVisibility);
    // Compare descendant eligibility conditional on the containing Chapter
    // being visible. The last uncertain ancestor represents that whole chain.
    const withinChapter=Math.min(parent.withinChapter??YES,localVisibility);
    const previous=parent.condition??null;
    const condition=localVisibility===MAYBE?node.uuid:previous;
    if(localVisibility===MAYBE)conditions.set(node.uuid,previous);
    const structural=['chapter','slide'].includes(node.kind);
    const newChapter=node.kind==='chapter';
    const owner=newChapter?node.uuid:parent.owner;
    const placement=fields.presentation_contents_mode;
    const structure=structural?node.kind:node.kind==='contents'&&placement!=null?'slide':parent.structure;
    context.set(node.uuid,{visible,inNote,owner,structure,
      withinChapter:newChapter?YES:withinChapter,condition:newChapter?null:condition});
    if(newChapter)chapters.set(owner,{node,visible,members:[],suppression:[NO,NO],matching:[new Set(),new Set()]});
    const chapter=chapters.get(owner);
    if(!chapter||withinChapter===NO)continue;
    if(node.kind==='slide'){
      const included=fields.include_in_toc==null?YES:truth(fields.include_in_toc);
      chapter.members.push({condition,eligibility:[withinChapter,Math.min(withinChapter,included)]});
    }
    if(node.kind==='contents'){
      const legacy=fields.contents_scope;
      const validDepth=fields.presentation_contents_depth==='unknown'?MAYBE:YES;
      const supplied=placement==null
        ? [NO,Math.min(truth(legacy==='unknown'?legacy:legacy==='chapter'),validDepth)]
        : lists.map(list=>includes(placement,list));
      supplied.forEach((value,i)=>{
        chapter.suppression[i]=Math.max(chapter.suppression[i],Math.min(withinChapter,value));
        if(value===YES)chapter.matching[i].add(condition);
      });
    }
  }
  const suppressed=(condition,matching)=>{
    for(let current=condition;;current=conditions.get(current)){
      if(matching.has(current))return true;
      if(current===null)return false;
    }
  };
  return new Map([...chapters].map(([uuid,{node,visible,members,suppression,matching}])=>{
    const mode=chapterMode(node.fields,[root.fields.chapter_start_mode,profile?.chapter_start_mode]);
    const remaining=Math.max(...lists.map((list,i)=>{
      let membership=NO;
      for(const {condition,eligibility} of members){
        if(!suppressed(condition,matching[i]))membership=Math.max(membership,eligibility[i]);
      }
      return Math.min(visible,includes(mode,list),membership,YES-suppression[i]);
    }));
    if(remaining===YES)return [uuid,{state:'established'}];
    if(remaining===NO)return [uuid,{state:'absent'}];
    const reason=mode==='unknown'?'Chapter-start mode or Design profile':
      visible===MAYBE?'Lecture outputs or Chapter Visibility':'Slide eligibility or placed Contents';
    return [uuid,{state:'unresolved',reason}];
  }));
}
