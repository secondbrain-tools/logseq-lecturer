import test from 'node:test';
import assert from 'node:assert/strict';
import schema from '../config/schema.js';
import {inheritedPropertyKeys} from '../src/model.js';
import {ribbonModel,ribbonPlacement,ribbonFieldLabel,ribbonHelpProperty,ribbonSelectState,ribbonEmptyLabel,ribbonChoiceLabel,ribbonFieldUsesNativeEditor} from '../src/ribbon-model.js';
const make=(type,extra={})=>{const types=[];const visit=k=>{if(types.includes(k))return;types.push(k);schema.tags.find(t=>t.key===k).parents.forEach(visit);};visit(type);return {types,values:{$types:types,$content:[],block_type:types.includes('block')?type:undefined,...extra},storedValues:{},all:schema.properties.filter(p=>inheritedPropertyKeys(schema,types).includes(p.key))};};
test('every eligible field has one header, task or recovery owner across all schema types',()=>{
 for(const type of schema.tags.filter(t=>!t.abstract&&!t.legacy)){
  const model=make(type.key,type.key==='slide'?{slide_type:'title'}:{}),r=ribbonModel(schema,model,{showAll:true});
  const represented=[...r.header,...r.tabs.flatMap(t=>t.fields),...r.recovery].map(p=>p.key);
  assert.equal(new Set(represented).size,represented.length,type.key);
  assert.deepEqual(represented.sort(),model.all.filter(p=>!p.deprecated&&!ribbonFieldUsesNativeEditor(p.key)).map(p=>p.key).sort(),type.key);
  assert.ok(r.tabs.every(t=>t.fields.length),'no empty task tab');
 }
});
test('header owns types and visibility, Lecture keeps recovery only',()=>{
 for(const [type,field]of [['slide','slide_type'],['block','block_type']]){
  const r=ribbonModel(schema,make(type));assert.ok(r.header.some(p=>p.key===field));assert.ok(r.header.some(p=>p.key==='visibility'));assert.ok(!r.tabs.flatMap(t=>t.fields).some(p=>p.key===field));
 }
 const r=ribbonModel(schema,make('publication'));assert.ok(!r.header.length);assert.ok(r.recovery.some(p=>p.key==='visibility'));assert.ok(!r.search.some(p=>p.property.key==='visibility'));
});
test('the Slide tab separates Show from the Contents group and Design links View and Tone',()=>{
 const m=make('slide'),r=ribbonModel(schema,m);assert.equal(r.active,'slide');assert.ok(!r.tabs.some(t=>t.key==='tag'));
 const at=key=>ribbonPlacement(schema.properties.find(p=>p.key===key),m.values,m.types);
 for(const key of ['hide_title','slide_layout','halign'])assert.equal(at(key).tab,'slide',key);
 for(const key of ['slide_background','background_opacity','bare'])assert.deepEqual([at(key).tab,at(key).label],['appearance','Background and frame'],key);
 assert.deepEqual([at('hide_title').label,at('include_in_toc').label,at('include_in_toc').tab],['Show','Contents','more']);
 const groups=ribbonModel(schema,m,{active:'appearance'}).groups;
 assert.ok(!groups.some(g=>['Shared','Presentation','Document'].includes(g.label)));
 const view=groups.find(g=>g.label==='View and tone');assert.deepEqual(view.fields.map(p=>p.key),['view','tone']);assert.equal(view.link.state,'linked');assert.equal(view.target,'shared');
});
test('details keep explicit false, zero, stored overrides and pending clears discoverable',()=>{
 const m=make('block');m.storedValues={margin_left:'2px',padding_top:0};
 const r=ribbonModel(schema,m,{active:'appearance',pending:{margin_left:''}});const spacing=r.groups.find(g=>g.label==='Spacing');assert.ok(spacing.fields.some(p=>p.key==='margin'));assert.ok(spacing.details.some(p=>p.key==='margin_left'));assert.equal(spacing.draftCount,1);assert.equal(spacing.setCount,2);
 assert.deepEqual([...new Set(spacing.details.map(p=>ribbonPlacement(p,m.values,m.types).detail))],['Margin sides','Padding sides']);
});
test('contextual Code has no empty Formatting tab or generic header',()=>{
 const m=make('block',{$content:['code']});m.types=[];m.context={kind:'contextual'};m.all=m.all.filter(p=>p.key.startsWith('code_'));
 const r=ribbonModel(schema,m);assert.equal(r.active,'code');assert.deepEqual(r.header,[]);assert.deepEqual(r.tabs.map(t=>t.key),['code']);
});

test('simple settings are direct while coherent complex editors retain details',()=>{
 const p=k=>schema.properties.find(p=>p.key===k);
 for(const key of ['hide_chrome','slide_bibliography_style','bibliography_style_custom','table_gap','table_label_width','table_image_column_width','media_blend','media_border_custom'])assert.equal(ribbonPlacement(p(key)).detail,null,key);
 for(const key of ['margin_left','layout_gap','code_width','drawio_padding','plugins','theme_extensions'])assert.ok(ribbonPlacement(p(key)).detail,key);
});
test('concise labels preserve custom native names and canonical field search',()=>{
 for(const key of ['slide_background','background_opacity','table_width','media_width','theme_font']){
  const p=schema.properties.find(p=>p.key===key);assert.notEqual(ribbonFieldLabel(p),p.label);assert.equal(ribbonFieldLabel(p,'My custom field'),'My custom field');
 }
 const m=make('slide'),r=ribbonModel(schema,m);assert.equal(r.search.find(s=>s.property.key==='slide_background').label,'Slide background');
 const original=schema.properties.find(p=>p.key==='slide_background'),help=ribbonHelpProperty(original);
 assert.match(help.ui.help,/#e9c46a/);assert.match(help.ui.help,/ll.Slide.Background/);assert.match(help.ui.help,/image or video/);assert.match(help.ui.help,/rejects both/);assert.notEqual(help.ui.help,original.ui.help);assert.match(original.ui.help,/^Solid color of the Slide, for example #e9c46a\./);
});

test('Slide Standard and equivalent Inherit menus preserve missing versus stored states',()=>{
 const p=k=>schema.properties.find(p=>p.key===k);
 assert.equal(ribbonSelectState(p('slide_type'),undefined).value,'standard');assert.equal(ribbonSelectState(p('slide_type'),undefined).empty,null);
 assert.equal(ribbonSelectState(p('slide_type'),'title').value,'title');
 const titleValues={$types:['slide'],slide_type:'title'};
 assert.equal(ribbonSelectState(p('visibility'),undefined,titleValues).value,'presentation');
 assert.equal(ribbonChoiceLabel(p('visibility'),'presentation','',undefined,titleValues),'Presentation only (default)');
 assert.equal(ribbonSelectState(p('visibility'),'show',titleValues).value,'show');
 for(const key of ['numbering','chapter_heading','repeat_chapter_heading','placement','transition']){
  const absent=ribbonSelectState(p(key),undefined),stored=ribbonSelectState(p(key),'inherit');
  assert.ok(absent.empty);assert.equal(absent.choices.some(c=>c.key==='inherit'),false);
  assert.equal(stored.empty,null);assert.equal(stored.value,'inherit');assert.equal(stored.choices.filter(c=>c.key==='inherit').length,1);
 }
 assert.equal(ribbonEmptyLabel(p('presentation_view')),'Design default');assert.equal(ribbonEmptyLabel(p('presentation_view'),{view:'card'}),'As Shared');
 assert.equal(ribbonEmptyLabel(p('design_profile')),'Not set');assert.equal(ribbonEmptyLabel(p('source_type')),'Choose…');
 assert.equal(ribbonChoiceLabel(p('slide_bibliography_style'),'default','Default'),'Standard');
 assert.equal(ribbonChoiceLabel(p('slide_bibliography_style'),'default','My custom style'),'My custom style');
 assert.equal(ribbonSelectState(p('slide_bibliography_style'),undefined).value,'');
 assert.equal(ribbonSelectState(p('slide_bibliography_style'),'default').value,'default');
});

test('Contents separates chapter-start settings from document and placed settings',()=>{
 const groups=(type,values={})=>ribbonModel(schema,make(type,values),{active:'contents'}).groups;
 const keys=(groups,label)=>groups.find(g=>g.label===label)?.all.map(p=>p.key);
 const publication=groups('publication',{chapter_start_mode:'roadmap',document_contents:true,chapter_contents:true,chapter_contents_outputs:'document'});
 assert.deepEqual(keys(publication,'Presentation chapter-start slide'),['chapter_start_mode','chapter_start_variant','chapter_start_highlight','chapter_start_roadmap_heading']);
 assert.deepEqual(keys(publication,'Document table of contents'),['document_contents','document_contents_depth']);
 assert.equal(keys(publication,'Chapter overview (legacy)'),undefined);
 assert.equal(keys(publication,'Overview image'),undefined);
 const savedImage={chapter_contents_image:'../assets/map.png',chapter_contents_image_position:'left'};
 const chapter=make('chapter',savedImage);
 chapter.storedValues=savedImage;
 const ribbon=ribbonModel(schema,chapter,{active:'contents',showAll:true});
 for(const key of Object.keys(savedImage)){
  assert.ok(chapter.all.some(field=>field.key===key));
  assert.ok(!ribbon.tabs.some(tab=>tab.fields.some(field=>field.key===key)));
  assert.ok(!ribbon.search.some(item=>item.property.key===key));
 }
 const numbering=groups('publication');assert.deepEqual(keys(numbering,'Chapter numbering'),['numbering']);
 assert.deepEqual(keys(groups('publication',{chapter_start_mode:'both'}),'Presentation chapter-start slide'),
   ['chapter_start_mode','chapter_start_variant','chapter_start_layout','chapter_start_highlight','chapter_start_roadmap_heading','chapter_start_chapter_contents_heading']);
 assert.deepEqual(keys(groups('chapter',{chapter_start_mode:'off'}),'Presentation chapter-start slide'),['chapter_start_mode']);
 assert.deepEqual(keys(groups('chapter'),'Presentation chapter-start slide'),
   ['chapter_start_mode','chapter_start_variant','chapter_start_roadmap_heading','chapter_start_chapter_contents_heading']);
 assert.deepEqual(keys(groups('contents',{presentation_contents_mode:'roadmap',presentation_contents_layout:'stacked'}),'Placed presentation contents'),
   ['presentation_contents_mode','presentation_contents_highlight','presentation_contents_roadmap_heading']);
 const placed=groups('contents',{presentation_contents_mode:'both',presentation_contents_layout:'stacked'});
 assert.deepEqual(keys(placed,'Placed presentation contents'),['presentation_contents_mode','presentation_contents_layout','presentation_contents_highlight','presentation_contents_roadmap_heading','presentation_contents_chapter_contents_heading']);
 const props=Object.fromEntries(schema.properties.map(p=>[p.key,p]));
 assert.equal(ribbonSelectState(props.chapter_start_mode,'off').value,'off');
 assert.equal(ribbonSelectState(props.chapter_start_mode,undefined).empty.label,'Use defaults');
 assert.equal(ribbonSelectState(props.presentation_contents_mode,undefined).empty.label,'Use saved scope');
 assert.match(ribbonHelpProperty(props.include_in_toc).ui.help,/preserves its Chapter/);
});
test('media size keeps one row per output with cropping beside the complete fixed frame',()=>{
  const p=key=>schema.properties.find(p=>p.key===key),values={$content:['image']};
  const place=(key,v=values)=>ribbonPlacement(p(key),v,['block']);
  for(const key of ['presentation_media_size','presentation_media_preferred_height','presentation_media_min_height','presentation_media_width'])assert.deepEqual([place(key).tab,place(key).label,place(key).row,place(key).detail],['image','Size','presentation',null],key);
  for(const key of ['document_media_size','document_media_max_height','document_media_height'])assert.deepEqual([place(key).tab,place(key).label,place(key).row],['image','Size','document'],key);
  assert.equal(place('media_fit').row,'presentation');
  assert.equal(place('media_fit',{...values,document_media_size:'fixed',document_media_width:'20em',document_media_height:'10em'}).row,'document');
  assert.equal(place('media_align').label,'Align');assert.equal(place('media_shadow').label,'Effects');assert.equal(place('figure_caption').tab,'image');
  const m=make('block',{$content:['image'],figure_caption:'x'}),groups=ribbonModel(schema,m,{active:'image'}).groups;
  assert.deepEqual(groups.map(g=>[g.label,g.line]),[['Size',null],['Align',1],['Effects',1],['Caption',2]]);
  assert.deepEqual(['presentation_media_size','document_media_size','presentation_media_preferred_height','document_media_max_height','media_fit','presentation_media_width'].map(k=>ribbonFieldLabel(p(k))),['Size','Size','Preferred height','Maximum height','Cropping','Width']);
});
test('retired compatibility fields have no home, tab, detail or search entry',()=>{
 const retired=['position','float_position','table_custom_classes','background_size','chapter_contents','chapter_contents_outputs','chapter_contents_depth','chapter_contents_highlight','chapter_contents_image','chapter_contents_image_position','contents_image','contents_image_position'];
 for(const key of retired)assert.equal(schema.properties.find(p=>p.key===key).deprecated,true,key);
 for(const type of ['slide','block','table','publication','chapter','design-profile','contents']){
  const stored=Object.fromEntries(retired.map(k=>[k,'x'])),m=make(type,stored);m.storedValues=stored;
  const r=ribbonModel(schema,m,{showAll:true});
  for(const tab of r.tabs)assert.ok(!tab.fields.some(p=>retired.includes(p.key)),type+' '+tab.key);
  assert.ok(!r.search.some(s=>retired.includes(s.property.key)),type);
  assert.ok(!r.tabs.some(t=>t.label==='Compatibility')&&!ribbonModel(schema,m,{active:'more',showAll:true}).groups.some(g=>g.label==='Compatibility'),type);
 }
 for(const [key,label]of [['slide_bibliography','On each slide'],['slide_bibliography_style','Slide list style'],['all_columns','Span columns'],['bibliography_enabled','Bibliography']])assert.equal(ribbonFieldLabel(schema.properties.find(p=>p.key===key)),label);
});
test('a Lecture and a DesignProfile hold design settings in one Design tab without Defaults, Animation or More',()=>{
 const stored={font_scale:'1.1',default_block_view:'card',auto_animate:true};
 const pub=make('publication',stored);pub.storedValues=stored;
 const r=ribbonModel(schema,pub);
 assert.deepEqual(r.tabs.map(t=>t.label),['Lecture','Design','Document','Contents','Sources','Composition']);
 assert.equal(r.tabs.find(t=>t.label==='Design').setCount,3);
 const design=r.tabs.find(t=>t.key==='appearance').fields.map(p=>p.key);
 for(const key of ['design_profile','font_scale','default_block_view','auto_animate'])assert.ok(design.includes(key),key);
 const profile=ribbonModel(schema,make('design-profile'));
 assert.ok(!profile.tabs.some(t=>['Defaults','Animation','More'].includes(t.label)),profile.tabs.map(t=>t.label).join());
 for(const key of ['transition','default_slide_layout'])assert.ok(profile.tabs.find(t=>t.key==='appearance').fields.some(p=>p.key===key),key);
 const sources=ribbonModel(schema,make('publication'),{active:'sources'}).groups.map(g=>g.label);
 assert.deepEqual(sources,['Bibliography','Citations']);
});
