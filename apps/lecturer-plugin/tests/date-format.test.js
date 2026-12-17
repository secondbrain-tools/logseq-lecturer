// Date format of a Lecture (change add-date-format-setting): the field, its
// place in the ribbon, its choices shown as examples, and the month names that
// must equal those of the Lecturer app (apps/lecturer-app/app/authoring/dates.py).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import schema from '../config/schema.js';
import {inheritedPropertyKeys} from '../src/model.js';
import {ribbonModel,ribbonChoiceLabel,ribbonEmptyLabel,ribbonControl} from '../src/ribbon-model.js';
import {DATE_FORMATS,MONTHS,formatDateExample} from '../src/date-format.js';
import {authoringContract} from '../src/authoring-contract.js';

const make=(type,extra={})=>{
 const types=[];const visit=k=>{if(types.includes(k))return;types.push(k);schema.tags.find(t=>t.key===k).parents.forEach(visit);};visit(type);
 return {types,values:{$types:types,$content:[],...extra},all:schema.properties.filter(p=>inheritedPropertyKeys(schema,types).includes(p.key))};
};
const field=()=>schema.properties.find(p=>p.key==='date_format');
const EXAMPLES=['14.12.2026','2026-12-14','14. Dezember 2026','14 December 2026','Dezember 2026','December 2026'];

test('Date format is a shared field of Lecture and Design profile with six formats',()=>{
 const p=field();
 assert.deepEqual(p.choices.map(c=>c.key),['numeric','iso','long-de','long-en','month-year-de','month-year-en']);
 assert.deepEqual(DATE_FORMATS,p.choices.map(c=>c.key));
 assert.deepEqual(p.export,{target:'shared',path:'metadata.dateFormat',legacy:[]});
 for(const tag of ['publication','design-profile'])assert.ok(schema.tags.find(t=>t.key===tag).properties.includes('date_format'),tag);
 const contract=authoringContract(schema).fields.find(f=>f.key==='date_format');
 assert.deepEqual(contract.semantics.defaultScopes,['publication','design-profile']);
});

test('Date format follows the date mode in the Date group of the Lecture tab',()=>{
 const publication=ribbonModel(schema,make('publication'),{active:'tag'});
 const date=publication.groups.find(g=>g.label==='Date');
 assert.equal(date.fields.at(-1).key,'date_format');
 const custom=ribbonModel(schema,make('publication',{date_mode:'custom'}),{active:'tag'});
 assert.ok(custom.groups.find(g=>g.label==='Date').fields.some(f=>f.key==='date_format'));
});

test('Date format is offered in the Design tab of a Design profile',()=>{
 const design=ribbonModel(schema,make('design-profile'),{active:'appearance'});
 assert.ok(design.groups.find(g=>g.label==='Date')?.fields.some(f=>f.key==='date_format'));
});

test('Pick a format by its example',()=>{
 const today=new Date(2026,11,14);
 assert.deepEqual(DATE_FORMATS.map(f=>formatDateExample(today,f)),EXAMPLES);
 // The ribbon lists the six choices in a select whose options take these labels.
 assert.equal(ribbonControl(field(),{},{}).form,'list');
 const shown=field().choices.map(c=>({key:c.key,label:ribbonChoiceLabel(field(),c.key,c.label,undefined,{$today:today})}));
 assert.deepEqual(shown.map(c=>c.label),EXAMPLES);
 assert.equal(shown.find(c=>c.label==='14 December 2026').key,'long-en');
 assert.deepEqual(DATE_FORMATS.map(f=>formatDateExample(new Date(2027,4,3),f)),
  ['03.05.2027','2027-05-03','3. Mai 2027','3 May 2027','Mai 2027','May 2027']);
});

test('An unset Date format shows that a default applies, and its help names custom text',()=>{
 assert.equal(ribbonEmptyLabel(field()),'Default');
 assert.match(field().ui.help,/custom text is shown as typed/i);
});

test('The month names equal those of the Lecturer app',()=>{
 const source=fs.readFileSync(new URL('../../lecturer-app/app/authoring/dates.py',import.meta.url),'utf8');
 for(const language of ['de','en']){
  const tuple=new RegExp(`'${language}': \\(([^)]*)\\)`).exec(source)[1];
  assert.deepEqual([...tuple.matchAll(/'([^']+)'/g)].map(m=>m[1]),MONTHS[language],language);
 }
});
