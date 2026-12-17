import {root} from './runtime.mjs';
import {initializeGraph,call} from './host.mjs';
import {readSchema,ensureTags,ensureProperty,fixtureUuid,nativeValue} from './native-schema.mjs';
import {uuidOf,idOf} from './seed.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
export async function seedGenerated(context){
  const ready=await initializeGraph(context),frame=ready.frame,schema=await readSchema(),tags=await ensureTags(frame,schema),fields={},roles={};
  const keys=['plugins','apps','runtimes','document_columns','bibliography_enabled','bibliography_style','citation_style','slide_bibliography','slide_bibliography_style','bibliography_scope','document_contents','chapter_start_mode','chapter_contents','chapter_contents_outputs','chapter_contents_image','chapter_contents_image_position','contents_scope','contents_outputs','contents_image','contents_image_position','toc_depth','view','layout_common','table_orientation','figure_caption','figure_label','figure_reference','figure_all_columns','note_outputs','visibility','presentation_media_size','presentation_media_width','document_media_size','document_media_width'];
  for(const spec of schema.properties.filter(p=>keys.includes(p.key)||p.export?.path.startsWith('source.')))fields[spec.key]=await ensureProperty(frame,spec);
  for(const key of ['source','source-contributor'])await call(frame,'Editor','upsertBlockProperty',uuidOf(tags[key]),'logseq.property.class/properties',schema.tags.find(t=>t.key===key).properties.map(k=>idOf(fields[k].property)),{reset:true,entityId:true});
  async function page(role,title,tag){let value=await call(frame,'Editor','getPage',title);if(!value)value=await call(frame,'Editor','createPage',title,{}, {createFirstBlock:false,redirect:false});roles[role]=uuidOf(value);if(tag)await call(frame,'Editor','addBlockTag',roles[role],uuidOf(tags[tag]));}
  async function set(role,key,value){await nativeValue(frame,roles[role],fields[key],value);}
  async function block(role,parent,title,kind='block',values={}){
   const uuid=await fixtureUuid('m9.'+role);roles[role]=uuid;
   if(!await call(frame,'Editor','getBlock',uuid))await call(frame,'Editor','insertBlock',roles[parent],title,{sibling:false,end:true,customUUID:uuid});else await call(frame,'Editor','updateBlock',uuid,title);
   if(kind!=='block')await call(frame,'Editor','addBlockTag',uuid,uuidOf(tags[kind]));
   for(const [key,value]of Object.entries(values))await set(role,key,value);
  }
  await page('library','M9 Native Source Library');
  for(const type of ['article','book','chapter','proceedings','webpage','misc']){
   const role=type==='chapter'?'chapterSource':type;
   if(type==='book')await page(role,'M9 Native Source Book','source');else await block(role,'library','M9 Native Source '+type,'source');
   await set(role,'source_type',type);await set(role,'source_issued_year',2024);
   if(['article','chapter','proceedings'].includes(type))await set(role,'source_container','M9 Collected Work');
   if(type==='book')await set(role,'source_publisher','M9 Fixture Press');
   if(type==='webpage')await set(role,'source_url','https://example.org/m9-source');
  }
  await block('secondBook','library','M9 Second Native Source Book','source',{source_type:'book',source_publisher:'M9 Fixture Press',source_issued_year:2024});
  await set('book','source_citation_key','m9_book');await set('secondBook','source_citation_key','m9_second_book');
  for(const role of ['book','secondBook'])await block(role+'Author',role,'M9 Ada Smith','source-contributor',{contributor_role:'author',contributor_given:'Ada',contributor_family:'Smith'});
  await block('unused','library','PRIVATE EXCLUDED SOURCE','source');
  await page('publication','M9 Native Generated Acceptance','publication');
  for(const [key,value]of Object.entries({plugins:'[]',apps:'[]',runtimes:'[]',document_columns:2,bibliography_enabled:true,bibliography_style:'apa',citation_style:'author-year',chapter_contents:true,chapter_contents_outputs:'both'}))await set('publication',key,value);
  const image=await frame.evaluate(async bytes=>window.logseq.Assets.makeSandboxStorage().setItem('m9-toc.png',{type:'Buffer',data:bytes}),[...await fs.readFile(path.join(root,'output/playwright/native/fixtures/sample.png'))]);
  const address='../'+path.relative(ready.graph.path,image).split(path.sep).join('/');
  await set('publication','chapter_contents_image',address);await set('publication','chapter_contents_image_position','left');
  // The chapter overview values above are retired inputs (refine-content-ribbons): they stay stored and are
  // reported, and the Chapter-start slide mode provides the automatic presentation list instead.
  await set('publication','chapter_start_mode','chapter-contents');
  await block('chapter1','publication','M9 First Chapter','chapter');
  await block('mainContents','chapter1','M9 Placed Main Contents','contents',{contents_scope:'publication',contents_outputs:'document',toc_depth:2,contents_image:address,contents_image_position:'above'});
  await block('chapterContents','chapter1','M9 Placed Chapter Contents','contents',{contents_scope:'chapter',contents_outputs:'document'});
  await block('slide1','chapter1','M9 Text And Table','slide',{layout_common:'flow',slide_bibliography:true,slide_bibliography_style:'minimal'});
  await block('text','slide1','M9-TEXT-TOKEN [['+roles.book+']] [['+roles.article+']]','block',{view:'plain'});
  await block('table','slide1','M9 TABLE','table',{table_orientation:'rows',view:'panel'});
  await block('row','table','M9 Row','group');await block('cell','row','M9-TABLE-TOKEN [['+roles.chapterSource+']]');
  await block('note','slide1','M9-NOTE-TOKEN [['+roles.webpage+']]','output-note',{note_outputs:['presentation','document']});
  await block('hidden','slide1','PRIVATE EXCLUDED SOURCE [['+roles.unused+']]','block',{visibility:'hidden'});
  await block('ordinary','library','Unprojected ordinary body [['+roles.unused+']]');
  await block('ordinaryRef','slide1','[M9-LABEL-TOKEN]([['+roles.ordinary+']])');
  await block('slide2','chapter1','M9 Caption Source','slide');
  await block('figure','slide2','![M9 image]('+address+')','block',{figure_caption:'M9-CAPTION-TOKEN [['+roles.secondBook+']]',figure_label:'m9-figure',figure_reference:'Diagram M9',figure_all_columns:true,presentation_media_size:'fixed',presentation_media_width:'25%',document_media_size:'fixed',document_media_width:'25%'});
  await block('codeFigure','slide2','```python\nM9_CODE_TOKEN = 9\n```','block',{figure_caption:'M9-CODE-CAPTION',figure_label:'m9-code'});
  await block('chapterList','chapter1','M9 Chapter Sources','bibliography',{bibliography_scope:'chapter'});
  await block('chapter2','publication','M9 Second Chapter','chapter',{chapter_contents:false,chapter_start_mode:'off'});
  await block('slide3','chapter2','M9 Repeated Source','slide');
  await block('repeat','slide3','M9-REPEAT-TOKEN [['+roles.book+']] [['+roles.proceedings+']] [['+roles.misc+']]');
  await block('figureRef','slide3','M9-REFERENCE-TOKEN [['+roles.figure+']]');
  return {ready,roles,set,block,fields,tags,schema};
}
