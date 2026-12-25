import {entityId} from './model.js';

/** Read sharing lasts for one data revision: native edits invalidate the
 * snapshot. Bounded read maps also support long scrolling sessions. In-flight promises also deduplicate slide/ancestor reads. */
export function outlineReadSnapshot(gateway) {
  const view=Object.create(gateway);
  const loaded = new Map();
  // blocks() and pull() both return full native rows. Share parents already
  // in the visible batch only within this data revision.
  view.rememberBlocks = nodes => {
    for (const node of nodes) {
      const id = entityId(node);
      if (!Number.isSafeInteger(id) || id <= 0) continue;
      if (loaded.size >= 1000) loaded.delete(loaded.keys().next().value);
      loaded.set(id,node);
    }
  };
  for(const name of ['pull','pullMany','taggedNodes']){
    const reads=new Map();
    view[name]=(...args)=>{
      if(name==='pull' && args.length===1 && loaded.has(args[0]))return Promise.resolve(loaded.get(args[0]));
      const key=JSON.stringify(args);
      if(!reads.has(key)){
        if(reads.size>=512)reads.delete(reads.keys().next().value);
        const pending=Promise.resolve().then(()=>gateway[name](...args)).catch(error=>{if(reads.get(key)===pending)reads.delete(key);throw error;});
        reads.set(key,pending);
      }
      return reads.get(key);
    };
  }
  return view;
}
/** Bound model work rather than flooding the iframe/host bridge. */
export async function mapOutlineModels(items,read,{concurrency=8}={}) {
  const results=new Array(items.length);let next=0;
  await Promise.all(Array.from({length:Math.min(concurrency,items.length)},async()=>{
    while(next<items.length){const index=next++;results[index]=await read(items[index]);}
  }));
  return results;
}

/** Slow slide ordering cannot occupy the ordinary-block lane. */
export class OutlineWorkQueue {
  constructor(){this.lanes=[{limit:8,active:0,pending:[]},{limit:2,active:0,pending:[]}];}
  run(read,slide=false){
    const lane=this.lanes[slide?1:0];
    return new Promise((resolve,reject)=>{lane.pending.push({read,resolve,reject});this.drain(lane);});
  }
  drain(lane){
    while(lane.active<lane.limit&&lane.pending.length){
      const job=lane.pending.shift();lane.active++;
      Promise.resolve().then(job.read).then(job.resolve,job.reject).finally(()=>{lane.active--;this.drain(lane);});
    }
  }
}
