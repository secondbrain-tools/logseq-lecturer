import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..'),plugin=path.join(root,'apps/lecturer-plugin');
export function scan(file,source,base=plugin){
 const ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS),edges=[],errors=[];
 const presentation=new Set(['ribbon-model.js','ribbon-linking.js','ribbon.js','field-ui.js','compact-values.js','additional-fields.js','formatting-presentation.js','setup-status.js']);
 const core=new Set(['browser-fields.js','browser-layout.js','browser-controller.js','structure-actions.js','refresh-scope.js','model.js','conditions.js','sha1.js','authoring-contract.js','source-record-contract.js','formatting-context.js','artifact-list.js','ribbon-saves.js','slide-reference.js','chapter-start-reference.js','contents-settings.js','date-format.js']);
 function visit(n){
  if (core.has(path.basename(file)) && path.basename(file).startsWith('browser-') &&
      ts.isIdentifier(n) && ['document','window','Reveal','LecturerBrowserView','fetch','process','logseq'].includes(n.text))
    errors.push('core-outward: '+n.text);
  let spec=n.moduleSpecifier?.text;
  if(ts.isCallExpression(n)&&(n.expression.kind===ts.SyntaxKind.ImportKeyword||n.expression.getText(ast)==='require')&&ts.isStringLiteral(n.arguments[0]))spec=n.arguments[0].text;
  if(spec){
   const target=ts.resolveModuleName(spec,file,{allowJs:true,moduleResolution:ts.ModuleResolutionKind.Bundler},ts.sys).resolvedModule?.resolvedFileName;
   if(!target||!path.resolve(target).startsWith(base+path.sep))errors.push(`cross-application/unresolved: ${spec}`);
   else{edges.push(target);if(presentation.has(path.basename(file))&&!presentation.has(path.basename(target))&&!core.has(path.basename(target)))errors.push(`presentation-outward: ${spec}`);if(core.has(path.basename(file))&&!core.has(path.basename(target)))errors.push(`core-outward: ${spec}`);}
  }
  ts.forEachChild(n,visit);
 }
 visit(ast);return {edges,errors};
}
if(process.argv[1]===import.meta.filename){
 const files=['src','config'].flatMap(dir=>fs.readdirSync(path.join(plugin,dir),{recursive:true}).filter(f=>f.endsWith('.js')).map(f=>path.join(plugin,dir,f)));
 if(files.length<40)throw Error('Incomplete production graph');
 for(const f of files){const {errors}=scan(f,fs.readFileSync(f,'utf8'));if(errors.length)throw Error(`${f}: ${errors.join(', ')}`);}
 const runtime=path.join(root,'apps/lecturer-app/app/renderer/resources/runtime');
 const order=['browser-layout.js','browser-controller.js','browser-view.js','native-runtime.js'];
 const injection=fs.readFileSync(path.resolve(runtime,'../../runtime.py'),'utf8').split('def stage_runtime_html').at(-1);
 let last=-1;
 for(const name of order){
  const file=path.join(runtime,name), index=injection.indexOf(`'${name}'`);
  if(index<=last)throw Error('Missing or unordered runtime: '+name);
  last=index;
  const {errors}=scan(file,fs.readFileSync(file,'utf8'),runtime);
  if(errors.length)throw Error(name+': '+errors.join(', '));
 }
 for(const source of ["import {mount as run} from './browser-view.js'","export * from './browser-view.js'",
    "import('./browser-view.js')","globalThis.LecturerBrowserView.mount()", "const d=document"]){
  if(!scan(path.join(runtime,'browser-layout.js'),source,runtime).errors.some(e=>e.startsWith('core-outward')))
    throw Error('Browser dependency negative control failed: '+source);
 }
 const refresh=path.join(plugin,'src/refresh-scope.js');
 if(!files.includes(refresh))throw Error('Missing Edit lecture scope decision');
 for(const statement of ["export * from './api.js'","import('./main.js')","import './outline-controls.js'"]){
  if(!scan(refresh,statement).errors.some(e=>e.startsWith('core-outward')))throw Error('Refresh scope negative control failed: '+statement);
 }
 const modelFixture=path.join(plugin,'src/ribbon-model.js');
 for(const statement of ["import './api.js'","export * from './main.js'","import('./outline-controls.js')"]){if(!scan(modelFixture,statement).errors.some(e=>e.startsWith('presentation-outward')))throw Error('Presentation negative control failed: '+statement);}
 if(scan(modelFixture,"import './field-ui.js'; export * from '../config/ribbon.js'").errors.length)throw Error('Valid presentation control failed');
 if(scan(modelFixture,"import './additional-fields.js'").errors.length||!scan(path.join(plugin,'src/additional-fields.js'),"export * from './api.js'").errors.some(e=>e.startsWith('presentation-outward')))throw Error('Transitive presentation negative control failed');
 // streamline-content-ribbons: the linked-setting rules are pure presentation.
 const linking=path.join(plugin,'src/ribbon-linking.js');
 for(const statement of ["import './ribbon-view.js'","export * from './outline-controls.js'","import('./main.js')","import './api.js'"]){if(!scan(linking,statement).errors.some(e=>e.startsWith('presentation-outward')))throw Error('Ribbon linking negative control failed: '+statement);}
 if(scan(linking,"import './ribbon-model.js'; import './model.js'").errors.length)throw Error('Valid ribbon linking control failed');
 const fixture=path.join(plugin,'src/model.js');
 if(!scan(fixture,"import '../config/tone-icons.js'").errors.some(e=>e.startsWith('core-outward')))throw Error('Tone artwork must remain outside the core');
 if(!scan(fixture,"export * from './api.js'").errors.some(e=>e.startsWith('core-outward')))throw Error('Re-export negative control failed');
 if(!scan(fixture,"import('../../lecturer-app/app/cli.py')").errors.some(e=>e.startsWith('cross-application')))throw Error('Dynamic cross-application control failed');
 if(!scan(path.join(plugin,'src/formatting-context.js'),"import './api.js'").errors.some(e=>e.startsWith('core-outward')))throw Error('Formatting-context negative control failed');
 for(const statement of ["import './api.js'","export * from './main.js'","import('./outline-controls.js')"]){
  if(!scan(path.join(plugin,'src/ribbon-saves.js'),statement).errors.some(e=>e.startsWith('core-outward')))throw Error('Ribbon saves negative control failed: '+statement);
 }
 if(!scan(path.join(plugin,'src/artifact-list.js'),"import './artifact-list-control.js'").errors.some(e=>e.startsWith('core-outward')))throw Error('Artifact list negative control failed');
 for(const file of ['structure-actions.js','slide-reference.js','chapter-start-reference.js']){
  for(const statement of ["import './api.js'","export * from './outline-controls.js'","import('./main.js')"]){
   if(!scan(path.join(plugin,'src',file),statement).errors.some(e=>e.startsWith('core-outward')))throw Error(file+' negative control failed: '+statement);
  }
 }
 const setupStatus=path.join(plugin,'src/setup-status.js');
 for(const statement of ["import './api.js'","export * from './main.js'","import('./installer.js')","import './store.js'"]){
  if(!scan(setupStatus,statement).errors.some(e=>e.startsWith('presentation-outward')))throw Error('Setup status negative control failed: '+statement);
 }
 if(scan(setupStatus,"import './sha1.js'").errors.length)throw Error('Valid setup status control failed');
 if(scan(fixture,"import './sha1.js'").errors.length)throw Error('Valid control failed');
 console.log(`Architecture: ${files.length} JS modules; resolved static imports, re-exports and literal dynamic imports`);
}

// The Pages build runs without the rest of the monorepo. Classify every
// production module so a new helper cannot silently bypass a boundary.
function checkWebsite() {
 const base = path.join(root,'website');
 const allowed = {
  'build.mjs':['node:path','browser-files.json','src/files.mjs','src/site.mjs','src/render.mjs'],
  'update-demo.mjs':['node:path','browser-files.json','src/example.mjs','src/files.mjs'],
  'src/example.mjs':[],
  'src/site.mjs':['src/example.mjs'],
  'src/files.mjs':['node:crypto','node:fs','node:fs/promises','node:path','src/example.mjs'],
  'src/render.mjs':['markdown-it']
 };
 const sources = [...fs.readdirSync(base),...fs.readdirSync(path.join(base,'src'),{recursive:true}).map(f=>'src/'+f)]
   .map(f=>f.replaceAll('\\','/')).filter(f=>/\.[cm]?[jt]s$/.test(f));
 function edges(file,source) {
  const name=path.join(base,file);
  const ast=ts.createSourceFile(name,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
  const result=[];
  function walk(node) {
   const call=ts.isCallExpression(node) && (node.expression.kind===ts.SyntaxKind.ImportKeyword || node.expression.getText(ast)==='require');
   const ref=call ? node.arguments[0] : node.moduleSpecifier;
   if(call || ref) {
    if(!ref || !ts.isStringLiteral(ref)) throw Error('Computed website import in '+file);
    const spec=ref.text;
    if(spec.startsWith('node:') || spec==='markdown-it') result.push(spec);
    else {
     const resolved=ts.resolveModuleName(spec,name,{allowJs:true,resolveJsonModule:true,moduleResolution:ts.ModuleResolutionKind.Bundler},ts.sys).resolvedModule;
     result.push(resolved ? path.relative(base,resolved.resolvedFileName).replaceAll('\\','/') : 'unresolved '+spec);
    }
   }
   ts.forEachChild(node,walk);
  }
  walk(ast);
  return result;
 }
 const forbidden=(file,source)=>edges(file,source).filter(edge=>!allowed[file].includes(edge));
 for(const file of new Set([...Object.keys(allowed),...sources])) {
  if(!allowed[file]) throw Error('Unclassified website module '+file);
  const invalid=forbidden(file,fs.readFileSync(path.join(base,file),'utf8'));
  if(invalid.length) throw Error(file+' forbidden website import: '+invalid.join(', '));
 }
 for(const source of ["import './files.mjs'","export * from './files.mjs'","import('node:fs')","import '../../demo/tools/deck.mjs'","import './absent.mjs'"]) {
  if(!forbidden('src/example.mjs',source).length) throw Error('Website negative control failed: '+source);
 }
 if(edges('src/site.mjs',"import './example.mjs'")[0]!=='src/example.mjs') throw Error('Website positive control failed');
 console.log('Architecture: '+sources.length+' website modules and dependency controls');
}
if(process.argv[1]===import.meta.filename) checkWebsite();
