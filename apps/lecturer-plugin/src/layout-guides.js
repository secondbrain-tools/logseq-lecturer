/** Read-only DOM guides; the outline retains its normal reading order. */
import {OUTLINE_HOST as HOST,isReferenceSurface} from './outline-host.js';
const modes={columns:'Column',rows:'Row','split-x':'Column','split-y':'Row',stack:'Layer','centered-stack':'Layer'};
export function layoutCellLabels(values,index,total) {
  const labels=[],shared=values.layout_common;
  for(const [scope,mode]of [['Presentation',values.slide_layout??shared],['Document',values.document_layout??shared]])if(modes[mode])labels.push(`${scope} · ${modes[mode]} ${index+1} of ${total}`);
  return labels;
}
export class LayoutGuides {
  constructor(doc){this.doc=doc;this.badges=new Map();}
  refresh(states,{enabled=true,showLabels=true}={}){
    if(!enabled){this.clear();return;}
    const desired=new Map(),list=[...states],byHost=new Map(list.map(s=>[s.host,s]));
    for(const state of list){
      if(!state.host.isConnected)continue;
      // Most nodes cannot contribute a layout badge. Avoid walking every
      // nested subtree once for each of its ancestors.
      if(!layoutCellLabels(state.model.values,0,1).length)continue;
      const children=[...state.host.querySelectorAll(HOST)].filter(child=>child.parentElement?.closest(HOST)===state.host&&!isReferenceSurface(child)&&!child.closest('[contenteditable=true]'));
      for(const scope of ['Presentation','Document']){
        const eligible=children.filter(child=>{const m=byHost.get(child)?.model,v=m?.values.visibility;return !child.hidden&&!m?.types.includes('output-note')&&v!=='hidden'&&v!==(scope==='Presentation'?'document':'presentation');});
        for(const [i,child]of eligible.entries()){
          const labels=layoutCellLabels(state.model.values,i,eligible.length).filter(label=>label.startsWith(scope));
          if(labels.length)desired.set(child,[desired.get(child),...labels].filter(Boolean).join(' · '));
        }
      }
    }
    for(const [host,badge]of this.badges)if(!desired.has(host)){badge.remove();host.classList.remove('ll-layout-cell');this.badges.delete(host);}
    for(const [host,label]of desired){
      if(!host.classList.contains('ll-layout-cell'))host.classList.add('ll-layout-cell');let badge=this.badges.get(host);
      if(!badge||!host.contains(badge)){badge=this.doc.createElement('span');badge.className='ll-layout-guide';badge.contentEditable='false';host.prepend(badge);this.badges.set(host,badge);}
      if(badge.textContent!==label)badge.textContent=label;
      if(badge.hidden===showLabels)badge.hidden=!showLabels;
    }
  }
  clear(){for(const [host,badge]of this.badges){badge.remove();host.classList.remove('ll-layout-cell');}this.badges.clear();}
}
