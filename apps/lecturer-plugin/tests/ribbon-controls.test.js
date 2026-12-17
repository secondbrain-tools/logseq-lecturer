import test from 'node:test';
import assert from 'node:assert/strict';
import schema from '../config/schema.js';
import {ribbonControl,ribbonFallback,ribbonFieldLabel,ribbonFieldSize,ribbonRetiredValues} from '../src/ribbon-model.js';
import {authoredTitle,KEY_PREFIX} from '../src/model.js';
import {GLYPHS} from '../config/glyphs.js';
import {completeLength,validateAuthoringValue} from '../src/authoring-contract.js';
import {inputConstraintHelp} from '../src/property-help.js';
const p=key=>schema.properties.find(p=>p.key===key);

test('control form follows the kind of value',()=>{
  for(const [key,form] of [['hide_footer','toggle'],['include_in_toc','toggle'],['media_fit','toggle'],['slide_type','segments'],['visibility','segments'],
    ['media_align','segments'],['presentation_media_size','segments'],['sequence_mode','segments'],['slide_layout','gallery'],['layout_common','gallery'],
    ['tone','swatches'],['halign','grid'],['valign','grid'],['view','segments'],['transition','list'],['reveal_effect','list'],['block_type','list'],['figure_caption',null]])
    assert.equal(ribbonControl(p(key),{}).form,form,key);
});

test('header visibility segments are named pictograms without a default suffix',()=>{
  for(const values of [{},{$types:['slide'],slide_type:'title'},{visibility:'hidden'}]){
    const options=ribbonControl(p('visibility'),values).options;
    assert.deepEqual(options.map(o=>o.label),['Always','Presentation only','Document only','Hidden']);
    assert.deepEqual(options.map(o=>o.icon),['output-both','output-presentation','output-document','eye-off']);
    for(const option of options)assert.ok(GLYPHS[option.icon],option.icon);
  }
  assert.equal(ribbonControl(p('slide_type'),{}).options.some(o=>o.icon),false);
});

test('a native title that repeats the property key is not an authored label',()=>{
  const color=p('slide_background'),titled=title=>({'block/title':title});
  for(const title of [KEY_PREFIX+'slide_background','slide_background',' '+KEY_PREFIX.toUpperCase()+'SLIDE_BACKGROUND '])assert.equal(authoredTitle(color,titled(title)),'',title);
  assert.equal(authoredTitle({...color,apiKey:'custom_prefix_slide_background'},titled('custom_prefix_slide_background')),'');
  assert.equal(authoredTitle(color,titled('Hintergrund')),'Hintergrund');
  assert.equal(authoredTitle(color,null),'');
  assert.equal(ribbonFieldLabel(color,authoredTitle(color,titled(KEY_PREFIX+'slide_background'))||color.label),'Background color');
  assert.equal(ribbonFieldLabel(color,authoredTitle(color,titled('Hintergrund'))||color.label),'Hintergrund');
});

test('inputs ask for a width class that fits their kind of value',()=>{
  for(const key of ['margin','padding','margin_top','font_size','slide_background','block_background','document_columns'])assert.equal(ribbonFieldSize(p(key)),'short',key);
  for(const key of ['figure_caption','subtitle','date_label','chapter_start_roadmap_heading'])assert.equal(ribbonFieldSize(p(key)),'prose',key);
  assert.equal(ribbonFieldSize(p('port')),'code');
  for(const key of ['author','source_doi'])assert.equal(ribbonFieldSize(p(key)),'name',key);
  for(const key of ['publication_date','design_profile','hide_footer'])assert.equal(ribbonFieldSize(p(key)),null,key);
});

test('a toggle without a local value shows the neutral fallback and stores its opposite',()=>{
  const footer=ribbonControl(p('hide_footer'),{});
  assert.deepEqual([footer.on,footer.local,footer.invert,footer.activate()],[true,false,true,'true']);
  const hidden=ribbonControl(p('hide_footer'),{hide_footer:true});
  assert.deepEqual([hidden.on,hidden.local,hidden.activate()],[false,true,null]);
  const shown=ribbonControl(p('hide_footer'),{hide_footer:false});
  assert.deepEqual([shown.on,shown.local,shown.activate()],[true,true,null]);
  assert.deepEqual(footer.explicit.map(e=>[e.input,e.label]),[['true','Hide'],['false','Show']]);
});

test('a toggle whose default can come from a profile shows no concrete fallback',()=>{
  assert.equal(ribbonFallback(p('slide_bibliography'),{}),null);
  const sources=ribbonControl(p('slide_bibliography'),{});assert.equal(sources.on,null);assert.equal(sources.activate(),'true');
});

test('segments, gallery and swatches toggle the stored option and keep the fallback neutral',()=>{
  const visibility=ribbonControl(p('visibility'),{});
  assert.deepEqual([visibility.fallback,visibility.local,visibility.activate('show'),visibility.activate('hidden')],['show',false,'show','hidden']);
  const title=ribbonControl(p('visibility'),{$types:['slide'],slide_type:'title'});assert.equal(title.fallback,'presentation');
  const stored=ribbonControl(p('visibility'),{visibility:'show'});assert.equal(stored.activate('show'),null);
  const layout=ribbonControl(p('layout_common'),{});assert.equal(layout.fallback,'flow');assert.equal(layout.activate('columns'),'columns');
  assert.ok(ribbonControl(p('tone'),{}).options.some(o=>o.key==='warning'));
});

test('stored Inherit and unknown values are local, unselected and preserved',()=>{
  const inherit=ribbonControl(p('transition'),{transition:'inherit'});assert.equal(inherit.form,'list');
  const numbering=ribbonControl(p('placement'),{placement:'inherit'});
  assert.equal(numbering.form,'segments');assert.equal(numbering.local,true);assert.equal(numbering.unknown,true);
  assert.ok(!numbering.options.some(o=>o.key==='inherit'));
});

test('Crop to fill stores cover and clears on the second activation',()=>{
  const off=ribbonControl(p('media_fit'),{});assert.deepEqual([off.on,off.activate()],[false,'cover']);
  const on=ribbonControl(p('media_fit'),{media_fit:'cover'});assert.deepEqual([on.on,on.activate()],[true,null]);
  assert.equal(ribbonControl(p('media_fit'),{media_fit:'natural'}).unknown,true);
});

test('a plain number in a length field is completed to em',()=>{
  const width=p('presentation_media_width'),height=p('document_media_max_height');
  assert.equal(completeLength(width,'18'),'18em');assert.equal(completeLength(height,' 20 '),'20em');assert.equal(completeLength(width,'1.5'),'1.5em');
  for(const text of ['60%','0','auto','18em','calc(1em + 2px)','18 furlongs'])assert.equal(completeLength(width,text),text);
  assert.equal(completeLength(p('font_scale'),'18'),'18');assert.equal(completeLength(p('margin'),'18'),'18');
  assert.doesNotThrow(()=>validateAuthoringValue(width,completeLength(width,'18')));
  assert.throws(()=>validateAuthoringValue(width,completeLength(width,'18 furlongs')));
  assert.match(inputConstraintHelp(width),/plain number is read as em/);
});

test('Outputs is two toggles without No outputs, and the last output that is on stays on',()=>{
  const unset=ribbonControl(p('outputs'),{});
  assert.equal(unset.form,'outputs');assert.deepEqual(unset.options.map(o=>[o.key,o.icon,o.on,o.locked]),[['presentation','output-presentation',true,null],['document','output-document',true,null]]);
  assert.equal(unset.local,false);assert.equal(unset.word,'Both · default');assert.ok(!unset.options.some(o=>o.key==='none'));
  assert.deepEqual(unset.activate('document'),['presentation']);
  const only=ribbonControl(p('outputs'),{},['presentation']);
  assert.equal(only.word,'Presentation only');assert.ok(only.options.find(o=>o.key==='presentation').locked);assert.equal(only.activate('presentation'),undefined);
  assert.deepEqual(only.activate('document'),['presentation','document']);
  const none=ribbonControl(p('outputs'),{},['none']);
  assert.equal(none.none,true);assert.ok(none.options.every(o=>!o.on&&!o.locked));assert.equal(none.word,'No outputs');assert.deepEqual(none.activate('document'),['document']);
});
test('a number with at most five integer values, Structure and Date are segmented controls',()=>{
  const columns=ribbonControl(p('document_columns'),{},2);
  assert.equal(columns.form,'segments');assert.deepEqual(columns.options.map(o=>o.key),['1','2']);assert.equal(columns.value,'2');
  assert.equal(columns.activate('2'),null);assert.equal(ribbonControl(p('document_columns'),{}).activate('2'),'2');
  const structure=ribbonControl(p('structure'),{});assert.deepEqual(structure.options.map(o=>o.icon),['structure-flat','structure-chapters']);
  for(const icon of ['structure-flat','structure-chapters','document-lines','column-break','span-columns'])assert.ok(GLYPHS[icon],icon);
  const date=ribbonControl(p('date_mode'),{});assert.equal(date.form,'segments');assert.deepEqual(date.options.map(o=>o.label),['Auto','Date','Text','None']);
  assert.deepEqual(date.options.map(o=>o.key),['generation','fixed','custom','none'],'native choices are unchanged');
  for(const [key,icon]of [['page_break','page-break'],['column_break','column-break'],['all_columns','span-columns']])assert.equal(ribbonControl(p(key),{}).icon,icon,key);
});
test('retired values are listed with name and value, read-only',()=>{
  const items=ribbonRetiredValues(schema,[{code:'RETIRED_NATIVE_FIELD',key:'position'},{code:'RETIRED_NATIVE_TYPE',key:'x'}],{position:'left: 2em'});
  assert.deepEqual(items,[{key:'position',label:'Custom block position',value:'left: 2em',kind:'field'}]);
});

test('a retired Tone is inspectable without adding a fourteenth button',()=>{
  const control=ribbonControl(p('tone'),{tone:'caution'});
  assert.equal(control.unknown,true);
  assert.equal(control.options.length,13);
  assert.equal(control.activate('warning'),'warning');
});

test('every Tone control uses the same SVG catalog and independent Theme fields',async()=>{
  const {TONE_ICONS}=await import('../config/tone-icons.js');
  const tones=Object.keys(TONE_ICONS);
  for(const field of ['tone','presentation_tone','document_tone','default_block_tone']){
    const control=ribbonControl(p(field));
    assert.deepEqual(control.options.map(c=>c.key),tones);
  }
  for(const tone of tones.slice(1))assert.equal(p('theme_'+tone).export.path,'theme.tones.'+tone);
});
