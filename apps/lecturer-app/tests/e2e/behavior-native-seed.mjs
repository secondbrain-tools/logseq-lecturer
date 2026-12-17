import {root} from './runtime.mjs';
import {initializeGraph,call} from './host.mjs';
import {readSchema,ensureTags,ensureProperty,fixtureUuid,nativeValue} from './native-schema.mjs';
import {uuidOf,idOf} from './seed.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
export async function seedBehavior(context){
  const ready=await initializeGraph(context),frame=ready.frame,schema=await readSchema(),tags=await ensureTags(frame,schema),fields={},roles={};
  for(const key of ['plugins','apps','runtimes','auto_animate','transition','view','tone','layout_common','shared_column_tracks','reveal_effect','reveal_step','child_reveal','code_line_numbers','code_highlights','code_break_lines','drawio_steps','drawio_viewport','drawio_padding','drawio_duration','video_loop','presentation_media_size','presentation_media_width','document_media_size','document_media_width','figure_caption','domain_preset','project_directory','sequence_mode','animation_duration','advance_mode','advance_interval','note_outputs'])fields[key]=await ensureProperty(frame,schema.properties.find(p=>p.key===key));
  let publication=await call(frame,'Editor','getPage','M8 Native Behavior Acceptance');
  if(!publication)publication=await call(frame,'Editor','createPage','M8 Native Behavior Acceptance',{}, {createFirstBlock:false,redirect:false});
  roles.publication=uuidOf(publication);await call(frame,'Editor','addBlockTag',roles.publication,uuidOf(tags.publication));
  for(const [key,value] of Object.entries({plugins:'[]',apps:'[]',runtimes:'["fixture-runtime"]',auto_animate:true}))await nativeValue(frame,roles.publication,fields[key],value);
  async function block(role,parent,text,kind='block',values={}){
   const uuid=await fixtureUuid('m8.'+role);roles[role]=uuid;
   if(!await call(frame,'Editor','getBlock',uuid))await call(frame,'Editor','insertBlock',roles[parent],text,{sibling:false,end:true,customUUID:uuid});else await call(frame,'Editor','updateBlock',uuid,text);
   if(kind!=='block')await call(frame,'Editor','addBlockTag',uuid,uuidOf(tags[kind]));
   for(const [key,value]of Object.entries(values))await nativeValue(frame,uuid,fields[key],value);
  }
  const uploaded={};
  const drawing='<mxfile><diagram name="Layers"><mxGraphModel><root><mxCell id="0"/><mxCell id="base" parent="0"/><mxCell id="later" parent="0" visible="0"/><mxCell id="one" value="NATIVE LAYER ONE" vertex="1" parent="base" style="fillColor=#2857ad;fontColor=#ffffff"><mxGeometry x="10" y="10" width="160" height="70" as="geometry"/></mxCell><mxCell id="two" value="NATIVE LAYER TWO" vertex="1" parent="later" style="fillColor=#e7a535"><mxGeometry x="220" y="130" width="160" height="70" as="geometry"/></mxCell></root></mxGraphModel></diagram></mxfile>';
  for(const [name,bytes]of [['image.png',await fs.readFile(path.join(root,'output/playwright/native/fixtures/sample.png'))],['video.mp4',await fs.readFile(path.join(root,'output/playwright/native/fixtures/sample.mp4'))],['layers.drawio',Buffer.from(drawing)]]){
   const address=await frame.evaluate(async ({name,bytes})=>window.logseq.Assets.makeSandboxStorage().setItem(name,{type:'Buffer',data:bytes}),{name:'m8-'+name,bytes:[...bytes]});uploaded[name]='../'+path.relative(ready.graph.path,address).split(path.sep).join('/');
  }
  await block('main','publication','Native combined behavior','slide',{transition:'fade'});
  await block('parent','main','NATIVE OWN FRAGMENT','group',{view:'card',tone:'info',layout_common:'columns',shared_column_tracks:'1fr 2fr',reveal_effect:'fade-up',reveal_step:0,child_reveal:'immediately'});
  await block('immediate','parent','NATIVE IMMEDIATE CHILD');
  await block('code','parent','```python\nNATIVE_CODE_1 = 1\nNATIVE_CODE_2 = 2\nNATIVE_CODE_3 = 3\nNATIVE_CODE_4 = 4\n```','block',{reveal_effect:'fade-in',reveal_step:1,code_line_numbers:false,code_highlights:'1-2|3-4',code_break_lines:'2'});
  await block('note','parent','NATIVE SPEAKER NOTE','output-note',{note_outputs:['presentation','document']});
  await block('diagramSlide','publication','Native diagram steps','slide');
  await block('diagram','diagramSlide','![Native layered diagram]('+uploaded['layers.drawio']+')','block',{view:'card',reveal_effect:'fade-in',reveal_step:0,drawio_steps:true,drawio_viewport:'fit-visible',drawio_padding:.08,drawio_duration:0,figure_caption:'NATIVE DIAGRAM CAPTION'});
  await block('mediaSlide','publication','Native media bytes','slide');
  await block('image','mediaSlide','![Native image]('+uploaded['image.png']+')','block',{presentation_media_size:'fixed',presentation_media_width:'20%',document_media_size:'fixed',document_media_width:'20%',figure_caption:'NATIVE IMAGE CAPTION'});
  await block('video','mediaSlide','[Native video]('+uploaded['video.mp4']+')','block',{video_loop:true,presentation_media_size:'fixed',presentation_media_width:'25%',document_media_size:'fixed',document_media_width:'25%',figure_caption:'NATIVE VIDEO CAPTION'});
  await block('mathSlide','publication','Native math','slide');await block('math','mathSlide','NATIVE INLINE FORMULA $E=mc^2$');
  await block('sequenceSlide','publication','Native sequence','slide');
  await block('sequence','sequenceSlide','NATIVE SEQUENCE OWNER','group',{sequence_mode:'overlay',animation_duration:0,advance_mode:'automatic',advance_interval:0});
  await block('sequence0','sequence','NATIVE SEQUENCE ZERO');await block('sequence1','sequence','NATIVE SEQUENCE ONE');
  await block('browserSlide','publication','Native browser session','slide');
  await block('browser','browserSlide','Native BrowserPane','browser-pane',{domain_preset:'fixture',project_directory:'"><script>window.M8_BAD=true</script>'});
  return {ready,roles,block,fields,tags,schema};
}
