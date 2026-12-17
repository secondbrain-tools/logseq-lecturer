/** Additive editor refinements. Keys remain stable; no content is migrated. */
import {SLIDE_VARIANTS} from './design-schema.js';
export function extendEditorSchema(schema) {
  schema.version=6;
  const attach=(tags,key)=>tags.forEach(t=>{const fields=schema.tags.find(x=>x.key===t).properties;if(!fields.includes(key))fields.push(key);});
  const add=(key,label,type,tags,path,extra={})=>{const {ui={},...rest}=extra;schema.properties.push({key,label,type,cardinality:'one',export:{target:'shared',path,legacy:[]},ui:{group:'Contents',order:35,inline:true,hideWhenEmpty:true,...ui},...rest});attach(tags,key);};
  const flag=(key,label,tags,path,ui)=>add(key,label,'checkbox',tags,path,{ui});
  const num=(key,label,tags,path,ui)=>add(key,label,'number',tags,path,{integer:true,min:1,max:9,ui});
  const choices=(key,label,tags,path,values,ui)=>add(key,label,'default',tags,path,{choices:values.map(([key,label])=>({key,label})),ui});
  const defaults=['publication','design-profile'],chapters=[...defaults,'chapter'];
  const chapterWhen={property:'chapter_contents',equals:true},docWhen={property:'document_contents',equals:true};
  flag('document_contents','Document contents',defaults,'contents.document.enabled',{emptyLabel:'Yes (default)',help:'Generate the document’s main table of contents after its title. This is independent of chapter overview slides. Generation requires the later Lecturer integration.'});
  num('document_contents_depth','Document contents depth',defaults,'contents.document.depth',{showWhen:docWhen,help:'Maximum heading depth in the document’s main table of contents. 1 lists chapters; larger values include subsections.'});
  flag('chapter_contents','Show contents',chapters,'contents.chapter.enabled',{help:'Generate a chapter overview at the beginning of this chapter on export. On a lecture this is the default for its chapters; a chapter can override it.'});
  choices('chapter_contents_outputs','Chapter contents outputs',chapters,'contents.chapter.outputs',[['presentation','Presentation'],['document','Document'],['both','Both outputs']],{showWhen:chapterWhen,emptyLabel:'Presentation (default)',help:'Where the generated chapter overview appears. Presentation is the default. Document chapter overviews are optional and separate from the document’s main contents.'});
  num('chapter_contents_depth','Chapter contents depth',chapters,'contents.chapter.depth',{showWhen:chapterWhen,help:'How many heading levels to include in a generated chapter overview. Default: 1.'});
  flag('chapter_contents_highlight','Highlight chapter in overview',chapters,'contents.chapter.highlight',{showWhen:chapterWhen,emptyLabel:'Yes (default)',help:'Emphasize the current chapter in a presentation overview. Enabled by default; has no navigation highlight in a static document.'});
  add('chapter_contents_image','Contents image','default',chapters,'contents.chapter.image',{ui:{showWhen:chapterWhen,help:'Optional image asset path or URL for the generated overview. Leave empty for a text-only TOC. The editor does not fetch the asset.'}});
  const positions=[['left','Image left'],['right','Image right'],['above','Image above'],['below','Image below'],['background','Background image']];
  choices('chapter_contents_image_position','Contents image position',chapters,'contents.chapter.imagePosition',positions,{showWhen:{all:[chapterWhen,{property:'chapter_contents_image',exists:true}]},emptyLabel:'Image right (default)',help:'Place the optional image beside or around the TOC. A background image must keep the TOC readable.'});
  choices('contents_scope','Contents scope',['contents'],'contents.scope',[['publication','Whole lecture'],['chapter','Current chapter']],{help:'A Contents block can list the whole lecture or just its containing chapter. A chapter must exist for Current chapter.'});
  choices('contents_outputs','Contents outputs',['contents'],'contents.outputs',[['presentation','Presentation'],['document','Document'],['both','Both outputs']],{help:'Restrict this explicitly placed Contents block to one output, or include it in both.'});
  add('presentation_contents_depth','Contents block presentation depth','number',['contents'],'contents.depth',{integer:true,min:1,max:9,export:{target:'presentation',path:'contents.depth',legacy:[]},ui:{help:'Heading depth in an explicitly placed presentation TOC. Default: 1. The existing Contents depth field continues to control document output.'}});
  add('contents_image','Contents block image','default',['contents'],'contents.image',{ui:{help:'Optional image asset path or URL for this Contents block. Use a normal image sibling in a Columns layout for a fully custom TOC slide.'}});
  choices('contents_image_position','Contents block image position',['contents'],'contents.imagePosition',positions,{showWhen:{property:'contents_image',exists:true},help:'Where the image appears relative to this explicitly placed TOC.'});
  const modes=[['off','Off'],['roadmap','Presentation roadmap'],['chapter-contents','Chapter contents'],['both','Both']];
  const layouts=[['side-by-side','Side by side'],['stacked','Stacked']];
  for(const [prefix,path,tags,label,help] of [
    ['chapter_start','contents.chapterStart',chapters,'Chapter-start slide','Choose which lists open a Chapter in the presentation. Use defaults to follow the Lecture or Design profile and fall back to the existing chapter overview settings.'],
    ['presentation_contents','contents.presentation',['contents'],'Presentation contents','Choose which lists this block shows in the presentation. Use saved scope to keep the existing list. Chapter contents and Both require a containing Chapter.'],
  ]) {
    const mode=prefix+'_mode';
    const addPresentation=(setting,fieldLabel,values,ui)=>add(prefix+'_'+setting,fieldLabel,values?'default':'checkbox',tags,path+'.'+setting,{
      ...(values&&{choices:values.map(([key,label])=>({key,label}))}),
      export:{target:'presentation',path:path+'.'+setting,legacy:[]},ui
    });
    addPresentation('mode',label,modes,{order:30,help});
    if(prefix==='chapter_start')addPresentation('variant','Chapter-start variant',SLIDE_VARIANTS,{
      order:30,showWhen:{any:[...modes.filter(([key])=>key!=='off').map(([key])=>({property:mode,equals:key})),{property:mode,exists:false}]},
      help:'Colours of the generated Chapter-start Slides. Inverse swaps the text colour and the background of the Theme. Clear the value to follow the Lecture, its Design profile and then the Slide variant of the Lecture.'
    });
    addPresentation('layout',label+' layout',layouts,{
      order:31,showWhen:{property:mode,equals:'both'},help:'Arrange the roadmap before Chapter contents. Side by side stacks the lists when space is limited.'
    });
    addPresentation('highlight',label+' highlight',null,{
      order:32,showWhen:{any:[{property:mode,equals:'roadmap'},{property:mode,equals:'both'}]},
      help:'Mark the containing Chapter as current in the roadmap. The default is Yes.'
    });
    for(const [list,key,fieldLabel,order] of [
      ['roadmap','roadmap','Roadmap heading',33],
      ['chapter-contents','chapterContents','Chapter contents heading',34],
    ]) {
      const property=prefix+'_'+list.replace('-','_')+'_heading';
      const relevant=[{property:mode,equals:list},{property:mode,equals:'both'}];
      if(prefix==='chapter_start')relevant.push({property:mode,exists:false});
      const exportPath=path+'.'+key+'Heading';
      add(property,fieldLabel,'default',tags,exportPath,{
        export:{target:'presentation',path:exportPath,legacy:[]},
        ui:{order,trim:true,showWhen:{any:relevant},
          help:'Set the heading above this list. Clear the field to use the applicable default heading.'}
      });
    }
  }
  const chapterImage=schema.properties.find(p=>p.key==='chapter_contents_image');
  const chapterImagePosition=schema.properties.find(p=>p.key==='chapter_contents_image_position');
  // The shared image can be set even when the automatic presentation mode is inherited.
  delete chapterImage.ui.showWhen;
  chapterImage.ui.help='Optional image for the chapter-start lists and any enabled document chapter contents.';
  chapterImagePosition.ui.showWhen={property:'chapter_contents_image',exists:true};
  attach(['publication','design-profile'],'numbering');
  add('document_heading_numbering','Document heading numbering','default',defaults,'document.headingNumbering',{
    export:{target:'document',path:'document.headingNumbering',legacy:[]},
    choices:[{key:'none',label:'None'},{key:'chapters',label:'Chapters only'},{key:'sections',label:'Chapters + sections'}],
    ui:{group:'Document',glyph:'hash',help:'Number PDF headings and their contents entries. Clear this setting to follow the Design profile.'}
  });
  const numbering=schema.properties.find(p=>p.key==='numbering');
  numbering.previousLabels=['Numbering'];numbering.label='Chapter numbering';
  numbering.ui={...numbering.ui,group:'Lecture',advanced:true,help:'Lecture-wide chapter numbering style. A value on an individual chapter is a compatibility override; leave it unset to follow the lecture.'};
  schema.authoring.contents={document:{placement:'after-title',enabledField:'document_contents',depthField:'document_contents_depth',defaultEnabled:true,defaultDepth:2},chapter:{placement:'chapter-start',enabledField:'chapter_contents',defaultOutputs:'presentation',defaultDepth:1,defaultHighlight:true,defaultImagePosition:'right',chapterOverridesPublication:true},explicitBlock:{type:'contents',avoidDuplicateAutomaticOverview:true,suppressPerOutput:true,publicationBlockReplacesMainDocumentContents:true},exportIntegration:'qualified'};
  schema.authoring.firstSlide={scope:'publication',order:'outline',startValue:'title',apply:'missing-on-tag-or-explicit-initialization',unknown:'no-write',reorder:'preserve-authored-type'};
}
