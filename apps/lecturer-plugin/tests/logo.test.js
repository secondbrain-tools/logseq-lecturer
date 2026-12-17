// Logo block of a Design profile (change place-logos-in-template-slots): the type, its two
// fields, where the type is offered and what its editor shows.
import test from 'node:test';
import assert from 'node:assert/strict';
import schema from '../config/schema.js';
import {resolveSchema,inheritedPropertyKeys,entityId,entityIdent,entityUuid,attr} from '../src/model.js';
import {authoringContract} from '../src/authoring-contract.js';
import {availableChoices} from '../src/field-ui.js';
import {outlineModel,saveOutlineField,typeContext} from '../src/outline-fields.js';
import {ribbonModel,ribbonControl,ribbonFieldLabel} from '../src/ribbon-model.js';
import {SchemaInstaller} from '../src/installer.js';
import {MemoryGateway,MemoryStore} from './mock-gateway.js';

const field=key=>schema.properties.find(p=>p.key===key);

test('Logo is a Block type of a Design profile with two choices and no path field',()=>{
 const tag=schema.tags.find(t=>t.key==='logo'),contract=authoringContract(schema);
 assert.equal(tag.name,'DesignProfile.Logo');assert.equal(tag.selectorLabel,'Logo');
 assert.deepEqual([tag.parents,tag.contexts,tag.properties],[['block'],['design-profile'],['logo_use','logo_slides']]);
 for(const [key,path,choices]of [
  ['logo_use','logo.use',[['all','All'],['title','Title Slide'],['corner','Corner']]],
  ['logo_slides','logo.slides',[['all','All'],['light','Light'],['dark','Dark']]]]){
  assert.deepEqual(field(key).choices.map(c=>[c.key,c.label]),choices);
  assert.deepEqual(field(key).export,{target:'shared',path,legacy:[]});
  const record=contract.fields.find(f=>f.key===key);
  assert.deepEqual(record.allowedTypes,['logo']);
  assert.deepEqual(record.semantics.defaults.effective,{kind:'value',value:'all'});
  assert.ok(field(key).ui.help.length>60,key);
 }
});

test('The type is offered directly under a Design profile only, and a stored type stays visible',()=>{
 const offered=(context,stored)=>availableChoices(field('block_type'),{$context:context},stored).some(c=>c.key==='logo');
 assert.equal(offered(['design-profile','configuration']),true);
 for(const context of [undefined,[],['slide','structure'],['chapter'],['publication']])assert.equal(offered(context),false,String(context));
 assert.equal(offered(['slide'],'logo'),true);
 assert.equal(availableChoices(field('block_type'),{$context:['slide']}).some(c=>c.key==='slide-background'),true);
});

const open=async()=>{
 const resolved=await resolveSchema(schema),gateway=new MemoryGateway(),installer=new SchemaInstaller(gateway,resolved,new MemoryStore());
 await installer.install('ll.');const inv=await installer.inventory();
 const tag=key=>entityId(inv.tags.get(key)),put=(title,parent,...tags)=>gateway.insert({'block/title':title,'block/tags':tags.map(tag),...(parent?{'block/parent':entityId(parent)}:{})});
 const profile=put('Lecture design',null,'design-profile');
 const save=async(node,key,input)=>{const session=await installer.session();return saveOutlineField({gateway,installer,schema:resolved,inv,graph:session.token,key,input,
  model:await outlineModel(await gateway.block(entityUuid(node)),resolved,inv,gateway,await gateway.parentEdges())});};
 return {gateway,inv,put,profile,save,schema:resolved,model:async node=>outlineModel(await gateway.block(entityUuid(node)),resolved,inv,gateway,await gateway.parentEdges())};
};

test('An image under a Design profile becomes a Logo: only the type is stored',async()=>{
 const {gateway,inv,put,profile,save,model}=await open();
 const title='![Mark](../assets/mark.svg)',image=put(title,profile,'block');
 assert.ok((await model(image)).values.$context.includes('design-profile'));
 await save(image,'block_type','logo');
 const stored=await gateway.block(entityUuid(image));
 assert.equal(stored['block/title'],title);
 for(const key of ['logo_use','logo_slides'])assert.equal(attr(stored,entityIdent(inv.properties.get(key)))??null,null,key);
 const after=await model(image);
 assert.equal(after.values.block_type,'logo');
 const ribbon=ribbonModel(schema,after,{active:'tag'});
 assert.deepEqual(ribbon.tabs.map(t=>t.label),['Logo']);
 assert.deepEqual(ribbon.groups.flatMap(g=>g.fields.map(f=>[f.key,ribbonFieldLabel(f)])),[['logo_use','Use for'],['logo_slides','Slides']]);
});

test('Each control shows All until a value is stored, and Reset removes the value',async()=>{
 const {put,profile,save,model}=await open(),first=put('![Mark](../assets/mark.svg)',profile,'logo'),second=put('![White mark](../assets/white.svg)',profile,'logo');
 await save(first,'logo_use','title');await save(second,'logo_slides','dark');
 const one=(await model(first)).storedValues,two=(await model(second)).storedValues;
 assert.deepEqual([one.logo_use,one.logo_slides??null,two.logo_use??null,two.logo_slides],['title',null,null,'dark']);
 const control=ribbonControl(field('logo_slides'),one,one.logo_slides);
 assert.deepEqual([control.form,control.options.map(o=>o.label),control.local,control.fallback],['segments',['All','Light','Dark'],false,'all']);
 assert.equal(ribbonControl(field('logo_use'),one,'title').activate('title'),null);
 await save(first,'logo_use',null);
 assert.equal((await model(first)).storedValues.logo_use??null,null);
});

test('A block inside a Slide, and a block deeper on the profile page, have no Design profile context',async()=>{
 const {gateway,inv,put,profile}=await open(),edges=await gateway.parentEdges();
 const slide=put('Slide',null,'slide'),inside=put('![Mark](../assets/mark.svg)',slide,'block');
 const note=put('Notes',profile),deeper=put('![Mark](../assets/mark.svg)',note,'block');
 assert.ok(!(await typeContext(inside,inv,edges,gateway)).includes('design-profile'));
 assert.deepEqual(await typeContext(deeper,inv,edges,gateway),[]);
});

test('A Logo keeps the fields of every other Block type out of its editor',()=>{
 assert.ok(inheritedPropertyKeys(schema,['logo']).includes('view'));
 const types=['logo','block','node'],values={$types:types,$content:['image'],view:'card'};
 const all=schema.properties.filter(p=>inheritedPropertyKeys(schema,types).includes(p.key));
 assert.deepEqual(ribbonModel(schema,{types,values,storedValues:values,all},{active:'appearance'}).tabs.map(t=>t.key),['tag']);
});
