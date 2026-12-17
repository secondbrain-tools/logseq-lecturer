import {chapterStartPositions} from './chapter-start-reference.js';

/** Compare native order paths (root-to-node lists of block/order keys). */
export function compareOrderPaths(a,b){
  for(let i=0;i<Math.min(a.length,b.length);i++)if(a[i]!==b[i])return a[i]<b[i]?-1:1;
  return a.length-b.length;
}
export const formatSlideReference=n=>'S'+n;

/** Number complete normalized outline facts for one Lecture. */
export function publicationReferences(root,nodes,profile={}){
  if(nodes.some(node=>!node.uuid||!Array.isArray(node.path)||!node.path.length||
      node.path.some(key=>typeof key!=='string'||!key)))return null;
  const ordered=[...nodes].sort((a,b)=>compareOrderPaths(a.path,b.path));
  const seen=new Map([[root.uuid,[]]]);
  for(const [index,node] of ordered.entries()){
    const parent=seen.get(node.parent);
    if(!parent||seen.has(node.uuid)||compareOrderPaths(parent,node.path.slice(0,-1))!==0||
        (index&&compareOrderPaths(ordered[index-1].path,node.path)===0))return null;
    seen.set(node.uuid,node.path);
  }
  const chapters=chapterStartPositions(root,ordered,profile);
  const slides=new Map();
  let firstSlide=null,position=0;
  for(const node of ordered){
    const chapter=chapters.get(node.uuid);
    if(chapter?.state==='established')chapter.reference=++position;
    if(node.kind==='slide'){
      firstSlide??=node.uuid;
      slides.set(node.uuid,++position);
    }
  }
  return {slides,chapters,firstSlide};
}
