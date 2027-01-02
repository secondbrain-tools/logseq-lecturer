import {hasStoredValue} from './compact-values.js';
import {RIBBON_TABS,RIBBON_GROUPS,RIBBON_GROUP_ORDER,RIBBON_ROWS,SOURCE_PUBLICATION,SOURCE_IDENTIFIERS,VISIBILITY_LABELS,SLIDE_ELEMENT_LABELS} from '../config/ribbon.js';
import {fieldIsRelevant,availableChoices} from './field-ui.js';
import {inactiveHint} from './additional-fields.js';
import {browserFieldHint} from './browser-fields.js';
import {formatDateExample} from './date-format.js';
import {linkStates,visibleLinkedKeys,linkedRole,PRESENTATION_ONLY_LAYOUTS} from './ribbon-linking.js';

export function ribbonFieldUsesNativeEditor(key) {
  return key==='chapter_contents_image'||key==='chapter_contents_image_position';
}

/** One pure placement decision is consumed by outline, inspector, search and state indicators.
 * Slide, Group, Block and contextual content are grouped by task; output scope is shown
 * by output marks, never by a tab named after an output. */
export function ribbonPlacement(property,values={},types=[]) {
  const key=property.key,path=property.export?.path??'',scope=property.export?.target??'shared',group=property.ui?.group;
  const element=!types.length||types.includes('slide')||types.includes('block');
  // A Lecture and a DesignProfile keep their design settings in one Design tab.
  const publication=types.includes('publication')||types.includes('design-profile');
  const at=(tab,label,detail=null,extra={})=>({tab,key:tab+':'+label,label,detail,target:scope,...extra});
  const content=values.$content??[];
  const media=content.includes('image')?'image':content.includes('video')?'video':content.includes('diagram')?'diagram':null;
  const arrange=types.includes('slide')?'slide':'layout';
  if(key==='visibility')return at(types.includes('publication')?'recovery':'visibility','Visibility');
  if(['slide_type','block_type'].includes(key))return at('header','Type');
  if(path==='layout.halign'||path==='layout.valign')return at(arrange,'Align');
  if(path.startsWith('layout.'))return at(arrange,'Layout',['layout_common','slide_layout','document_layout'].includes(key)?null:'Layout options');
  if(key==='slide_variant')return publication?at('appearance','Slides'):at('appearance','Background and frame');
  if(path.startsWith('appearance.'))return at('appearance','View and tone');
  if(key==='block_background')return at('appearance','Block surface');
  if(key==='include_in_toc')return at('more','Contents');
  if(group==='Slide')return key.startsWith('hide_')?at('slide','Show'):at('appearance','Background and frame',['bare','expand_height'].includes(key)?'Frame':null);
  if(group==='Logo')return at('tag','Logo');
  if(group==='Background')return at('tag',key.startsWith('background_video_')?'Playback':'Background media');
  if(key.startsWith('table_')){
    if(['table_orientation','table_outputs','table_merge_rows','table_merge_columns','table_default_bullets'].includes(key))return at('tag','Structure',key.startsWith('table_merge_')||key==='table_default_bullets'?'Structure options':null);
    if(key.startsWith('table_image_')||key==='table_soft_labels')return at('tag','Images');
    return at('tag','Dimensions');
  }
  if(path.startsWith('media.')){
    const owner=media??'diagram';
    if(key==='video_loop')return at('video','Playback');
    if(key==='media_align')return at(owner,'Align');
    if(/shadow|border|blend/.test(key)||key==='lightbox')return at(owner,'Effects');
    // Media size keeps one row per output; the shared cropping option sits beside the
    // output whose fixed frame is complete.
    const row=scope==='shared'?(fixedFrame(values,'presentation')||!fixedFrame(values,'document')?'presentation':'document'):scope;
    return at(owner,'Size',null,{row});
  }
  if(key.startsWith('code_'))return at('code','Display',['code_line_numbers','code_highlights'].includes(key)?null:scope==='document'?'Document options':'Size and presentation');
  if(key.startsWith('drawio_'))return at('diagram','Layers',['drawio_steps','drawio_viewport'].includes(key)?null:'Viewport options');
  if(/^(margin|padding)(_|$)/.test(key))return at('appearance','Spacing',key.includes('_')?(key.startsWith('margin')?'Margin sides':'Padding sides'):null);
  if(path.startsWith('figure.')){
    const tab=types.includes('table')?'tag':media??(content.includes('table')?'table':content.includes('code')?'code':'more');
    return at(tab,'Caption',path==='figure.caption'?null:'References');
  }
  if(SOURCE_PUBLICATION.includes(key))return at('publication',['source_container','source_publisher'].includes(key)?'Publication':'Volume and pages');
  if(SOURCE_IDENTIFIERS.includes(key))return at('identifiers',['source_url','source_accessed'].includes(key)?'Web':'Identifiers');
  if(key.startsWith('source_issued_'))return at('tag','Issued date');
  if(key.startsWith('source_'))return at('tag','Record');
  if(key.startsWith('contributor_'))return at('tag','Identity');
  if(['domain_preset','project_directory','project_source','project_key','project_action','project_step','port'].includes(key))return at('connection','Server');
  if(group==='Browser'){
    if(['browser_initial','browser_locked'].includes(key))return at('tag','Tab');
    if(['browser_display','browser_size','browser_height'].includes(key))return at('tag','Display');
    if(['browser_session','browser_page_key'].includes(key))return at('tag','Session');
    return at('tag','Page',null,{note:browserFieldHint('browser_initial',values)});
  }
  if(key==='preset_id')return at('composition','Template and assets');
  if(group==='Composition'){
    if(['template_id','theme_id','asset_mode'].includes(key))return at('composition','Template and assets');
    const family=key.split('_')[0],label=family[0].toUpperCase()+family.slice(1);return at('composition',label,'Edit '+label.toLowerCase());
  }
  if(group==='Theme')return at('theme',key==='theme_font'?'Typography':['theme_spacing','theme_radius'].includes(key)?'Dimensions':'Colors',key==='theme_extensions'?'Additional tokens':path.startsWith('theme.tones.')?'Tone colors':null);
  if(group==='Design defaults')return at('appearance',key.endsWith('_layout')?'Default layout':'Default content');
  if(group==='Contents'||key==='numbering'){
    if(key==='numbering')return at(types.includes('chapter')?'tag':'contents',types.includes('chapter')?'Heading':'Chapter numbering');
    if(key.startsWith('document_contents'))return at('contents','Document table of contents');
    if(key.startsWith('chapter_start_'))return at('contents','Presentation chapter-start slide');
    if(path.startsWith('contents.presentation.'))return at('contents','Placed presentation contents');
    return at('contents','Explicit contents');
  }
  if(group==='Sources')return element?at('more','Sources'):at('sources',key==='bibliography_scope'?'Scope':key==='citation_style'?'Citations':'Bibliography');
  if(key==='document_heading_numbering')return at('document','Headings');
  if(group==='Document')return element&&key!=='document_language'?at('more','Page flow'):at('document',key==='document_language'?'Language':'Page and columns');
  if(group==='Text')return key==='font_size'?at('more','Text'):at('appearance','Text');
  if(publication&&(key.startsWith('transition')||key==='auto_animate'))return at('appearance','Transition',key==='transition'||key==='auto_animate'?null:'Options');
  if(group==='Animation'||group==='Sequence')return at('behavior',group==='Sequence'?'Sequence':key.startsWith('transition')||key==='auto_animate'?'Transition':'Reveal',['transition','auto_animate','reveal_effect','sequence_mode'].includes(key)?null:'Options');
  if(group==='Chapter')return at('tag','Heading');
  if(key==='design_profile')return at('appearance','Design profile');
  if(key==='outputs'||key==='structure')return at('tag',key==='outputs'?'Outputs':'Structure');
  if(key==='date_format')return types.includes('design-profile')?at('appearance','Date'):at('tag','Date');
  if(group==='Footer')return at('appearance','Footer');
  if(['date_mode','publication_date','date_label'].includes(key))return at('tag','Date');
  if(group==='Metadata')return at('tag',key==='description'?'Description':'Title page');
  if(['Lecture','Profile','Content'].includes(group))return at('tag',group==='Profile'?'Description':group==='Lecture'?'Outputs':'Content');
  return at(RIBBON_GROUPS[group]??'more','Additional settings');
}
function fixedFrame(values,output){return values[output+'_media_size']==='fixed'&&hasStoredValue(values[output+'_media_width'])&&hasStoredValue(values[output+'_media_height']);}
export function ribbonPosition(property,values={},types=[]) {return ribbonPlacement(property,values,types).tab;}
export function fieldValueState(model,key,pending={}) {
  if(Object.hasOwn(pending,key))return 'draft';
  return hasStoredValue(model.storedValues?.[key])?'set':'unset';
}
// Short visual labels are qualified by their task/group. Search and accessible names
// retain the canonical property label; native user-renamed labels remain untouched.
const FIELD_LABELS={
  footer_left:'Left',footer_center:'Center',footer_right:'Right',
  slide_variant:'Variant',chapter_start_variant:'Variant',slide_background:'Background color',background_size:'Fit',background_opacity:'Opacity',bare:'Bare',expand_height:'Expand height',
  background_fit:'Fit',background_position:'Position',background_media_opacity:'Opacity',background_video_loop:'Loop',background_video_autoplay:'Autoplay',
  table_orientation:'Structure',table_outputs:'Outputs',table_density:'Density',table_width:'Width',table_columns:'Column widths',table_gap:'Spacing',table_image_position:'Position',table_image_column_width:'Column width',table_soft_labels:'Soft labels',table_default_bullets:'Default bullets',
  media_width:'Width',media_height:'Height',presentation_media_autoscale:'Autoscale',presentation_media_size:'Size',document_media_size:'Size',presentation_media_preferred_height:'Preferred height',presentation_media_min_height:'Minimum height',document_media_max_height:'Maximum height',media_align:'Alignment',media_fit:'Cropping',media_shadow:'Shadow',media_border:'Border',media_shadow_custom:'Custom shadow',media_border_custom:'Custom border',media_blend:'Blend mode',lightbox:'Lightbox',video_loop:'Loop',
  code_line_numbers:'Line numbers',code_highlights:'Highlighted lines',code_width:'Width',code_max_height:'Maximum height',
  theme_font:'Font family',theme_accent:'Accent',theme_background:'Background',theme_text:'Text',theme_spacing:'Spacing unit',theme_radius:'Corner radius',
  source_issued_year:'Year',source_issued_month:'Month',source_issued_day:'Day',source_type:'Type',source_url:'URL',contributor_role:'Role',
  figure_caption:'Caption',presentation_figure_caption:'Caption',document_figure_caption:'Caption',figure_label:'Reference label',figure_reference:'Reference text',figure_all_columns:'Across document columns',
  drawio_steps:'Reveal layers',drawio_viewport:'Viewport',drawio_padding:'Viewport padding',drawio_max_scale:'Maximum zoom',drawio_min_scale:'Minimum zoom',drawio_duration:'Duration (ms)',drawio_easing:'Easing',
  document_columns:'Columns',document_language:'Language',document_heading_numbering:'Numbering',font_scale:'Font scale',font_size:'Font size',presentation_bullets:'Bullets',document_bullets:'Outline bullets',block_background:'Color',
  margin:'Margin',padding:'Padding',note_outputs:'Outputs',
  slide_bibliography:'On each slide',bibliography_enabled:'Bibliography',date_mode:'Date',publication_date:'Date',date_label:'Text',slide_bibliography_style:'Slide list style',all_columns:'Span columns',
  chapter_heading:'Heading',repeat_chapter_heading:'Repeat heading',
  chapter_start_mode:'Mode',chapter_start_layout:'Layout',chapter_start_highlight:'Highlight current chapter',
  presentation_contents_mode:'Mode',presentation_contents_layout:'Layout',presentation_contents_highlight:'Highlight current chapter',
  document_contents:'Show contents',document_contents_depth:'Depth',chapter_contents_outputs:'Outputs',chapter_contents_depth:'Depth',chapter_contents_highlight:'Highlight chapter',contents_scope:'Scope',contents_outputs:'Outputs',presentation_contents_depth:'Presentation depth',toc_depth:'Document depth'
};
export function ribbonFieldLabel(property,fallback=property.label) {
  if(SLIDE_ELEMENT_LABELS[property.key])return SLIDE_ELEMENT_LABELS[property.key];
  if(fallback!==property.label)return fallback;
  if(/^(presentation|document)_(view|tone)$/.test(property.key))return property.key.endsWith('_view')?'View':'Tone';
  if(/^(presentation|document)_media_(width|height)$/.test(property.key))return property.key.endsWith('_width')?'Width':'Height';
  if(/^(margin|padding)_(top|right|bottom|left)$/.test(property.key))return property.key.split('_').at(-1).replace(/^./,c=>c.toUpperCase());
  if(property.export?.path?.startsWith('theme.tones.'))return property.key.slice(6).replace(/^./,c=>c.toUpperCase());
  if(property.export?.path?.startsWith('layout.'))return ({mode:'Layout',gap:'Gap',gapCustom:'Custom gap',ratio:'Track ratio',columns:'Column tracks',rows:'Row tracks',place:'Placement'})[property.export.path.slice(7)]??fallback;
  return FIELD_LABELS[property.key]??fallback;
}
const FIELD_HELP={
  icon:'Enter a symbol or choose favicon to request /favicon.ico from the site when the page first opens. If unavailable, the default symbol remains.',
  include_in_toc:'Choose whether the Slide title appears in Chapter contents. Changing this leaves the Slide visible and preserves its Chapter in the Presentation roadmap.',
  chapter_start_mode:'Choose Presentation roadmap for Chapter titles only, Chapter contents for Slide titles in the current Chapter, or Both for the two lists. Off skips the automatic presentation slide. Use defaults to follow the applicable defaults.',
  document_contents:'Generate the main table of contents after the document title. Use a lecture-scoped Contents block if you want to place it elsewhere.',
  slide_background:'Solid slide color, for example #e9c46a. For an image or video, place its media in a separate block inside the Slide and assign the ll.Slide.Background tag. Set fit, position and opacity on that background block. Clear this color before using a background block; the exporter rejects both providers together. Block surface color is a separate Design setting.',
  background_opacity:'Opacity of the direct slide background, including its color. Use 0 for transparent, 1 for opaque, or 0.35 for 35% opacity. For media in an ll.Slide.Background block, set Opacity on that block instead.'
};
/** Width class of a ribbon input: code (a few characters), short (lengths, colours, numbers),
 * name (names and identifiers) or prose (a line of text that grows with the free width). */
const SHORT_FIELDS=new Set(['margin','padding','block_background','slide_background','document_language']);
const CODE_FIELDS=new Set(['port','code_language']);
const PROSE_FIELDS=new Set(['subtitle','footer_left','footer_center','footer_right','figure_caption','presentation_figure_caption','document_figure_caption','date_label','description','chapter_start_roadmap_heading','chapter_start_chapter_contents_heading','presentation_contents_roadmap_heading','presentation_contents_chapter_contents_heading','figure_reference','bibliography_style_custom','quote_author']);
export function ribbonFieldSize(property) {
  if(CODE_FIELDS.has(property.key))return 'code';
  if(property.validation==='length'||SHORT_FIELDS.has(property.key)||/^(margin|padding)_(top|right|bottom|left)$/.test(property.key)||property.type==='number'||property.validation==='color')return 'short';
  if(PROSE_FIELDS.has(property.key)||property.ui?.multiline)return 'prose';
  return ['default','url'].includes(property.type)||!property.type?'name':null;
}
/** Display-only defaults: native keys and the application's save values are unchanged. */
export function ribbonEmptyLabel(property,values={}) {
  if(property.key==='browser_initial')return 'Shown (default)';
  if(property.key==='presentation_contents_mode')return 'Use saved scope';
  if(property.key==='chapter_start_highlight'||property.key==='presentation_contents_highlight')return 'Yes (default)';
  if(property.key==='date_mode')return 'Auto';
  if(property.key==='date_format')return 'Default';
  if(/^footer_(left|center|right)$/.test(property.key))return 'Template default';
  if(property.key==='title_slide_style')return 'Inherit';
  if(property.key==='slide_variant')return 'Use defaults';
  if(property.type==='node'||property.type==='checkbox')return 'Not set';
  if(['source_type','contributor_role'].includes(property.key))return 'Choose…';
  const output=/^(presentation|document)_(view|tone)$/.exec(property.key);
  if(output&&values[output[2]]!=null&&values[output[2]]!==''&&values[output[2]]!=='inherit')return 'As Shared';
  if(property.export?.path?.startsWith('appearance.')||property.export?.path?.startsWith('layout.'))return 'Design default';
  return 'Use defaults';
}
export function ribbonSelectState(property,value,values={}) {
  const choices=property.choices?availableChoices(property,values,value):[{key:'true',label:'Yes'},{key:'false',label:'No'}];
  const concrete=['slide_type','visibility'].includes(property.key)?ribbonFallback(property,values):null;
  const inherited=value==='inherit'&&choices.some(c=>c.key==='inherit');
  return {choices:choices.filter(c=>c.key!=='inherit'||inherited),
    empty:concrete||property.key==='block_type'||inherited?null:{key:'',label:ribbonEmptyLabel(property,values)},
    value:value==null?concrete??'':String(value)};
}
export function ribbonChoiceLabel(property,key,fallback,value,values={}) {
  if(property.key==='visibility'){const label=VISIBILITY_LABELS[key]??fallback;return value==null&&key===ribbonSelectState(property,value,values).value?`${label} (default)`:label;}
  if(key==='inherit')return ribbonEmptyLabel(property);
  // add-date-format-setting: each format is shown by an example of today's date.
  if(property.key==='date_format')return formatDateExample(values.$today??new Date(),key);
  if(property.key==='slide_bibliography_style'&&key==='default'&&fallback===property.choices?.find(c=>c.key===key)?.label)return 'Standard';
  return SLIDE_ELEMENT_LABELS[property.key]?(key==='true'?'Hide':'Show'):fallback;
}
export function ribbonHelpProperty(property,values={}){
  if(property.validation==='json-artifact-list')return {...property,ui:{...property.ui,emptyLabel:'Inherit',help:'Order is preserved when you save the list.'}};
  const defaults=property.key==='slide_type'?'Standard is the normal export fallback. Showing it without a local marker writes nothing; an initialized Title stays local. Explicit template or Lecturer defaults may supply a different unset value. Reset removes the local override.':
    ['block_type','visibility'].includes(property.key)?'':
    'An empty value follows the applicable defaults; this is not an effective-export preview. Depending on this field, declared Chapter or Lecture defaults, the referenced DesignProfile, template/preset settings and Lecturer fallbacks can apply. Ordinary parent local styles are not inherited. As Shared is shown only when a local Shared value is present. A stored Inherit follows the same resolution without being removed until an explicit edit or reset.';
  if(property.key==='visibility')return {...property,choices:property.choices?.map(c=>({...c,label:VISIBILITY_LABELS[c.key]??c.label})),ui:{...property.ui,emptyLabel:VISIBILITY_LABELS[ribbonFallback(property,values)]+' (default)',help:'Local export visibility. Presentation only is the normal default for a Title Slide; Always is the normal default for other content. This is not an effective-output preview. Excluded ancestors and disabled lecture outputs still exclude this content; configured template or Lecturer defaults can also apply when unset. Export exclusion does not hide authored content in Logseq.'}};
  return {...property,choices:property.choices?.map(c=>({...c,label:ribbonChoiceLabel(property,c.key,c.label)})),ui:{...property.ui,emptyLabel:property.key==='title_slide_style'?'Inherit':property.key==='slide_type'?'Standard (normal fallback; no local override)':'No local override. Follow the applicable configured defaults.',help:[FIELD_HELP[property.key]??property.ui?.help,defaults].filter(Boolean).join(' ')}};
}
export function ribbonModel(schema,model,{active='tag',revealed=new Set(),showAll=false,pending={},split=new Set()}={}) {
  const types=model.types??model.values.$types??[],values=model.values;
  const candidates=schema.tags.filter(t=>types.includes(t.key)&&!t.abstract);
  const mostSpecific=candidates.filter(t=>!candidates.some(other=>other.key!==t.key&&typesIncludeParent(schema,other,t.key)));
  const label=mostSpecific.length===1?(mostSpecific[0].key==='app-component'?'App Component':mostSpecific[0].name.split('.').at(-1)):
    mostSpecific.length>1?'Type conflict':'Content';
  const contextual=model.context?.kind==='contextual';
  const titleStyleApplies=!contextual&&(types.includes('design-profile')||(types.includes('slide')&&values.slide_type==='title'));
  const all=model.all.filter(p=>!p.deprecated&&!ribbonFieldUsesNativeEditor(p.key)&&(p.key!=='title_slide_style'||titleStyleApplies));
  const position=p=>ribbonPlacement(p,values,types);
  // Linked settings show one control until the outputs differ or the author splits them.
  const links=types.includes('logo')?new Map():linkStates(all,model.storedValues??{},{split,revealed});
  const roles=new Map(),hiddenLinked=new Set();
  for(const link of links.values()){
    const visible=visibleLinkedKeys(link);
    for(const property of [...link.members.shared,...link.members.presentation,...link.members.document]){
      if(visible.has(property.key))roles.set(property.key,{link:link.setting.key,role:linkedRole(link,property)});
      else if(!revealed.has(property.key)&&!showAll)hiddenLinked.add(property.key);
    }
  }
  const header=all.filter(p=>!contextual&&['header','visibility'].includes(position(p).tab));
  const recovery=all.filter(p=>position(p).tab==='recovery');
  const fields=all.filter(p=>!['header','visibility','recovery'].includes(position(p).tab)&&!hiddenLinked.has(p.key)&&(showAll||revealed.has(p.key)||fieldIsRelevant(p,values)||roles.get(p.key)?.role==='linear'));
  const count=(items,state)=>items.filter(p=>state==='draft'?Object.hasOwn(pending,p.key):hasStoredValue(model.storedValues?.[p.key])).length;
  const tabs=RIBBON_TABS.map(t=>({...t,label:t.key==='tag'?label:t.label,
    setCount:count(all.filter(p=>position(p).tab===t.key),'set'),draftCount:count(all.filter(p=>position(p).tab===t.key),'draft'),
    fields:fields.filter(p=>position(p).tab===t.key)})).filter(t=>t.fields.length);
  const contextualTab=values.$content?.find(k=>['code','image','video','diagram','table'].includes(k));
  const preferred=contextual?contextualTab??'tag':types.includes('slide')?'slide':types.includes('group')?'layout':types.includes('block')&&!tabs.some(t=>t.key==='tag')?'appearance':'tag';
  const selected=tabs.some(t=>t.key===active)?active:tabs.some(t=>t.key===preferred)?preferred:tabs[0]?.key??null;
  const selectedFields=tabs.find(t=>t.key===selected)?.fields??[],groups=[];
  for(const property of selectedFields){const info=position(property);let group=groups.find(g=>g.key===info.key);if(!group){group={...info,fields:[],details:[],all:[]};groups.push(group);}group.all.push(property);group[info.detail?'details':'fields'].push(property);}
  const order=RIBBON_GROUP_ORDER[selected]??[],rank=g=>{const i=order.indexOf(g.label);return i<0?order.length:i;};
  groups.sort((a,b)=>rank(a)-rank(b));
  const arrangement=ribbonArrangement(groups,selected,types);
  const scopeOf=p=>roles.get(p.key)?.role==='linked'?'shared':p.export?.target??'shared';
  for(const group of groups){
    group.setCount=count(group.details,'set');group.draftCount=count(group.details,'draft');
    const scopes=new Set(group.all.filter(p=>roles.get(p.key)?.role!=='linear').map(scopeOf));
    group.target=group.label==='Size'?'rows':scopes.size===1?[...scopes][0]:'mixed';
    // A group folded into one detail shows no title that could carry the mark; its fields carry their own.
    if(!group.fields.length&&group.details.every(p=>position(p).detail===group.label))group.target='mixed';
    // One Set per output or Join per linked setting; View and Tone share a group.
    group.links=[...new Set(group.all.map(p=>roles.get(p.key)?.link).filter(Boolean))].map(key=>{const link=links.get(key);return {key,state:link.state,differs:link.differs,joinValue:link.joinValue,linear:link.linear};});
    if(group.links.length)group.link=group.links[0];
    group.line=['image','video','diagram'].includes(selected)&&group.label!=='Size'?(group.label==='Caption'?2:1):null;
  }
  return {label,tabs,active:selected,groups,arranged:arrangement,fields:groups.flatMap(g=>[...g.fields,...g.details]),header,recovery,visibility:header.find(p=>p.key==='visibility'),actions:[],
    roles,links,hiddenLinked,
    search:all.filter(p=>position(p).tab!=='recovery'&&(!contextual||!['header','visibility'].includes(position(p).tab))).map(property=>({property,label:property.label,active:fieldIsRelevant(property,values),hint:inactiveHint(property,schema,values),tab:position(property).tab}))};
}
/** Places each group of the open tab in a numbered row or in the column beside the rows.
 * Groups that the tab's arrangement does not list follow in one further row, in their order.
 * Returns false for tabs without an arrangement; their groups flow as whole groups. */
export function ribbonArrangement(groups,tab,types=[]){
  const publication=types.includes('publication')||types.includes('design-profile');
  const spec=(publication&&RIBBON_ROWS['publication:'+tab])||RIBBON_ROWS[tab];
  if(!spec)return false;
  const placed=new Map();
  spec.rows.forEach((labels,i)=>labels.forEach((label,j)=>placed.set(label,{row:i+1,at:j})));
  (spec.column??[]).forEach((label,j)=>placed.set(label,{column:true,at:j}));
  const used=[...new Set(groups.map(g=>placed.get(g.label)?.row).filter(Boolean))].sort((a,b)=>a-b);
  // Empty rows close up, so that the rows that remain are numbered 1, 2, ...
  const renumber=new Map(used.map((row,i)=>[row,i+1])),extra=used.length+1;
  for(const group of groups){const at=placed.get(group.label);group.column=Boolean(at?.column);group.arrangedRow=at?.column?null:at?renumber.get(at.row):extra;group.at=at?.at??99;}
  groups.sort((a,b)=>(a.column-b.column)||((a.arrangedRow??0)-(b.arrangedRow??0))||(a.at-b.at));
  return true;
}
/** Stored values of retired fields, retired choices and retired forms of a value, for the read-only notice. Display only:
 * the values stay in the graph and are removed only in Logseq's own property editor. */
export function ribbonRetiredValues(schema,diagnostics=[],storedValues={}){
  const text=v=>Array.isArray(v)?v.map(text).join(', '):v!=null&&typeof v==='object'?String(v.title??v['block/title']??v.id??''):String(v);
  return diagnostics.filter(d=>['RETIRED_NATIVE_FIELD','RETIRED_NATIVE_CHOICE','RETIRED_NATIVE_VALUE'].includes(d.code)).map(d=>{
    const p=schema.properties.find(p=>p.key===d.key);
    return {key:d.key,label:p?.label??d.key,value:d.choice??text(storedValues[d.key]),kind:d.code==='RETIRED_NATIVE_CHOICE'?'choice':'field'};
  });
}
/** Output scope of a field as rendered: linked controls apply to both outputs. */
export function ribbonFieldScope(ribbon,property){
  const role=ribbon.roles?.get(property.key)?.role;
  return role==='linked'?'shared':role==='linear'?'document':property.export?.target??'shared';
}
function typesIncludeParent(schema,tag,key,seen=new Set()) {
  if(seen.has(tag.key))return false;seen.add(tag.key);
  return tag.parents.some(p=>p===key||typesIncludeParent(schema,schema.tags.find(t=>t.key===p)??{key:p,parents:[]},key,seen));
}

const GALLERY=new Set(['slide_layout','layout_common','document_layout']);
const SWATCHES=new Set(['tone','presentation_tone','document_tone','default_block_tone']);
const SYMBOL_TOGGLES={page_break:'page-break',column_break:'column-break',all_columns:'span-columns',hide_title:'show-title',hide_header:'show-header',hide_footer:'show-footer',hide_chrome:'show-decoration',presentation_bullets:'bullets',document_bullets:'bullets',media_fit:'crop'};
// Media size modes are short words in a segmented control; help and search keep the full choice names.
// Header visibility segments are pictograms of the outputs; names stay in the accessible name, hover name and value word.
const SEGMENT_ICONS={visibility:{show:'output-both',presentation:'output-presentation',document:'output-document',hidden:'eye-off'},structure:{flat:'structure-flat',chapters:'structure-chapters'}};
const SEGMENT_WORDS={date_mode:{generation:'Auto',fixed:'Date',custom:'Text',none:'None'},presentation_media_size:{fit:'Fit',fill:'Fill',fixed:'Fixed',original:'Original'},document_media_size:{text:'Text width',original:'Original',fixed:'Fixed'}};
const asKey=v=>v==null||v===''?null:typeof v==='boolean'?String(v):String(v);
/** Normal fallback shown in neutral form, only where no configured scope can replace it. */
export function ribbonFallback(property,values={}){
  if(property.key==='browser_initial')return 'shown';
  if(property.key==='slide_type')return 'standard';
  if(property.key==='visibility')return values.$types?.includes('slide')&&values.slide_type==='title'?'presentation':'show';
  if(property.authoring?.defaultScopes?.length)return null;
  const effective=property.authoring?.defaults?.effective;
  return effective?.kind==='value'&&!Array.isArray(effective.value)?asKey(effective.value):null;
}
/** Control form, options and state for a choice or yes/no field. Display only. */
const OUTPUTS=[['presentation','Presentation'],['document','Document']];
/** Outputs as two toggles. The last output that is on cannot be turned off, No outputs is not
 * offered, and a stored No outputs is disclosed with its Reset route. */
export function ribbonOutputsControl(stored){
  const list=Array.isArray(stored)?stored.map(String):stored==null||stored===''?[]:[String(stored)];
  const local=list.length>0,none=list.includes('none'),current=local?list.filter(k=>k!=='none'):OUTPUTS.map(([k])=>k);
  const unknown=list.filter(k=>!['presentation','document','none'].includes(k));
  const options=OUTPUTS.map(([key,label])=>{const on=current.includes(key);return {key,label,icon:'output-'+key,on,
    locked:on&&current.length===1&&!none?'At least one output stays on':null};});
  const word=none?'No outputs':current.length===2?'Both':current[0]==='presentation'?'Presentation only':'Document only';
  return {form:'outputs',options,local,none,unknown,word:local?word:word+' · default',
    activate:key=>{const next=current.includes(key)?current.filter(k=>k!==key):[...current,key];return none?[key]:next.length?OUTPUTS.map(([k])=>k).filter(k=>next.includes(k)):undefined;}};
}
export function ribbonControl(property,values={},stored=values[property.key]){
  const key=property.key,value=asKey(stored),fallback=ribbonFallback(property,values);
  if(key==='outputs')return ribbonOutputsControl(stored);
  if(property.cardinality==='many')return {form:'list'};
  // A number with at most five integer values is a segmented control of those values.
  if(property.type==='number'&&property.integer&&property.min!=null&&property.max!=null&&property.max-property.min<=4){
    const options=[];for(let n=property.min;n<=property.max;n++)options.push({key:String(n),label:String(n),help:''});
    const unknown=value!=null&&!options.some(o=>o.key===value);
    return {form:'segments',options,value,fallback:options.some(o=>o.key===fallback)?fallback:null,local:value!=null,unknown,activate:choice=>choice===value?null:choice};
  }
  if(key==='halign'||key==='valign')return {form:'grid',axis:key==='halign'?'x':'y',value,fallback,local:value!=null};
  if(key==='media_fit')return {form:'toggle',icon:SYMBOL_TOGGLES.media_fit,on:(value??fallback)==='cover',value,fallback,local:value!=null,label:'Crop to fill',
    activate:()=>value!=null?null:fallback==='cover'?'contain':'cover',explicit:[{input:'cover',label:'Fill frame and crop edges'},{input:'contain',label:'Show whole image'}],unknown:value!=null&&!['cover','contain'].includes(value)};
  if(property.type==='checkbox'){
    const invert=Boolean(SLIDE_ELEMENT_LABELS[key]),current=value??fallback,flag=current==null?null:current==='true';
    return {form:'toggle',icon:SYMBOL_TOGGLES[key]??null,invert,on:flag==null?null:invert?!flag:flag,value,fallback,local:value!=null,
      activate:()=>value!=null?null:String(!(fallback==='true')),
      explicit:[{input:'true',label:ribbonChoiceLabel(property,'true','Yes')},{input:'false',label:ribbonChoiceLabel(property,'false','No')}]};
  }
  if(!property.choices||key==='block_type')return {form:property.choices?'list':null};
  const short=key==='visibility'?VISIBILITY_LABELS:SEGMENT_WORDS[key]??{},icons=SEGMENT_ICONS[key]??{};
  const options=availableChoices(property,values,stored).filter(c=>c.key!=='inherit'&&!c.legacy).map(c=>({key:c.key,label:short[c.key]??ribbonChoiceLabel(property,c.key,c.label),help:c.help??'',...icons[c.key]?{icon:icons[c.key]}:{},...key==='layout_common'&&PRESENTATION_ONLY_LAYOUTS.has(c.key)?{scope:'presentation'}:{}}));
  const form=GALLERY.has(key)?'gallery':SWATCHES.has(key)?'swatches':options.length>=2&&options.length<=5?'segments':'list';
  if(form==='list')return {form};
  const unknown=value!=null&&!options.some(o=>o.key===value);
  return {form,options,value,fallback:options.some(o=>o.key===fallback)?fallback:null,local:value!=null,unknown,
    activate:choice=>choice===value?null:choice};
}
