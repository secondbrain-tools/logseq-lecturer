import {attr, entityId, entityUuid, referenceIds} from './model.js';

// The initial tag snapshot already contains full native rows. Keep only a
// complete, bounded result. A subset can never establish Slide order.
export function taggedBaseline(graph, tags, nodes) {
  if (!nodes.length || nodes.length > 1000) return null;
  const byId = new Map(), byUuid = new Map(), coverage = new Set(tags);
  for (const node of nodes) {
    const id = entityId(node), uuid = entityUuid(node);
    if (!Number.isSafeInteger(id) || !uuid || byId.has(id) || byUuid.has(uuid) ||
        !referenceIds(attr(node, 'block/tags')).some(tag => coverage.has(tag))) return null;
    byId.set(id, node);
    byUuid.set(uuid, node);
  }
  return { graph, byId, byUuid, coverage };
}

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
      const seed = view.baseline;
      if (seed && args.length === 1) {
        const [ids] = args;
        if (name === 'pull' && seed.byId.has(ids)) return Promise.resolve(seed.byId.get(ids));
        if (name === 'pullMany' && ids.every(id => seed.byId.has(id)))
          return Promise.resolve(ids.map(id => seed.byId.get(id)));
        if (name === 'taggedNodes' && ids.every(id => seed.coverage.has(id))) {
          const included = new Set(ids);
          return Promise.resolve([...seed.byId.values()].filter(row =>
            referenceIds(attr(row, 'block/tags')).some(id => included.has(id))));
        }
      }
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

// Keep the actual data dependencies of a model, including unsuccessful lookups
// and ancestors of blocks without controls. Shared reads still use one snapshot.
export function trackOutlineReads(reads, dependencies, parents = dependencies) {
  const tracked = Object.create(reads);
  tracked.pull = (id, ...args) => {
    parents.add(id);
    return reads.pull(id, ...args);
  };
  tracked.pullMany = (ids, ...args) => {
    for (const id of ids) dependencies.add(id);
    return reads.pullMany(ids, ...args);
  };
  tracked.taggedNodes = async (...args) => {
    const rows = await reads.taggedNodes(...args);
    for (const row of rows) dependencies.add(entityId(row));
    return rows;
  };
  return tracked;
}
