/** Defaults follow observed tag additions, never arbitrary edits or rendering.
 * DB graphs may publish changed blocks without transaction datoms. Establish a
 * read-only baseline once per graph, then reread only the changed identities.
 */
import {attr,entityId,entityIdent,entityUuid,referenceIds} from './model.js';
import {eventEdits,syncNativeType,nativeTypeKey} from './native-type.js';
import {initializeDefaults} from './authoring-defaults.js';
import {tagKeyClosure} from './style-engine.js';
import {familyState} from './tag-selector.js';
import {unchangedTags} from './refresh-scope.js';
import {authoringSnapshot,snapshotEdit,changedSnapshotIds} from './authoring-changes.js';
export class AuthoringController {
  constructor({gateway,installer,schema,getRuntime,enabled=()=>true,onMessage=()=>{},onComplete=()=>{},getDefaultSettings=()=>({}),onTagged=()=>{},beginBaseline=()=>null}) {
    Object.assign(this,{gateway,installer,schema,getRuntime,enabled,onMessage,onComplete,getDefaultSettings,onTagged,beginBaseline});
    this.pending=new Map();this.running=false;this.timer=null;this.disposed=false;this.generation=0;this.activeIds=new Set();
    this.assignedTags=new Map();
    this.snapshots=new Map();this.baselineGraph=null;this.priming=null;this.snapshotNotice=false;this.refreshAfterBusy=false;
  }
  async prime() {
    if(this.disposed||!this.enabled()||this.installer.busy)return false;
    if(this.priming)return this.priming;
    const generation=this.generation;
    const work=(async()=>{
      const graph=await this.gateway.graphToken();
      if(this.baselineGraph===graph)return true;
      const inv=await this.getRuntime(),known=new Map([...inv.tags].map(([key,e])=>[entityId(e),key]));
      const edges=known.size?await this.gateway.parentEdges():[];
      const candidates=[...new Set([...known.keys(),...edges.flat()])].filter(id=>tagKeyClosure([id],known,edges).length);
      const definitions=new Set([...inv.tags.values(),...inv.properties.values(),...inv.choices.values()].map(entityId));
      const publish=this.beginBaseline();
      const nodes=candidates.length?await this.gateway.taggedNodes(candidates):[],baseline=new Map();
      for(const node of nodes){const snap=authoringSnapshot(node,inv);if(snap&&!entityIdent(node)&&!definitions.has(snap.id))baseline.set(snap.id,snap);}
      if(this.disposed||!this.enabled()||generation!==this.generation||graph!==await this.gateway.graphToken())return false;
      this.snapshots=baseline;this.baselineGraph=graph;
      this.typeIdent=entityIdent(inv.properties.get('block_type'));
      publish?.(graph,candidates,nodes);
      this.onMessage(`Start-value tracking ready: ${baseline.size} existing Lecturer node(s) recorded read-only. New tag changes are tracked; existing empty fields are not backfilled.`);
      return true;
    })();
    this.priming=work;
    try{return await work;}finally{if(this.priming===work)this.priming=null;}
  }
  // The explicit action already owns Start values for this verified addition.
  // Keep the notification queued so other edits on this node are still observed.
  acknowledgeTag(node,tag,graph) {
    if(this.disposed||!this.enabled())return;
    this.assignedTags.set(entityId(node),{uuid:entityUuid(node),tag:entityId(tag),graph});
  }
  enqueue(id,next) {
    if(this.activeIds.has(id))return; // exclude our own writes, not all DB writes
    const old=this.pending.get(id);
    this.pending.set(id,old?{id,tags:old.tags||next.tags,type:old.type||next.type,snapshot:old.snapshot||next.snapshot,
      addedTags:[...new Set([...(old.addedTags??[]),...(next.addedTags??[])])]}:next);
  }
  notify(event,scope) {
    if(this.disposed||!this.enabled())return;
    // A complete untagged post-image cannot add a tag or request a type.
    // Previously tracked tags/types and in-flight work still need read-back.
    if(scope && (this.baselineGraph || (this.priming && scope.plain)) && !this.installer.busy){
      const blocks=scope.rows.filter(row=>{
        const before=this.snapshots.get(row.id);
        if(this.activeIds.has(row.id)||this.pending.has(row.id))return true;
        if(scope.nativeView && before?.uuid===row.uuid && !before.type.length &&
            before.tags.length===1 && before.tags[0]===row.tags?.[0]?.id)return false;
        if(scope.tagged?.has(row.uuid))return !unchangedTags(row,before,scope.rows.length>scope.tagged.size?this.typeIdent:null);
        return before && (before.uuid!==row.uuid || before.tags.length || before.type.length);
      });
      if(!blocks.length)return;
      event={...event,blocks};
    }
    // Queuing while another Lecturer operation is busy is safe: no writes are
    // made until exclusive processing. Dropping these events loses page tags.
    // main.js cannot schedule its normal refresh during exclusive operations.
    if(this.installer.busy)this.refreshAfterBusy=true;
    for(const [id,next] of eventEdits(event)){
      if(next.removedTags.includes(this.assignedTags.get(id)?.tag))this.assignedTags.delete(id);
      this.enqueue(id,next);
    }
    const ids=changedSnapshotIds(event);
    if(ids.length&&!this.snapshotNotice){this.snapshotNotice=true;this.onMessage('DB changed-node events detected without transaction datoms; using stored tag snapshots for start values and type controls.');}
    for(const id of ids)this.enqueue(id,{id,tags:false,type:false,addedTags:[],snapshot:true});
    const deleted=new Set(event?.deletedBlockUuids??event?.['deleted-block-uuids']??[]);
    if(deleted.size){
      for(const [id,s]of this.snapshots)if(deleted.has(s.uuid)){this.snapshots.delete(id);this.pending.delete(id);}
      for(const [id,s]of this.assignedTags)if(deleted.has(s.uuid))this.assignedTags.delete(id);
    }
    this.schedule();
  }
  schedule(){if(!this.pending.size||this.timer||this.disposed)return;this.timer=setTimeout(()=>{this.timer=null;void this.flush();},180);}
  invalidate(){this.refreshAfterBusy=false;this.generation++;this.pending.clear();this.assignedTags.clear();this.snapshots.clear();this.typeIdent=null;this.baselineGraph=null;this.priming=null;clearTimeout(this.timer);this.timer=null;}
  async flush() {
    if(!this.enabled()){this.pending.clear();return;}
    if(this.disposed||this.running||!this.pending.size)return;
    if(this.installer.busy){this.schedule();return;}
    this.running=true;const generation=this.generation;
    try {
      const inv=await this.getRuntime();
      if(!inv.properties.has('block_type')||!inv.properties.has('date_mode')){this.pending.clear();return;}
      const known=new Map([...inv.tags].map(([k,e])=>[entityId(e),k]));
      let edges, refresh=false;
      const selector=this.schema.selectors.find(s=>s.nativeProperty==='block_type');
      const definitions=new Set([...inv.tags.values(),...inv.properties.values(),...inv.choices.values()].map(entityId));
      // A delayed initial read must not reinterpret existing tagged pages as new.
      // Datom-backed events do not need the baseline; they already prove the edit.
      if([...this.pending.values()].some(e=>e.snapshot)&&!this.baselineGraph){
        await this.prime();
        if(!this.baselineGraph)throw new Error('Cannot establish a read-only baseline. Use Apply missing start values for the selected node.');
      }
      while(this.pending.size&&!this.disposed&&generation===this.generation) {
        if(this.installer.busy)break;
        const [id,queued]=this.pending.entries().next().value;this.pending.delete(id);
        this.activeIds.add(id);
        try {
          await this.installer.exclusive(async()=>{
            const session=await this.installer.session(),node=await this.gateway.pull(id);
            if(!node){this.snapshots.delete(id);this.assignedTags.delete(id);return;}
            if(entityIdent(node)||definitions.has(id))return;
            if(generation!==this.generation)return;
            const uuid=entityUuid(node);if(!uuid)return;
            let edit=queued;
            if(queued.snapshot){
              if(this.baselineGraph!==session.token)throw new Error('Graph changed before processing snapshot event. No defaults applied.');
              const delta=snapshotEdit(this.snapshots.get(id),authoringSnapshot(node,inv));
              edit={id,tags:queued.tags||delta.tags,type:queued.type||delta.type,
                addedTags:[...new Set([...queued.addedTags,...delta.addedTags])]};
            }
            const snapshot=authoringSnapshot(node,inv);if(snapshot)this.snapshots.set(id,snapshot);
            const assigned=this.assignedTags.get(id);
            if(assigned){
              if(assigned.graph!==session.token||assigned.uuid!==uuid||!snapshot?.tags.includes(assigned.tag)){
                this.assignedTags.delete(id);
              }else{
                // Snapshot and datom notifications can arrive in separate batches.
                edit.addedTags=edit.addedTags.filter(tag=>tag!==assigned.tag);
              }
            }
            // The incoming DB event already scheduled an outline and style refresh.
            // No tag/type work means no writes to read back and no second refresh.
            if(!edit.tags&&!edit.type&&!edit.addedTags.length)return;
            refresh=true;
            edges??=await this.gateway.parentEdges();
            if(generation!==this.generation)return;
            const present=referenceIds(attr(node,'block/tags'));
            const added=tagKeyClosure(edit.addedTags.filter(id=>present.includes(id)),known,edges);
            if(added.length){
              this.onTagged({uuid,graph:session.token,tagKeys:added});
              const changed=await initializeDefaults(this.gateway,session,uuid,this.schema,inv,added,this.onMessage,{overrides:await this.getDefaultSettings(session.token)});
              this.onMessage(`Start values checked for ${uuid}: ${changed.length} missing field(s) initialized; existing values preserved.`);
            }
            if(edit.type&&edit.tags){
              const current=await this.gateway.block(uuid),state=familyState(current,this.schema,selector,inv),requested=nativeTypeKey(current,this.schema,selector,inv);
              if(requested&&state.key&&requested!==state.key)throw new Error('Tags and Block type changed together and disagree. Resolve in Lecturer; no type was chosen automatically.');
            }
            if(edit.type)await syncNativeType(this.gateway,session,uuid,this.schema,selector,inv,{direction:'request'});
            else if(edit.tags&&tagKeyClosure(referenceIds(attr(node,'block/tags')),known,edges).includes('block'))await syncNativeType(this.gateway,session,uuid,this.schema,selector,inv);
            // Reflect our own writes so the next title/value edit is not mistaken
            // for another native type request or another newly added tag.
            await session.check();
            const after=await this.gateway.block(uuid),fresh=after&&authoringSnapshot(after,inv);
            if(fresh&&generation===this.generation)this.snapshots.set(id,fresh);
          });
        }catch(error){this.onMessage(`Native authoring control stopped for entity ${id}: ${error.message}`);}
        finally{this.activeIds.delete(id);}
      }
      if(generation===this.generation&&(refresh||this.refreshAfterBusy)){
        this.refreshAfterBusy=false;
        this.onComplete();
      }
    }catch(error){if(generation===this.generation){this.pending.clear();this.onMessage(`Native authoring controls paused: ${error.message}`);}}
    finally{this.running=false;this.schedule();}
  }
  dispose(){this.disposed=true;this.invalidate();}
}
