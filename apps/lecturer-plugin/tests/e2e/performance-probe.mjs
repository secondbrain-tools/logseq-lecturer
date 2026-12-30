/** Wrap our own classes in the private test bundle. SDK/protocol is untouched. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {sha256} from './runtime.mjs';
export async function instrumentPerformance(config){
  const file=path.join(config.pluginDir,'dist/index.js'),original=await fs.readFile(file,'utf8');
  const marker="  try { load('src/main.js'); }";
  if(!original.includes(marker))throw new Error('Performance probe cannot locate the generated module loader');
  const probe=String.raw`
  const perf=globalThis.__lecturerPerf={records:[],origin:performance.timeOrigin};
  const epoch=()=>performance.timeOrigin+performance.now();
  perf.measure=(kind,fn)=>{const entry={kind,start:epoch()};perf.records.push(entry);try{return fn();}finally{entry.end=epoch();}};
  function observe(module,name,methods){
    const Class=load(module)[name];
    for(const method of methods){
      const original=Class.prototype[method];
      Class.prototype[method]=function(...args){
        const entry={kind:name+'.'+method,start:epoch()};
        if(name==='LogseqGateway'&&method==='read')entry.label=String(args[0]).split('(')[0];
        if(name==='AuthoringController'&&method==='notify'){
          entry.scope=args[1]?.plain?'ordinary':args[1]?'tagged':'unknown';
          entry.shapes=args[0]?.blocks?.map(row=>Object.keys(row).sort());
        }
        if(name==='OutlineControls'){entry.states=this.states?.size;entry.cache=this.modelCache?.size;entry.snapshotCached=Boolean(this.snapshot);}
        if(name==='StyleController'&&method==='inject')entry.cssBytes=String(args[0]).length;
        perf.records.push(entry);
        const done=value=>{entry.end=epoch();if(Array.isArray(value)&&['blocks','taggedNodes','allProperties'].includes(method))entry.rows=value.length;if(method==='inventory'&&value){entry.inventory={tags:value.tags.size,properties:value.properties.size,choices:value.choices.size};const model=load('src/model.js');entry.schemaMismatches=(args[0]??this.schema).properties.filter(p=>{const e=value.properties.get(p.key);return e&&(model.propertyType(e)!==p.type||model.propertyCardinality(e)!==p.cardinality);}).map(p=>p.key);}return value;};
        const fail=error=>{entry.end=epoch();entry.error=error.message;throw error;};
        try{const value=Reflect.apply(original,this,args);return value&&typeof value.then==='function'?value.then(done,fail):done(value);}catch(error){return fail(error);}
      };
    }
  }
  observe('src/api.js','LogseqGateway',['read','blocks','allProperties','taggedNodes','pull','pullMany','parentEdges']);
  observe('src/installer.js','SchemaInstaller',['inventory']);
  observe('src/outline-controls.js','OutlineControls',['readSnapshot','refresh','render','mount','flushCommits']);
  observe('src/style-engine.js','StyleController',['refresh','inject']);
  observe('src/authoring-controller.js','AuthoringController',['prime','flush','notify']);
`;
  const cssCall='const css = compileCss(nodes, this.schema, this.styles, this.settings());';
  if(!original.includes(cssCall))throw new Error('Performance probe cannot locate CSS compilation');
  const instrumented=original.replace(marker,probe+'\n'+marker).replace(cssCall,"const css = globalThis.__lecturerPerf.measure('compileCss',()=>compileCss(nodes, this.schema, this.styles, this.settings()));");await fs.writeFile(file,instrumented);
  return {privateBundleOnly:true,originalSha256:sha256(original),instrumentedSha256:sha256(instrumented),sdkUnchanged:true};
}
export function summarizePhase(records,start,end){
  const relevant=records.filter(r=>r.start>=start&&r.start<=end),groups={};
  for(const r of relevant){
    const key=r.kind==='LogseqGateway.read'?r.kind+':'+r.label:r.kind;
    const group=groups[key]??={calls:0,totalMs:0,maxMs:0,errors:0};
    const ms=(r.end??end)-r.start;group.calls++;group.totalMs+=ms;group.maxMs=Math.max(group.maxMs,ms);if(r.error)group.errors++;
  }
  for(const group of Object.values(groups)){group.totalMs=Math.round(group.totalMs);group.maxMs=Math.round(group.maxMs);}
  return groups;
}
