import {entityId, entityUuid} from './model.js';

const endpoint = 'http://127.0.0.1:12316/lecturer/v2/';
const marker = '[?e :db/ident :logseq.kv/local-graph-uuid]';
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const fields = new Set(['updatedAt','createdAt','classPropertyIdents','parent','txId','id',
  'positionedProperties','refsCount','rawTitle','uuid','order','title','page','hasChildren?']);
const encoder = new TextEncoder();
const hex = bytes => Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2,'0')).join('');

function simple(b) {
  return Object.keys(b).every(k => fields.has(k)) && b.refsCount === 0 &&
    b.classPropertyIdents?.length === 0 && !Object.keys(b.positionedProperties ?? {}).length &&
    typeof b.title === 'string' && b.rawTitle === b.title && !/[[#@]|\(\(|\{\{|logseq:\/\//i.test(b.title);
}

export function pairedEdit(sdk, send) {
  let epoch = 0, graphRead;
  function reset() {
    epoch++;
    graphRead = undefined;
  }
  async function graphId() {
    const rows = await sdk.DB.datascriptQuery('[:find (pull ?e [*]) :where ' + marker + ']');
    const graph = rows?.[0]?.[0]?.[':kv/value'];
    return rows?.length === 1 && uuid.test(graph) ? graph : null;
  }
  async function deliver(event, hint) {
    const blocks = event?.blocks;
    if (!Array.isArray(blocks) || !blocks.length || blocks.length > 32 ||
        event.txData?.length || event.deletedBlockUuids?.length || !sdk.FileStorage) return false;
    const generation = epoch;
    const nonce = hex(crypto.getRandomValues(new Uint8Array(16)));
    const options = {mode:'cors', credentials:'omit', redirect:'error', referrerPolicy:'no-referrer',
      signal:AbortSignal.timeout(1500)};
    const response = await send(endpoint + 'offer?nonce=' + nonce, options);
    if (response.status !== 200 || generation !== epoch) return false;
    const {name,ticket,ids,proof} = await response.json();
    if (typeof name !== 'string' || !/^preview-[0-9a-f]{32}$/.test(name) || !/^[0-9a-f]{32}$/.test(ticket) ||
        !Array.isArray(ids) || ids.length > 10000) return false;
    const [secret,graph] = await Promise.all([sdk.FileStorage.getItem(name), graphRead ??= graphId()]);
    if (!graph || typeof secret !== 'string' || !/^[0-9a-f]{64}$/.test(secret)) return false;
    const key = await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
    const sign = async text => hex(await crypto.subtle.sign('HMAC', key, encoder.encode(text)));
    const prefix = nonce + ':' + ticket + ':' + graph;
    if (proof !== await sign('offer:' + prefix + ':' + ids.join(','))) return false;
    const tracked = async (id,kind='block') => Number.isSafeInteger(id) && ids.includes(await sign(kind + ':' + prefix + ':' + id));
    async function submit(edit) {
      const payload = JSON.stringify({ticket,graph,hint,...edit});
      const body = await sign('edit:' + payload) + '\n' + payload;
      if (generation !== epoch || options.signal.aborted || encoder.encode(body).length > 128*1024) return false;
      return (await send(endpoint + 'edit', {...options,method:'POST',body})).status === 204;
    }
    if ((await Promise.all(blocks.map(b=>tracked(entityId(b),'schema')))).some(Boolean))
      return submit({schema:true});
    if (blocks.length > 2) return false;
    // Logseq reports the parent alongside an insertion. Never project two
    // unrelated changes, or forward any expanded SDK relationship.
    const child = blocks.length === 1 ? blocks[0] :
      blocks.find(b => blocks.some(p => p !== b && entityId(p) === entityId(b.parent)));
    if (!child || !uuid.test(entityUuid(child))) return false;
    const id = entityId(child), parent = entityId(child.parent), page = entityId(child.page);
    const known = await tracked(id);
    if (!await tracked(parent) || (blocks.length === 2 && known)) return false;
    let edit;
    if (known && simple(child)) {
      edit = {text:{id,uuid:child.uuid,title:child.title,parent,page,order:child.order,updated:child.updatedAt}};
    } else {
      // Logseq creates a slide with two writes. Let an immediate addBlockTag
      // settle before reading the inserted row. Text edits never wait here.
      if (!known) await new Promise(resolve=>setTimeout(resolve,150));
      if (generation !== epoch) return false;
      const term = '[?e :block/uuid #uuid "' + entityUuid(child) + '"]';
      const rows = (await sdk.DB.datascriptQuery('[:find (pull ?e [*]) :where (or ' +
        marker + ' ' + term + ')]')).map(([row])=>row);
      const row = rows.find(r => r.uuid === entityUuid(child));
      if (rows.length !== 2 || !rows.some(r => r[':kv/value'] === graph) ||
          row?.id !== id || row.parent?.id !== parent || row.page?.id !== page) return false;
      edit = {row};
    }
    return submit(edit);
  }
  return {async deliver(event,hint) {
    try {
      return await deliver(event,hint);
    } catch {
      graphRead = undefined;
      return false;
    }
  },reset};
}
