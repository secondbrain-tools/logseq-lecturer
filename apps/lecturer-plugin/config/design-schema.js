/** Additive authoring contract. Native keys and choice UUIDs survive upgrades.
 * export describes intent for the Lecturer app; it does not claim
 * that the current Python exporter consumes these native properties.
 */
export const VIEW_CHOICES = [
  ...['plain','card','callout','statement','hero'].map(key=>({key,label:key[0].toUpperCase()+key.slice(1),kinds:['content']})),
  ...['plain','band','panel','lane','card','showcase','step','tag','outline'].map(name=>({key:`table-${name}`,label:`Table: ${name[0].toUpperCase()+name.slice(1)}`,kinds:['table']})),
  ...['support','compact','definition','example','question','quote','panel','compare','flow','timeline','split','table'].map(key=>({key,label:`Legacy: ${key}`,legacy:true}))
];
export const TONE_CHOICES = ['neutral','info','success','warning','danger','important','tip','question','exercise','solution','definition','example','summary','caution','failure'].map(key=>({key,label:key[0].toUpperCase()+key.slice(1),legacy:['caution','failure'].includes(key)}));
/** The Slide variants of the authoring contract; a Template lists those it supports. */
export const SLIDE_VARIANTS=[['standard','Standard'],['inverse','Inverse']];
const layouts=['flow','stack','columns','rows','split-x','split-y','centered-stack'];
/** One name per layout for every type; the Slide's `slide_layout` in schema.js uses the same names. */
export const LAYOUT_LABELS={flow:'Flow',stack:'Stack',columns:'Columns',rows:'Rows','split-x':'Side by side','split-y':'Top and bottom','centered-stack':'Centered stack'};
const layoutPairs=values=>values.map(key=>({key,label:LAYOUT_LABELS[key]}));
const pairs = values => values.map(v=>Array.isArray(v)?{key:v[0],label:v[1]}:{key:v,label:v[0].toUpperCase()+v.slice(1)});
const eq=(property,equals)=>({property,equals});
const any=(property,values)=>({any:values.map(v=>eq(property,v))});
const all=(...conditions)=>({all:conditions});
const contexts=['slide','chapter','publication'];

export function extendDesignSchema(schema) {
  schema.version=5;
  schema.authoring={version:1,stage:'authoring-first',exportIntegration:'qualified',
    resolution:['local-target','local-shared','nearest-type-default','publication-default','design-profile','template','lecturer'],
    nonInheriting:['kind','view','tone','layout','reveal_step'],
    contentKinds:['image','code','video','diagram','math','table'],
    compatibility:'Preserve existing identities, content, inactive fields and unknown values. No automatic content migration.'};
  const byKey=key=>schema.properties.find(p=>p.key===key);
  const attach=(keys,field)=>{for(const key of keys){const t=schema.tags.find(t=>t.key===key);if(t&&!t.properties.includes(field))t.properties.push(field);}};
  const add=(key,label,type,group,tags,extra={})=>{
    const {target='shared',path=key,legacy=[],ui={},...rest}=extra;
    const p={key,label,type,cardinality:'one',...rest,export:{target,path,legacy},ui:{group,order:70,inline:Boolean(ui.showWhen)&&!ui.advanced,hideWhenEmpty:true,emptyLabel:'Standard / no local override',...ui}};
    schema.properties.push(p);attach(tags,key);return p;
  };
  const text=(key,label,group,tags,extra)=>add(key,label,'default',group,tags,extra);
  const flag=(key,label,group,tags,extra)=>add(key,label,'checkbox',group,tags,extra);
  const number=(key,label,group,tags,extra)=>add(key,label,'number',group,tags,extra);
  const choice=(key,label,values,group,tags,extra={})=>text(key,label,group,tags,{choices:typeof values[0]==='object'&&!Array.isArray(values[0])?values:pairs(values),...extra});
  const content=['block','slide'];
  const defaults=['design-profile','publication','chapter'];
  for(const [key,name,description]of [
    ['group','Group','A container whose direct children can have their own nested layouts.'],
    ['table','Table','An outline table. Orientation and cell transformations are independent of its View.'],
    ['contents','Contents','A generated table of contents for the current lecture.'],
    ['bibliography','Bibliography','An explicitly placed source list. Citation processing is configured on the lecture.']
  ])schema.tags.push({key,name:`Block.${name}`,selectorLabel:name,parents:['block'],contexts,properties:[],description});
  // Media roles inherit Block controls, never the structural Slide type.
  for(const [key,name,label,description] of [
    ['slide-background','Slide.Background','Slide background','Use this block’s single image or video as the nearest enclosing slide’s background. It is removed from the content layout and omitted from document output.'],
    ['block-background','Block.Background','Block background','Use this block’s single image or video as its parent content block’s background. It is removed from the content layout and omitted from document output.']
  ])schema.tags.push({key,name,selectorLabel:label,parents:['block'],contexts:['slide'],properties:[],description});
  const backgrounds=['slide-background','block-background'];
  choice('background_fit','Background media fit',['cover','contain','auto'],'Background',backgrounds,{target:'presentation',path:'background.fit',ui:{inline:true,order:10,help:'Cover fills the target and may crop; Contain shows the complete image or video; Auto keeps its natural size.'}});
  choice('background_position','Background position',['center','top','bottom','left','right','top-left','top-right','bottom-left','bottom-right'],'Background',backgrounds,{target:'presentation',path:'background.position',ui:{inline:true,order:11,help:'Anchor the background image or video inside its slide or parent block.'}});
  number('background_media_opacity','Background media opacity','Background',backgrounds,{target:'presentation',path:'background.opacity',min:0,max:1,ui:{inline:true,order:12,help:'Background opacity from 0 (transparent) to 1 (opaque). Content stays fully opaque.'}});
  for(const [key,label,path]of [['background_video_loop','Loop background video','background.loop'],['background_video_autoplay','Autoplay background video','background.autoplay']])flag(key,label,'Background',backgrounds,{target:'presentation',path,ui:{content:['video'],inline:true,help:'Background videos are always muted. Unset means enabled; an explicit No disables this option. Playback pauses when the slide or reveal step is hidden.'}});
  // place-logos-in-template-slots: one image on the Design profile page; never content of a Lecture.
  schema.tags.push({key:'logo',name:'DesignProfile.Logo',selectorLabel:'Logo',parents:['block'],contexts:['design-profile'],properties:[],description:'Use this block’s single image as the logo of every Lecture that refers to the Design profile. Place the block directly under the Design profile.'});
  choice('logo_use','Use for',[['all','All'],['title','Title Slide'],['corner','Corner']],'Logo',['logo'],{path:'logo.use',ui:{inline:true,order:10}});
  choice('logo_slides','Slides',[['all','All'],['light','Light'],['dark','Dark']],'Logo',['logo'],{path:'logo.slides',ui:{inline:true,order:11}});
  for(const key of ['callout','question','exercise'])schema.tags.find(t=>t.key===key).legacy=true;

  choice('view','View',VIEW_CHOICES,'Appearance',content,{path:'appearance.view',legacy:['view'],ui:{inline:true,inlineTypes:['block'],order:20}});
  choice('tone','Tone',TONE_CHOICES,'Appearance',content,{path:'appearance.tone',legacy:['block.tone.*'],ui:{inline:true,inlineTypes:['block'],order:22,help:'Optional emphasis, independent of a local View. Standard leaves the choice to design defaults.'}});
  for(const [prefix,label,target]of [['presentation','Presentation','presentation'],['document','Document','document']]) {
    choice(`${prefix}_view`,`${label} view`,VIEW_CHOICES,'Output overrides',content,{target,path:'appearance.view',legacy:[`${target==='presentation'?'p':'d'}.view`],ui:{advanced:true}});
    choice(`${prefix}_tone`,`${label} tone`,TONE_CHOICES,'Output overrides',content,{target,path:'appearance.tone',ui:{advanced:true}});
  }
  // Retain slide_layout and its presentation meaning. Shared/document layouts
  // are separate fields, not a reinterpretation of a released native identity.
  byKey('slide_layout').choices.push(...layoutPairs(['centered-stack']));
  attach(['block'],'slide_layout');
  for(const key of ['placement','column_tracks','row_tracks'])attach(['block'],key);
  byKey('slide_layout').ui={help:'Presentation layout. Use Shared layout for both outputs; a local presentation choice overrides it.',contentContainer:true,inlineTypes:['slide','group']};
  choice('layout_common','Shared layout',layoutPairs(layouts),'Layout',content,{path:'layout.mode',ui:{contentContainer:true}});
  choice('document_layout','Document layout',layoutPairs(layouts.filter(x=>x!=='centered-stack')),'Output overrides',content,{target:'document',path:'layout.mode',ui:{advanced:true,contentContainer:true}});
  for(const [prefix,target,mode]of [['','presentation','slide_layout'],['shared_','shared','layout_common'],['document_','document','document_layout']]) {
    const title=prefix==='shared_'?'Shared ':prefix==='document_'?'Document ':'';
    const active=any(mode,layouts.filter(x=>x!=='flow'));
    choice(`${prefix}layout_gap`,`${title}layout gap`,['none','small','medium','large','custom'],'Layout',content,{target,path:'layout.gap',ui:{showWhen:active}});
    text(`${prefix}layout_gap_custom`,`${title}custom gap`,'Layout',content,{target,path:'layout.gapCustom',legacy:prefix?[]:['p.gap'],ui:{showWhen:all(active,eq(`${prefix}layout_gap`,'custom'))}});
    choice(`${prefix}layout_ratio`,`${title}track ratio`,[['equal','Equal'],['one-two','1 : 2'],['two-one','2 : 1'],['custom','Custom tracks']],'Layout',content,{target,path:'layout.ratio',ui:{showWhen:any(mode,['columns','rows','split-x','split-y'])}});
    if(prefix) {
      text(`${prefix}column_tracks`,`${title}column tracks`,'Layout',content,{target,path:'layout.columns',ui:{showWhen:any(mode,['columns','split-x'])}});
      text(`${prefix}row_tracks`,`${title}row tracks`,'Layout',content,{target,path:'layout.rows',ui:{showWhen:any(mode,['rows','split-y'])}});
      choice(`${prefix}placement`,`${title}placement`,['start','center','end','stretch'],'Layout',content,{target,path:'layout.place',ui:{showWhen:active}});
    }
  }
  number('layout_position','Stack position (%)','Layout',content,{target:'presentation',path:'layout.position',min:0,max:100,legacy:['p.layout-position'],ui:{showWhen:eq('slide_layout','centered-stack')}});
  for(const [key,values]of [['halign',['left','center','right','stretch']],['valign',['top','center','bottom','stretch']]])choice(key,key==='halign'?'Horizontal placement':'Vertical placement',values,'Layout',content,{target:'presentation',path:`layout.${key}`,legacy:[`p.${key}`],ui:{advanced:true}});

  choice('table_orientation','Table structure',[['columns','Children are columns'],['rows','Children are rows']],'Table',['table'],{path:'table.orientation',legacy:['b.as-table.row-first','p.as-table.row-first','d.as-table.row-first'],ui:{inline:true,order:21}});
  choice('table_outputs','Table outputs',[['both','Both outputs'],['presentation','Presentation only'],['document','Document only']],'Table',['table'],{path:'table.outputs',legacy:['b.as-table','p.as-table','d.as-table'],ui:{help:'Where to transform the outline into a table. Other outputs keep the outline.'}});
  choice('table_density','Table density',['normal','compact'],'Table',['table'],{path:'table.density'});
  choice('table_width','Table width',['auto','full','readable','medium','narrow','fit'],'Table',['table'],{path:'table.width'});
  choice('table_columns','Table column widths',['auto','equal'],'Table',['table'],{path:'table.columns'});
  choice('table_gap','Table spacing',['normal','large','compact'],'Table',['table'],{path:'table.gap'});
  choice('table_label_width','Row label width',['normal','wide','narrow'],'Table',['table'],{path:'table.labelWidth',ui:{showWhen:eq('table_orientation','rows')}});
  flag('table_merge_rows','Combine body rows','Table',['table'],{path:'table.mergeRows',legacy:['b.as-table.dual-row','p.as-table.dual-row','d.as-table.dual-row'],ui:{advanced:true,help:'Keeps the first visible row and combines the remaining rows. Changes the table structure.'}});
  flag('table_merge_columns','Combine body columns','Table',['table'],{path:'table.mergeColumns',legacy:['b.as-table.dual-column','p.as-table.dual-column','d.as-table.dual-column'],ui:{advanced:true,help:'Uses row orientation and combines body columns after row combination. Dedicated image columns stay separate.'}});
  choice('table_image_position','Table image position',[
    {key:'none',label:'Keep images in cells'},{key:'before-title',label:'Before title'},{key:'after-title',label:'After title'},
    {key:'bottom',label:'Bottom',when:all(eq('table_orientation','columns'),{any:[eq('table_merge_columns',false),{property:'table_merge_columns',exists:false}]})},
    {key:'right',label:'Right',when:{any:[eq('table_orientation','rows'),eq('table_merge_columns',true)]}}
  ],'Table',['table'],{path:'table.imagePosition',legacy:['b.as-table.image-position','p.as-table.image-position','d.as-table.image-position']});
  text('table_image_column_width','Table image column width','Table',['table'],{path:'table.imageColumnWidth',legacy:['b.as-table.image-column-width','p.as-table.image-column-width','d.as-table.image-column-width'],ui:{advanced:true,showWhen:{any:[eq('table_orientation','rows'),eq('table_merge_columns',true)]}},validation:'length'});
  flag('table_soft_labels','Soft table labels','Table',['table'],{path:'table.softLabels',ui:{showWhen:all(eq('view','table-showcase'),eq('table_orientation','rows'))}});
  flag('table_default_bullets','Use default table bullets','Table',['table'],{path:'table.defaultBullets'});
  text('table_custom_classes','Additional table classes','Compatibility',['table'],{target:'presentation',path:'table.classes',ui:{advanced:true,help:'Keeps custom CSS classes. Built-in table designs are selected through View.'}});

  const effects=['fade-out','fade-down','fade-left','fade-right','fade-in-then-semi-out','grow','shrink','strike','highlight-red','highlight-green','highlight-blue','highlight-current-red','highlight-current-green','highlight-current-blue','semi-fade-out','custom'];
  byKey('reveal_effect').choices.push(...pairs(effects));
  const animated=any('reveal_effect',byKey('reveal_effect').choices.filter(c=>c.key!=='immediate').map(c=>c.key));
  byKey('reveal_step').ui={showWhen:animated};byKey('child_reveal').ui={showWhen:animated};
  text('reveal_custom','Custom reveal effect','Animation',['block'],{target:'presentation',path:'reveal.custom',legacy:['p.fragment'],ui:{showWhen:eq('reveal_effect','custom')}});
  flag('auto_animate','Auto-Animate','Animation',['slide','publication','design-profile'],{target:'presentation',path:'transition.autoAnimate',legacy:['p.autoanimate'],ui:{advanced:true}});
  for(const key of ['sequence_mode','advance_mode','advance_interval','animation_duration'])attach(['group','block'],key);

  const image={content:['image','video','diagram']},code={content:['code']},diagram={content:['diagram']};
  // Media size: one choice per output answers "how large"; Media cropping answers
  // what happens when a fixed frame and the picture differ in proportions.
  const unsetOr=(property,values)=>({any:[{property,exists:false},...values.map(v=>eq(property,v))]});
  const fixed=target=>all(eq(`${target}_media_size`,'fixed'),{property:`${target}_media_width`,exists:true},{property:`${target}_media_height`,exists:true});
  choice('presentation_media_size','Presentation media size',[['fit','Fit to slide'],['fill','Fill free space'],['fixed','Fixed size'],['original','Original size']],'Media',content,{target:'presentation',path:'media.size',ui:{...image,help:'Fit to slide starts at the preferred height and gives up height before the text on a full slide is made smaller. Fill free space also grows into free height. Fixed size uses the width and height you set. Original size uses the size of the file. All sizes stay within the column.'}});
  choice('document_media_size','Document media size',[['text','Text width'],['original','Original size'],['fixed','Fixed size']],'Media',content,{target:'document',path:'media.size',ui:{...image,help:'Text width fills the text column up to the maximum height. Original size uses the size of the file. Fixed size uses the width and height you set.'}});
  text('presentation_media_preferred_height','Presentation media preferred height','Media',content,{target:'presentation',path:'media.preferredHeight',validation:'length',ui:{...image,showWhen:unsetOr('presentation_media_size',['fit','fill']),help:'The height at which the medium starts before it adapts to the slide, for example 300px or 12em. Default: set by the template (500px in Suite Default).'}});
  text('presentation_media_min_height','Presentation media minimum height','Media',content,{target:'presentation',path:'media.minHeight',validation:'length',ui:{...image,showWhen:unsetOr('presentation_media_size',['fit','fill']),help:'The smallest height the medium may use on a full slide, for example 6em or 30%. Percentages refer to the available content height. Default: 25%.'}});
  text('document_media_max_height','Document media maximum height','Media',content,{target:'document',path:'media.maxHeight',validation:'length',ui:{...image,showWhen:unsetOr('document_media_size',['text']),help:'The largest height at Text width, for example 80mm or 40%. Percentages refer to the page body height. Default: set by the template (50% in Suite Default).'}});
  for(const target of ['presentation','document'])for(const dimension of ['width','height'])text(`${target}_media_${dimension}`,`${target==='presentation'?'Presentation':'Document'} media ${dimension}`,'Media',content,{target,path:`media.${dimension}`,legacy:[`${target==='presentation'?'p':'d'}.${dimension}`],validation:'length',ui:{...image,showWhen:eq(`${target}_media_size`,'fixed'),help:`The ${dimension} of a Fixed size. With only one of width and height set, the other follows the picture's proportions.`}});
  choice('media_fit','Media cropping',[{key:'contain',label:'Show whole image'},{key:'cover',label:'Fill frame and crop edges'},{key:'natural',label:'Natural (retired)',legacy:true}],'Media',content,{path:'media.fit',ui:{...image,showWhen:{any:[fixed('presentation'),fixed('document')]},help:'Applies when Fixed size has both width and height and the frame has other proportions than the picture. Show whole image keeps the picture complete; Fill frame and crop edges fills the frame and cuts off the edges.'}});
  for(const [key,label,values]of [
    ['media_align','Media alignment',['left','center','right']],
    ['media_shadow','Media shadow',['none','standard','custom']],['media_border','Media border',['none','standard','custom']]
  ])choice(key,label,values,'Media',content,{path:`media.${key.replace('media_','')}`,legacy:key==='media_align'?['p.align','d.image-align']:key==='media_shadow'?['p.shadow']:key==='media_border'?['p.border','d.border']:[],ui:image});
  // Retired by Media size (unify-media-sizing): definitions and stored values survive, never evaluated.
  for(const [key,label]of [['media_width','Media width'],['media_height','Media height']])text(key,label,'Media',content,{path:`media.${key.replace('media_','')}`,ui:image,validation:'length'});
  choice('presentation_media_autoscale','Presentation media autoscale',[['off','Off'],['shrink','Shrink first'],['fill','Fill space']],'Media',content,{target:'presentation',path:'media.autoscale',ui:image});
  for(const part of ['shadow','border'])text(`media_${part}_custom`,`Custom media ${part}`,'Media',content,{target:'presentation',path:`media.${part}Custom`,ui:{...image,showWhen:eq(`media_${part}`,'custom')}});
  text('media_blend','Media blend mode','Media',content,{target:'presentation',path:'media.blend',legacy:['p.blendmode'],ui:{...image,advanced:true}});
  flag('lightbox','Image lightbox','Media',content,{target:'presentation',path:'media.lightbox',legacy:['p.lightbox'],ui:{content:['image','diagram']}});
  flag('video_loop','Loop video','Media',content,{target:'presentation',path:'media.loop',legacy:['p.video-loop'],ui:{content:['video']}});
  flag('code_line_numbers','Code line numbers','Code',content,{path:'code.lineNumbers',legacy:['p.line-numbers'],ui:code});
  text('code_highlights','Code highlighted lines','Code',content,{path:'code.highlights',legacy:['p.line-numbers'],validation:'line-ranges',ui:{...code,help:'For example 1,3-5. Separate presentation steps with |, e.g. 1-3|5-8.'}});
  for(const [key,label,legacy]of [['code_width','Code width','p.code-width'],['code_max_height','Code maximum height','p.code-max-height']])text(key,label,'Code',content,{target:'presentation',path:`code.${key.replace('code_','')}`,legacy:[legacy],validation:'length',ui:code});
  text('code_break_lines','Document code breaks','Code',content,{target:'document',path:'code.breakLines',legacy:['d.break-lines'],ui:{...code,help:'Preserve the Lecturer line-break specification for paginated code.'}});
  text('figure_caption','Figure caption','Figure',content,{path:'figure.caption',legacy:['b.fig','p.fig','d.fig']});
  for(const [target,label] of [['presentation','Presentation'],['document','Document']])
    text(target+'_figure_caption',label+' figure caption','Figure',content,{target,path:'figure.caption'});
  const captionPresent=(...keys)=>({any:keys.map(property=>({property,exists:true}))});
  for(const [key,label,suffix]of [['figure_label','Figure reference label','fig-label'],['figure_reference','Figure reference text','fig-ref-text']])text(key,label,'Figure',content,{path:`figure.${key.replace('figure_','')}`,legacy:[`b.${suffix}`,`p.${suffix}`,`d.${suffix}`],ui:{showWhen:captionPresent('figure_caption','presentation_figure_caption','document_figure_caption')}});
  flag('figure_all_columns','Figure across document columns','Figure',content,{target:'document',path:'figure.allColumns',legacy:['d.fig-both-cols'],ui:{showWhen:captionPresent('figure_caption','document_figure_caption')}});
  flag('drawio_steps','Reveal diagram layers','Diagram',content,{target:'presentation',path:'diagram.steps',legacy:['p.drawio-step-reveal'],ui:diagram});
  choice('drawio_viewport','Diagram viewport',['none','fit-visible'],'Diagram',content,{target:'presentation',path:'diagram.viewport',legacy:['p.drawio-viewport'],ui:{...diagram,showWhen:eq('drawio_steps',true)}});
  for(const [key,label,min,max]of [['padding','Diagram viewport padding',0,1],['max_scale','Diagram maximum zoom',0.01,undefined],['min_scale','Diagram minimum zoom',0.01,undefined],['duration','Diagram animation duration (ms)',0,undefined]])number(`drawio_${key}`,label,'Diagram',content,{target:'presentation',path:`diagram.${key}`,min,max,legacy:[`p.drawio-viewport-${key.replaceAll('_','-')}`],ui:{...diagram,showWhen:all(eq('drawio_steps',true),eq('drawio_viewport','fit-visible'))}});
  choice('drawio_easing','Diagram animation easing',['ease','linear','ease-in','ease-out','ease-in-out'],'Diagram',content,{target:'presentation',path:'diagram.easing',legacy:['p.drawio-viewport-easing'],ui:{...diagram,showWhen:all(eq('drawio_steps',true),eq('drawio_viewport','fit-visible'))}});

  flag('bibliography_enabled','Bibliography enabled','Sources',['publication','design-profile'],{path:'sources.enabled',legacy:['b.bibliography']});
  choice('bibliography_style','Bibliography style',['ieee','apa','mla','harvard','chicago-author-date','custom'],'Sources',['publication','design-profile'],{target:'document',path:'sources.style',legacy:['b.bibliography-style']});
  text('bibliography_style_custom','Custom bibliography style','Sources',['publication','design-profile'],{target:'document',path:'sources.styleCustom',ui:{showWhen:eq('bibliography_style','custom')}});
  choice('citation_style','Citation markers',[['author-year','Author and year'],['numeric','Numbers']],'Sources',['publication','design-profile'],{target:'presentation',path:'sources.citationStyle',legacy:['b.citation-key-style']});
  flag('slide_bibliography','Sources on each slide','Sources',['publication','slide','design-profile'],{target:'presentation',path:'sources.slideList',legacy:['p.slide-bibliography']});
  choice('slide_bibliography_style','Slide source list style',['default','minimal','title-first','title-first-minimal'],'Sources',['publication','slide','design-profile'],{target:'presentation',path:'sources.slideStyle',legacy:['p.slide-bibliography-style']});
  choice('bibliography_scope','Source list scope',[['publication','Lecture'],'chapter','slide'],'Sources',['bibliography'],{path:'sources.scope',ui:{inline:true}});
  number('toc_depth','Contents depth','Contents',['contents'],{target:'document',path:'contents.depth',min:1,integer:true,ui:{inline:true}});
  flag('toc_highlight','Highlight current chapter','Contents',['contents'],{target:'presentation',path:'contents.highlight',ui:{inline:true}});
  flag('include_in_toc','Include in contents','Slide',['slide'],{target:'presentation',path:'slide.toc',legacy:['p.toc']});

  for(const key of ['page_break','document_columns'])attach(['block','slide','publication'],key);
  flag('column_break','Column break before','Document',content,{target:'document',path:'document.columnBreak',legacy:['d.colbreak']});
  flag('all_columns','Span document columns','Document',content,{target:'document',path:'document.allColumns',legacy:['d.all-columns']});
  text('document_language','Document language','Document',['publication','design-profile'],{target:'document',path:'document.language',legacy:['d.lang','d.language','b.lang','b.language']});
  flag('presentation_bullets','Presentation bullets','Text',content,{target:'presentation',path:'text.bullets',legacy:['p.bullets']});
  flag('document_bullets','Document outline bullets','Text',content,{target:'document',path:'text.bullets',legacy:['d.bullets','d.outline']});
  number('font_scale','Presentation font scale','Text',[...content,'publication','design-profile'],{target:'presentation',path:'text.fontScale',min:0.01,legacy:['p.font-scale','b.font-scale']});
  text('font_size','Presentation font size','Text',content,{target:'presentation',path:'text.fontSize',legacy:['p.font-size'],validation:'length'});
  for(const part of ['margin','padding']) {
    text(part,part==='margin'?'Outer spacing':'Inner spacing','Spacing',content,{target:'presentation',path:`box.${part}`,legacy:[`p.${part}`],ui:{advanced:true}});
    for(const side of ['top','right','bottom','left'])text(`${part}_${side}`,`${part[0].toUpperCase()+part.slice(1)} ${side}`,'Spacing',content,{target:'presentation',path:`box.${part}.${side}`,legacy:[`p.${part}-${side}`],ui:{advanced:true}});
  }
  text('block_background','Block background','Appearance',content,{target:'presentation',path:'box.background',legacy:['p.background'],ui:{advanced:true}});
  text('slide_background','Slide background','Slide',['slide'],{target:'presentation',path:'slide.background',ui:{help:'Solid color of the Slide, for example #e9c46a. An image or video is a separate ll.Slide.Background block inside the Slide. A block surface uses Block background.'}});
  choice('background_size','Background fit',['contain','cover','auto'],'Slide',['slide'],{target:'presentation',path:'slide.backgroundSize',legacy:['p.background-size']});
  number('background_opacity','Background opacity','Slide',['slide'],{target:'presentation',path:'slide.backgroundOpacity',min:0,max:1,legacy:['p.background-opacity']});
  for(const [key,label]of [['hide_title','Hide slide title'],['hide_header','Hide chapter header'],['hide_footer','Hide footer'],['hide_chrome','Hide decoration'],['bare','Bare slide'],['expand_height','Expand content height']])flag(key,label,'Slide',['slide'],{target:'presentation',path:`slide.${key}`,legacy:[`p.${key.replaceAll('_','-')}`],ui:{advanced:true}});
  text('position','Custom block position','Compatibility',content,{target:'presentation',path:'position.css',legacy:['p.position'],ui:{advanced:true}});
  choice('float_position','Floating position',['none','top-left','top-right','bottom-left','bottom-right'],'Compatibility',content,{target:'presentation',path:'position.float',legacy:['p.float'],ui:{advanced:true}});
  number('legacy_column_width','Legacy column weight','Compatibility',['block'],{target:'presentation',path:'legacy.columnWidth',min:0.01,legacy:['p.col'],ui:{advanced:true}});
  text('legacy_properties','Additional Lecturer properties','Compatibility',['block','slide','publication','design-profile'],{path:'legacy.properties',ui:{advanced:true,multiline:true,help:'One property:: value per line for existing custom extensions. Kept verbatim for a future adapter; not executed by this extension.'}});

  // Explicit type defaults are different from local settings and Start values.
  for(const [key,label,values,path]of [
    ['default_block_view','Default block view',VIEW_CHOICES.filter(c=>c.kinds?.includes('content')),'defaults.block.view'],
    ['default_table_view','Default table view',VIEW_CHOICES.filter(c=>c.kinds?.includes('table')),'defaults.table.view'],
    ['default_block_tone','Default block tone',TONE_CHOICES.filter(c=>!c.legacy),'defaults.block.tone'],
    ['default_slide_layout','Default slide layout',layoutPairs(layouts),'defaults.slide.layout'],
    ['default_block_layout','Default block layout',layoutPairs(layouts),'defaults.block.layout']
  ])choice(key,label,values,'Design defaults',defaults,{path,ui:{advanced:true}});
  for(const [key,label]of [['theme_font','Theme font family'],['theme_accent','Theme accent color'],['theme_background','Theme background color'],['theme_text','Theme text color'],['theme_spacing','Theme spacing unit'],['theme_radius','Theme corner radius']])text(key,label,'Theme',['design-profile'],{path:`theme.${key.replace('theme_','')}`});
  for(const {key:tone} of TONE_CHOICES.filter(c=>!c.legacy&&c.key!=='neutral'))text(`theme_${tone}`,`Theme ${tone} color`,'Theme',['design-profile'],{path:`theme.tones.${tone}`,ui:{advanced:true}});
  text('theme_extensions','Additional theme tokens','Theme',['design-profile'],{path:'theme.extensions',validation:'json-object',ui:{advanced:true,multiline:true,help:'JSON object for template-specific tokens. Treated as data, never executed.'}});
  for(const [key,label]of [['template_id','Template ID'],['apps','Apps'],['plugins','Plugins'],['plugins_add','Additional plugins'],['plugins_remove','Excluded plugins'],['runtimes','Runtimes'],['runtimes_add','Additional runtimes'],['runtimes_remove','Excluded runtimes']])text(key,label,'Composition',['design-profile','publication'],{path:`composition.${key}`,legacy:[`publisher.${key==='template_id'?'template':key.replaceAll('_','-')}`],ui:{advanced:true,help:'Lecturer artifact IDs. Configure the output composition; this extension does not start applications or servers.'}});
  choice('title_slide_style','Title slide style',[['plain','Plain'],['banner','Banner']],
    'Appearance',['slide','design-profile'],{target:'presentation',path:'appearance.titleSlideStyle',
    ui:{help:'Choose how the title is arranged. Clear the value to inherit the applicable style.'}});
  // add-inverse-slide-variant: a named colour treatment of a whole Slide; the Template declares which it supports.
  choice('slide_variant','Slide variant',SLIDE_VARIANTS,'Slide',['slide','publication','design-profile'],{target:'presentation',path:'appearance.slideVariant'});
  // add-date-format-setting: the form of a generated or fixed date in both outputs.
  choice('date_format','Date format',[['numeric','Numeric'],['iso','ISO'],['long-de','Long (German)'],['long-en','Long (English)'],['month-year-de','Month and year (German)'],['month-year-en','Month and year (English)']],
    'Metadata',['publication','design-profile'],{path:'metadata.dateFormat',
    ui:{help:'Choose how the date is written on Slides and in the PDF. Clear the value to use the Design profile’s format or the template default. A custom text is shown as typed.'}});
  // fill-slide-footer-from-publication: the three footer texts of the Slides, with placeholders.
  for(const side of ['left','center','right'])text('footer_'+side,'Footer '+side,'Footer',['publication','design-profile'],{target:'presentation',path:'footer.'+side});
  text('theme_id','Theme ID','Composition',['design-profile','publication'],{path:'composition.theme_id',ui:{advanced:true,help:'Exact Theme ID in the Lecturer app catalog. Leave unset to inherit the default.'}});
  choice('asset_mode','Asset mode',['copy','symlink','hybrid','auto'],'Composition',['design-profile','publication'],{path:'composition.assetMode',legacy:['publisher.asset-mode'],ui:{advanced:true}});

  schema.tags.push({key:'browser',name:'Block.Browser',parents:['block'],contexts:['slide'],properties:[],
    description:'Present up to three live pages side by side or in rows. Add Browser Panes or Groups as tabs.'});
  const browserField=(name,ui={})=>({target:'presentation',path:'browser.'+name,ui:{inline:true,...ui}});
  const containers=['browser','browser-pane'],entries=['group','browser-pane'];
  choice('browser_display','Browser display',['browser','focus','embed'],'Browser',containers,browserField('display'));
  choice('browser_size','Browser size',[['fill','Fill free space'],['fit','Fit to slide'],['custom','Custom']],'Browser',containers,browserField('size'));
  text('browser_height','Browser height','Browser',containers,{...browserField('height',{showWhen:eq('browser_size','custom')}),validation:'length'});
  choice('browser_initial','Initial placement',[['shown','Shown'],['tab','Tab only']],'Browser',entries,browserField('initial'));
  flag('browser_locked','Lock pane','Browser',entries,browserField('locked'));
  text('browser_session','Browser session','Browser',containers,browserField('session',{advanced:true,inline:false}));
  text('browser_page_key','Page key','Browser',['browser-pane'],browserField('pageKey',{advanced:true,inline:false}));
  choice('browser_source','Page source',[['website','Website'],['preview','Local preview'],['code-server','Code server'],['service','Service']],'Browser',['browser-pane'],browserField('source'));
  text('browser_service','Service ID','Browser',['browser-pane'],browserField('service'));
  choice('project_source','Project source',[['directory','Runtime directory'],['project','Workspace project']],'Browser',['browser-pane'],browserField('projectSource'));
  text('project_key','Project ID','Browser',['browser-pane'],browserField('projectKey'));
  choice('project_action','Project action',['replace','add','continue'],'Browser',['browser-pane'],browserField('projectAction'));
  text('project_step','Step','Browser',['browser-pane'],browserField('projectStep'));

  const existing={outputs:['publication.outputs','shared',['publish']],design_profile:['publication.profile','shared',[]],structure:['publication.structure','shared',['p.chapter-mode']],author:['metadata.author','shared',['author','b.author']],subtitle:['metadata.subtitle','shared',['b.subtitle']],date_label:['metadata.dateLabel','shared',['p.date']],date_mode:['metadata.dateMode','shared',[]],publication_date:['metadata.date','shared',[]],preset_id:['composition.preset','shared',['publisher.preset']],description:['metadata.description','shared',[]],numbering:['chapter.numbering','presentation',['p.chapter-enum','b.chapter-enum']],chapter_heading:['chapter.heading','presentation',['p.chapter-heading']],repeat_chapter_heading:['chapter.repeatHeading','presentation',['p.chapter-heading-repeat']],slide_type:['slide.type','presentation',['p.title-page']],slide_layout:['layout.mode','presentation',['p.layout']],placement:['layout.place','presentation',['p.place']],column_tracks:['layout.columns','presentation',['p.columns']],row_tracks:['layout.rows','presentation',['p.rows']],transition:['transition.effect','presentation',['p.transition']],visibility:['visibility','shared',['p.hidden','d.hidden','b.hidden']],presentation_visibility:['visibility','presentation',[]],document_visibility:['visibility','document',[]],reveal_effect:['reveal.effect','presentation',['p.fragment']],reveal_step:['reveal.step','presentation',['p.fragment-index']],child_reveal:['reveal.children','presentation',['p.fragment-no-children']],sequence_mode:['sequence.mode','presentation',['p.sequence']],advance_mode:['sequence.advance','presentation',[]],advance_interval:['sequence.interval','presentation',['p.sequence-delay']],animation_duration:['sequence.duration','presentation',['p.sequence-speed']],callout_kind:['legacy.calloutKind','shared',[]],quote_author:['quote.attribution','shared',['quote-author']],note_outputs:['note.outputs','shared',[]],browser_url:['browser.url','presentation',[]],domain_preset:['browser.domainPreset','presentation',[]],project_directory:['browser.project','presentation',[]],port:['browser.port','presentation',[]],icon:['browser.icon','presentation',[]],document_columns:['document.columns','document',['d.columns']],page_break:['document.pageBreak','document',['d.pagebreak']]};
  for(const [key,[path,target,legacy]]of Object.entries(existing))byKey(key).export={path,target,legacy};
  // Record spelling aliases as inputs to the future adapter, never as new fields.
  const aliases={
    reveal_step:['p.fragment-order','p.fragmentOrder'],child_reveal:['p.fragment-no-childen'],
    chapter_heading:['p.chapter-headings'],repeat_chapter_heading:['p.chapter-headings-repeat'],
    presentation_bullets:['p.bullet','p.top-bullets','p.nested-bullets','p.nested-bullet'],
    document_bullets:['d.bullet','d.keep-outline','d.keep_outline','d.top-bullets','d.nested-bullets','d.nested-bullet'],
    all_columns:['d.all_columns'],document_columns:['b.columns'],
    bibliography_enabled:['p.bibliography','d.bibliography'],bibliography_style:['p.bibliography-style','d.bibliography-style'],
    citation_style:['p.citation-key-style','d.citation-key-style'],
    slide_bibliography:['b.slide-bibliography','d.slide-bibliography'],slide_bibliography_style:['b.slide-bibliography-style','d.slide-bibliography-style'],
    figure_all_columns:['p.fig-both-cols','p.fig_both_cols','p.fig-all-columns','p.fig_all_columns','d.fig_both_cols','d.fig-all-columns','d.fig_all_columns'],
    figure_label:['p.fig_label','d.fig_label'],figure_reference:['p.fig_ref_text','d.fig_ref_text']
  };
  for(const [key,legacy]of Object.entries(aliases))byKey(key).export.legacy=[...new Set([...byKey(key).export.legacy,...legacy])];
  byKey('callout_kind').ui={showWhen:{property:'tone',exists:false},help:'Compatibility field for existing Callout tags. An explicit Tone takes precedence.'};
  schema.presets=[
    {key:'warning',label:'Warning',types:['block','group'],values:{view:'callout',tone:'warning'}},
    {key:'information',label:'Information',types:['block','group'],values:{view:'callout',tone:'info'}},
    {key:'success',label:'Success',types:['block','group'],values:{view:'callout',tone:'success'}},
    {key:'takeaway',label:'Key takeaway',types:['block','group'],values:{view:'statement',tone:'important'}},
    {key:'comparison',label:'Side-by-side comparison',types:['block','group','slide'],values:{slide_layout:'columns',layout_ratio:'equal'}},
    {key:'table-showcase',label:'Showcase table',types:['table'],values:{view:'table-showcase',table_columns:'equal'}}
  ];
}
