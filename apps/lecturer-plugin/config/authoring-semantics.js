/** M1-01 draft semantics. Independent of inspector disclosure and native labels. */
export function extendAuthoringSemantics(schema) {
  schema.version=33;
  for(const key of ['outputs','note_outputs']) {
    const p=schema.properties.find(p=>p.key===key);
    p.choices.push({key:'none',label:'No outputs',help:'Explicitly disables all outputs. Choose this value alone. An unset field uses export defaults.'});
    p.exclusiveChoices=['none'];
    p.ui={...p.ui,help:'Select targets, or No outputs alone. Clearing every choice removes the local override and uses export defaults.'};
  }
  Object.assign(schema.authoring,{version:3,status:'frozen',freeze:'M1-07',exportIntegration:'qualified',
    presence:{source:'raw native property membership, before host defaults',missing:'continue precedence',null:'invalid-if-present',emptyText:'invalid-if-present',false:'explicit',zero:'explicit',inherit:'continue precedence only on declared enum fields',none:'explicit; output sets use the exclusive none choice',emptyOutputSet:'encode as [none]; native [] is indistinguishable from absence'},
    activationEvaluation:'After field-wise precedence for this target; inactive values remain stored and do not contribute to output.',
    spacing:{representation:'typed shorthand plus optional side overrides; never JSON-path assignment',expansion:'CSS 1/2/3/4 portable length values, then explicit top/right/bottom/left override',precedence:'Resolve each side at each candidate level, then use the ordinary field precedence. A higher-priority shorthand beats lower-priority sides.',unsupported:'nonportable CSS expression requires presentation capability; never pass CSS through to Typst'},
    constraints:[{id:'overlay-layout-conflict',when:{property:'sequence_mode',equals:'overlay'},assert:{property:'effective-layout',oneOf:['flow']},diagnostic:'OVERLAY_LAYOUT_CONFLICT'},
      {id:'track-count',assert:'explicit track count equals visible direct children after visibility and note routing',fallback:'equal-positive-tracks',diagnostic:'LAYOUT_TRACK_COUNT'},
      {id:'view-kind',assert:'content choices on content nodes, table choices on table nodes',diagnostic:'VIEW_KIND_MISMATCH'}]});
  // Effective defaults are export behavior. They do not write graph properties.
  const fallback={footer_left:'{author}',footer_center:'{date}',footer_right:'{slide}',outputs:['presentation','document'],note_outputs:['presentation'],structure:'chapters',date_mode:'generation',
    numbering:'none',document_heading_numbering:'none',chapter_heading:'show',repeat_chapter_heading:'first',slide_type:'standard',visibility:'show',
    slide_layout:'flow',layout_common:'flow',document_layout:'flow',transition:'none',reveal_effect:'immediate',child_reveal:'with-parent',
    sequence_mode:'none',advance_mode:'manual',view:'plain',tone:'neutral',table_orientation:'columns',table_outputs:'both',
    table_density:'normal',table_width:'auto',table_columns:'auto',table_gap:'normal',table_label_width:'normal',
    table_image_position:'none',media_align:'center',media_fit:'contain',presentation_media_size:'fit',document_media_size:'text',media_shadow:'none',media_border:'none',
    bibliography_enabled:false,bibliography_style:'ieee',citation_style:'author-year',slide_bibliography:false,slide_bibliography_style:'default',
    bibliography_scope:'publication',document_columns:1,document_contents:true,document_contents_depth:2,chapter_contents:false,
    chapter_contents_outputs:'presentation',chapter_contents_depth:1,chapter_contents_highlight:true,chapter_contents_image_position:'right',
    contents_scope:'publication',contents_outputs:'both',presentation_contents_depth:1,toc_depth:2,contents_image_position:'right',
    chapter_start_layout:'side-by-side',chapter_start_highlight:true,
    presentation_contents_layout:'side-by-side',presentation_contents_highlight:true,
    toc_highlight:true,include_in_toc:true,layout_position:50,background_size:'cover',background_opacity:1,asset_mode:'auto',
    logo_use:'all',logo_slides:'all',background_fit:'cover',background_position:'center',background_media_opacity:1,background_video_loop:true,background_video_autoplay:true,
    font_scale:1,drawio_viewport:'none',drawio_padding:0,drawio_max_scale:1,drawio_min_scale:0.01,drawio_duration:0,drawio_easing:'ease',float_position:'none'};
  const active={};
  const eq=(property,equals)=>({property,equals}),one=(property,oneOf)=>({property,oneOf}),all=(...all)=>({all}),exists=property=>({property,exists:true});
  const assign=(keys,condition)=>keys.forEach(key=>active[key]=condition);
  active.browser_height=eq('browser_size','custom');
  const sourceOrLegacy=value=>({any:[{property:'browser_source',exists:false},eq('browser_source',value)]});
  active.browser_service=eq('browser_source','service');
  active.browser_url=sourceOrLegacy('website');
  active.project_source=eq('browser_source','code-server');
  const namedProject={all:[active.project_source,eq('project_source','project')]};
  active.project_directory={all:[sourceOrLegacy('code-server'),{any:[{property:'project_source',exists:false},eq('project_source','directory'),{property:'browser_source',exists:false}]}]};
  assign(['project_key','project_action'],namedProject);
  active.project_step={all:[namedProject,one('project_action',['add','replace'])]};
  assign(['port','domain_preset'],sourceOrLegacy('preview'));
  active.publication_date=eq('date_mode','fixed');active.date_label=eq('date_mode','custom');
  for(const [prefix,mode]of [['','slide_layout'],['shared_','layout_common'],['document_','document_layout']]) {
    const layout=one(mode,['stack','columns','rows','split-x','split-y','centered-stack']);
    active[`${prefix}layout_gap`]=layout;active[`${prefix}layout_gap_custom`]=all(layout,eq(`${prefix}layout_gap`,'custom'));
    active[`${prefix}layout_ratio`]=one(mode,['columns','rows','split-x','split-y']);
    active[`${prefix}column_tracks`]=one(mode,['columns','split-x']);
    active[`${prefix}row_tracks`]=one(mode,['rows','split-y']);
    active[`${prefix}placement`]=layout;
  }
  active.layout_position=eq('slide_layout','centered-stack');
  const animated={property:'reveal_effect',notOneOf:['immediate']};
  assign(['reveal_step','child_reveal'],animated);active.reveal_custom=eq('reveal_effect','custom');
  const sequence=one('sequence_mode',['slides','overlay']);active.advance_mode=sequence;
  active.advance_interval=all(sequence,eq('advance_mode','automatic'));active.animation_duration=eq('sequence_mode','overlay');
  active.callout_kind={property:'tone',exists:false};
  const rows={any:[eq('table_orientation','rows'),eq('table_merge_columns',true)]};
  assign(['table_label_width','table_image_column_width'],rows);active.table_soft_labels=all(rows,eq('view','table-showcase'));
  for(const part of ['shadow','border'])active[`media_${part}_custom`]=eq(`media_${part}`,'custom');
  // Publishing aliases the resolved figure.caption path to the shared key for activation.
  assign(['figure_label','figure_reference','figure_all_columns'],exists('figure_caption'));
  // Media size: dependent fields are active for their size choices; an unset size means the default.
  const sizeIs=(property,values)=>({any:[{property,exists:false},...values.map(v=>eq(property,v))]});
  assign(['presentation_media_preferred_height','presentation_media_min_height'],sizeIs('presentation_media_size',['fit','fill']));
  active.document_media_max_height=sizeIs('document_media_size',['text']);
  for(const target of ['presentation','document'])assign([`${target}_media_width`,`${target}_media_height`],eq(`${target}_media_size`,'fixed'));
  const fixedFrame=target=>all(eq(`${target}_media_size`,'fixed'),exists(`${target}_media_width`),exists(`${target}_media_height`));
  active.media_fit={any:[fixedFrame('presentation'),fixedFrame('document')]};
  active.drawio_viewport=eq('drawio_steps',true);
  assign(['drawio_padding','drawio_max_scale','drawio_min_scale','drawio_duration','drawio_easing'],all(eq('drawio_steps',true),eq('drawio_viewport','fit-visible')));
  assign(['bibliography_style','citation_style','slide_bibliography'],eq('bibliography_enabled',true));
  active.bibliography_style_custom=all(eq('bibliography_enabled',true),eq('bibliography_style','custom'));
  active.slide_bibliography_style=all(eq('bibliography_enabled',true),eq('slide_bibliography',true));
  active.document_contents_depth=eq('document_contents',true);
  assign(['chapter_contents_outputs','chapter_contents_depth','chapter_contents_highlight','chapter_contents_image'],eq('chapter_contents',true));
  active.chapter_contents_image_position=all(eq('chapter_contents',true),exists('chapter_contents_image'));
  active.contents_image_position=exists('contents_image');
  active.chapter_start_variant=one('chapter_start_mode',['roadmap','chapter-contents','both']);
  for(const prefix of ['chapter_start','presentation_contents']){
    active[prefix+'_layout']=eq(prefix+'_mode','both');
    active[prefix+'_highlight']=one(prefix+'_mode',['roadmap','both']);
    for(const [key,mode] of [['roadmap','roadmap'],['chapter_contents','chapter-contents']]){
      const heading=prefix+'_'+key+'_heading';
      // Lecture headings also provide defaults for individually placed lists.
      active[heading]=prefix==='chapter_start'?exists(heading):one(prefix+'_mode',[mode,'both']);
    }
  }
  const media=['image','video','diagram'];
  const content={};
  for(const p of schema.properties) {
    if(/^(?:presentation_|document_)?media_|^lightbox$/.test(p.key))content[p.key]=p.key==='lightbox'?['image','diagram']:media;
    if(/^code_/.test(p.key))content[p.key]=['code'];
    if(/^drawio_/.test(p.key))content[p.key]=['diagram'];
    if(p.key.startsWith('background_video_'))content[p.key]=['video'];
    if(p.key==='video_loop')content[p.key]=['video'];
  }
  // These scopes are deliberate defaults, never ordinary parent inheritance.
  const scopes={title_slide_style:['design-profile'],slide_variant:['publication','design-profile'],date_format:['publication','design-profile'],footer_left:['publication','design-profile'],footer_center:['publication','design-profile'],footer_right:['publication','design-profile'],transition:['publication','design-profile'],auto_animate:['publication','design-profile'],font_scale:['publication','design-profile'],
    document_columns:['publication','design-profile'],document_heading_numbering:['publication','design-profile'],bibliography_enabled:['publication','design-profile'],bibliography_style:['publication','design-profile'],
    bibliography_style_custom:['publication','design-profile'],citation_style:['publication','design-profile'],slide_bibliography:['publication','design-profile'],
    slide_bibliography_style:['publication','design-profile'],numbering:['publication','design-profile'],chapter_heading:['chapter'],repeat_chapter_heading:['chapter'],
    chapter_contents:['publication','design-profile'],chapter_contents_outputs:['publication','design-profile'],chapter_contents_depth:['publication','design-profile'],
    chapter_contents_highlight:['publication','design-profile'],chapter_contents_image:['publication','design-profile'],chapter_contents_image_position:['publication','design-profile'],
    chapter_start_mode:['publication','design-profile'],chapter_start_variant:['publication','design-profile'],chapter_start_layout:['publication','design-profile'],chapter_start_highlight:['publication','design-profile'],
    chapter_start_roadmap_heading:['publication','design-profile'],chapter_start_chapter_contents_heading:['publication','design-profile']};
  for(const p of schema.properties) {
    const targets=p.export.target==='shared'?['presentation','document']:[p.export.target];
    const defaultValue=p.key==='view'?{kind:'by-node-kind',values:{table:'table-plain'},otherwise:'plain'}:Object.hasOwn(fallback,p.key)?{kind:'value',value:fallback[p.key]}:p.type==='checkbox'?{kind:'value',value:false}:{kind:'unset'};
    p.authoring={status:p.key==='block_type'?'derived':p.deprecated?'retired':'implemented',targets,
      activation:active[p.key]??{always:true},contentKinds:content[p.key]??[],defaultScopes:scopes[p.key]??[],
      defaults:{initial:'tag.defaults plus explicit graph-scoped start preferences; write missing values only',native:p.nativeDefaultChoice??null,effective:defaultValue},
      presence:{empty:'missing-on-native-host',inherit:p.choices?.some(c=>c.key==='inherit')??false,exclusiveChoices:p.exclusiveChoices??[]},
      assignment:/^(margin|padding)(_|$)/.test(p.key)?{kind:'spacing',box:p.key.split('_')[0],component:p.key.split('_')[1]??'shorthand'}:{kind:'typed-field',path:p.export.path},
      units:p.type==='number'?p.key.endsWith('_interval')||p.key==='animation_duration'||p.key==='drawio_duration'?'milliseconds':p.key==='layout_position'?'percent':'number':p.validation==='length'?'target-qualified-length':'not-applicable'};
  }
  const asset=schema.properties.find(p=>p.key==='asset_mode');
  asset.ui.help='Choose how committed resources are materialized. Copy uses verified files; Symlink and Hybrid link only to Lecturer-owned immutable digest objects. Auto uses verified cache links or falls back to Copy. Mutable checkout links are forbidden.';
  const modes={copy:'Copy verified immutable bytes into this generation as regular files.',symlink:'Link only to Lecturer-owned immutable digest objects; fail if verified cache links are unavailable.',hybrid:'Copy generated or transformed files and link reusable immutable digest objects; fail if required links are unavailable.',auto:'Use verified immutable-cache links when supported, otherwise copy. Record the effective mode and reason.'};
  for(const c of asset.choices)c.help=modes[c.key];
  asset.authoring.materialization={contract:'capability-materialization-v1',requestedValues:['copy','symlink','hybrid','auto'],mutableSourceLinks:false,immutableCacheRequiredForLinks:true,explicitLinkFailure:'IMMUTABLE_LINK_UNAVAILABLE'};
}
