import test from 'node:test';
import assert from 'node:assert/strict';
import schema from '../config/schema.js';
import {inheritedPropertyKeys} from '../src/model.js';
import {PRESENTATION_ONLY_LAYOUTS,linearControl,LINKED_SETTINGS,linkStates,visibleLinkedKeys,linkedRole,linkedEdit,linearInDocument,joinPlan,joinDescription,linkMembership} from '../src/ribbon-linking.js';

const all=type=>schema.properties.filter(p=>inheritedPropertyKeys(schema,[type,'block','node']).includes(p.key)&&!p.deprecated);
const setting=key=>LINKED_SETTINGS.find(s=>s.key===key);
const state=(stored,options)=>linkStates(all('block'),stored,options);

test('every linked setting is available on a Block and on a Slide',()=>{
  assert.deepEqual([...state({}).keys()],['layout','view','tone','bullets','caption']);
  const slide=schema.properties.filter(p=>inheritedPropertyKeys(schema,['slide','structure']).includes(p.key));
  assert.deepEqual([...linkStates(slide,{}).keys()],['layout','view','tone','bullets','caption']);
});

test('a setting without output-specific values is linked and shows one control',()=>{
  const links=state({view:'card'});
  assert.equal(links.get('view').state,'linked');
  assert.deepEqual([...visibleLinkedKeys(links.get('view'))],['view']);
  assert.deepEqual([...visibleLinkedKeys(links.get('bullets'))],['presentation_bullets']);
  const layout=visibleLinkedKeys(links.get('layout'));
  assert.ok(layout.has('layout_common')&&layout.has('document_layout')&&layout.has('shared_layout_gap'));
  assert.ok(!layout.has('slide_layout')&&!layout.has('layout_gap'));
});

test('content that stores only an output-specific value opens split without normalizing',()=>{
  const stored={slide_layout:'columns'},before=structuredClone(stored),link=state(stored).get('layout');
  assert.equal(link.state,'split');assert.deepEqual(stored,before);
  const visible=visibleLinkedKeys(link);assert.ok(visible.has('slide_layout')&&visible.has('document_layout')&&!visible.has('layout_common'));
  assert.equal(state({document_layout_gap:'large'}).get('layout').state,'split');
});

test('a document layout of Flow is Linear in document and does not split',()=>{
  const link=state({layout_common:'columns',document_layout:'flow'}).get('layout');
  assert.equal(link.state,'linked');assert.equal(link.linear,true);
  assert.equal(linkedRole(link,schema.properties.find(p=>p.key==='document_layout')),'linear');
  assert.equal(state({document_layout:'columns'}).get('layout').state,'split');
  assert.deepEqual(linearInDocument(true),[{key:'document_layout',input:'flow'}]);
  assert.deepEqual(linearInDocument(false),[{key:'document_layout',input:null}]);
});

test('Bullets is linked while both output fields are equal or absent',()=>{
  assert.equal(state({}).get('bullets').state,'linked');
  assert.equal(state({presentation_bullets:false,document_bullets:false}).get('bullets').state,'linked');
  assert.equal(state({presentation_bullets:false}).get('bullets').state,'split');
  assert.deepEqual(linkedEdit(setting('bullets'),false),[{key:'presentation_bullets',input:false},{key:'document_bullets',input:false}]);
});

test('Set per output and field search reveal the split controls without a write',()=>{
  assert.equal(state({view:'card'},{split:new Set(['view'])}).get('view').state,'split');
  assert.equal(state({},{revealed:new Set(['document_view'])}).get('view').state,'split');
  assert.equal(state({},{revealed:new Set(['document_bullets'])}).get('bullets').state,'split');
});

test('a linked edit writes the shared field only',()=>{
  assert.deepEqual(linkedEdit(setting('layout'),'columns'),[{key:'layout_common',input:'columns'}]);
  assert.deepEqual(linkedEdit(setting('tone'),null),[{key:'tone',input:null}]);
});

test('Join applies the presentation value: write first, then clear output values',()=>{
  const stored={presentation_tone:'warning',document_tone:'info'},link=state(stored).get('tone');
  assert.deepEqual(joinPlan(link,stored),[{key:'tone',input:'warning'},{key:'presentation_tone',input:null},{key:'document_tone',input:null}]);
  assert.equal(joinDescription(link),'Join: use warning for both outputs');
});

test('Join without a presentation value removes only the document value',()=>{
  const stored={view:'card',document_view:'callout'},link=state(stored).get('view');
  assert.deepEqual(joinPlan(link,stored),[{key:'document_view',input:null}]);
  assert.equal(link.joinValue,'card');
});

test('Join of a layout moves presentation options to shared and keeps Linear in document',()=>{
  const stored={slide_layout:'columns',layout_gap:'large',document_layout:'flow',document_layout_gap:'small'},link=state(stored).get('layout');
  assert.deepEqual(joinPlan(link,stored),[
    {key:'layout_common',input:'columns'},{key:'shared_layout_gap',input:'large'},
    {key:'slide_layout',input:null},{key:'layout_gap',input:null},{key:'document_layout_gap',input:null}]);
});

test('Join of Bullets writes the presentation value to the document field',()=>{
  const stored={presentation_bullets:false,document_bullets:true},link=state(stored).get('bullets');
  assert.deepEqual(joinPlan(link,stored),[{key:'document_bullets',input:false}]);
  assert.deepEqual(joinPlan(state({document_bullets:true}).get('bullets'),{document_bullets:true}),[{key:'document_bullets',input:null}]);
});

test('alignment and the stack position are not linked layout options',()=>{
  for(const key of ['halign','valign','layout_position'])assert.equal(linkMembership(schema.properties.find(p=>p.key===key)),null,key);
  assert.equal(linkMembership(schema.properties.find(p=>p.key==='document_placement')).role,'document');
});

test('Rows, Split-y and Centered stack are written for the presentation only',()=>{
  // Evidence 2026-12-06: each produces a document diagnostic and natural flow when shared.
  assert.deepEqual(linkedEdit(setting('layout'),'rows'),[{key:'slide_layout',input:'rows'}]);
  assert.deepEqual(linkedEdit(setting('layout'),'centered-stack',{layout_common:'columns'}),[{key:'slide_layout',input:'centered-stack'},{key:'layout_common',input:null}]);
  assert.deepEqual(linkedEdit(setting('layout'),'split-y',{}),[{key:'slide_layout',input:'split-y'}]);
  assert.ok(PRESENTATION_ONLY_LAYOUTS.has('rows')&&!PRESENTATION_ONLY_LAYOUTS.has('split-x'));
});

test('a presentation-only layout stays linked and the document is fixed to linear',()=>{
  // Decision 2026-12-07: the document stays linear for these layouts; the control does not split.
  const link=state({slide_layout:'rows'}).get('layout');
  assert.equal(link.state,'linked');assert.equal(link.presentationOnly,'rows');
  assert.deepEqual([...visibleLinkedKeys(link)].filter(k=>['layout_common','slide_layout','document_layout'].includes(k)).sort(),['document_layout','layout_common']);
  const {activate,...fixed}=linearControl(link,null);assert.equal(activate(),null);
  assert.deepEqual(fixed,{form:'toggle',icon:'document-lines',on:true,local:false,explicit:[],locked:'Always linear in the document for this layout'});
  assert.equal(linearControl(state({}).get('layout'),'flow').locked,undefined);
  assert.equal(state({slide_layout:'columns'}).get('layout').state,'split','other presentation layouts still split');
  assert.equal(state({slide_layout:'rows',layout_common:'columns'}).get('layout').state,'split','a shared value beside it still splits');
  assert.equal(state({slide_layout:'rows',document_layout:'columns'}).get('layout').state,'split','a document layout still splits');
  assert.equal(state({slide_layout:'rows',layout_gap:'large'}).get('layout').state,'split','presentation options still split');
});

test('a linked edit or reset from a presentation-only layout removes it after writing',()=>{
  assert.deepEqual(linkedEdit(setting('layout'),'columns',{slide_layout:'rows'}),[{key:'layout_common',input:'columns'},{key:'slide_layout',input:null}]);
  assert.deepEqual(linkedEdit(setting('layout'),null,{slide_layout:'rows'}),[{key:'slide_layout',input:null}]);
  assert.deepEqual(linkedEdit(setting('layout'),null,{}),[{key:'layout_common',input:null}]);
});

test('Join keeps a presentation-only layout for the presentation and makes the setting linked',()=>{
  const stored={slide_layout:'rows',layout_gap:'large',document_layout:'columns'},link=state(stored).get('layout');
  const plan=joinPlan(link,stored);
  assert.deepEqual(plan,[{key:'shared_layout_gap',input:'large'},{key:'layout_gap',input:null},{key:'document_layout',input:null}]);
  assert.equal(joinDescription(link,v=>v==='rows'?'Rows':v),'Join: use Rows for both outputs');
  const after={slide_layout:'rows',shared_layout_gap:'large'};assert.equal(state(after).get('layout').state,'linked');
});

test('Caption follows the presentation on Join, including an empty field',()=>{
  const paper={document_figure_caption:'Only in print'};
  const link=state(paper).get('caption');
  assert.equal(link.state,'split');
  assert.deepEqual([...visibleLinkedKeys(link)],['presentation_figure_caption','document_figure_caption']);
  assert.match(joinDescription(link),/remove the caption/);
  assert.deepEqual(joinPlan(link,paper),[{key:'document_figure_caption',input:null}]);
  const both={...paper,presentation_figure_caption:'Pairs'};
  assert.deepEqual(joinPlan(state(both).get('caption'),both),[
    {key:'figure_caption',input:'Pairs'},
    {key:'presentation_figure_caption',input:null},
    {key:'document_figure_caption',input:null}
  ]);
});
