import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import definition from '../apps/lecturer-plugin/config/schema.js';
import {resolveSchema,PLUGIN_ID} from '../apps/lecturer-plugin/src/model.js';
import {authoringContract} from '../apps/lecturer-plugin/src/authoring-contract.js';
import {sourceRecordContract} from '../apps/lecturer-plugin/src/source-record-contract.js';
const schema=await resolveSchema(definition);
const runtimeRoot = new URL('../apps/lecturer-app/app/contracts/', import.meta.url);
const runtimeManifest = JSON.parse(await fs.readFile(new URL('manifest.json', runtimeRoot), 'utf8'));
const revisions = await Promise.all((runtimeManifest.authoringExtensions ?? []).map(async name =>
 JSON.parse(await fs.readFile(new URL(name, runtimeRoot), 'utf8'))));
const approved = Object.assign({}, ...revisions.map(revision => revision.producerProjections));
const candidate = revisions.at(-1)?.candidateProducerProjections;
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
for(const [name,value] of Object.entries({'schema-manifest.json':schema,'authoring-contract.json':authoringContract(schema),'source-record-contract.json':sourceRecordContract(schema)})) {
 const bytes=JSON.stringify({pluginId:PLUGIN_ID,...value},null,2)+'\n';
 const published = await fs.readFile(new URL('../apps/lecturer-plugin/docs/'+name,import.meta.url));
 if (digest(published) !== approved[name]) throw Error('Unapproved producer projection revision: '+name);
 if (candidate) {
  if (digest(bytes) !== candidate[name]) throw Error('Candidate producer projection drift: '+name);
  continue;
 }
 const expected=JSON.parse(bytes);
 const actual=JSON.parse(published);
 if(!isDeepStrictEqual(actual,expected))throw Error('Producer projection drift: '+name+'; explicitly export/review contracts before distribution');
}
const producer = authoringContract(schema);
const producerFields = new Map(producer.fields.map(field => [field.key, field]));
const producerTypes = new Map(producer.types.map(type => [type.key, type]));
// Fields added or revised by projected revisions must match the producer in
// their final state; a later revision may retire or relabel an earlier field
// (ADR-suite-011).
const appFields = new Map();
const appTypes = new Map();
for (const revision of revisions) {
 if (!revision.producerProjections && !revision.candidateProducerProjections) continue;
 for (const {owner, after, keys} of revision.insertProperties ?? []) {
  for (const type of appTypes.values()) {
   if (owner && owner !== type.key) continue;
   const added = keys.filter(key => revision.fields.some(f => f.key === key && f.allowedTypes.includes(type.key)));
   if (!added.length) continue;
   const index = type.properties.indexOf(after);
   if (index < 0) throw new Error('Missing property insertion point: '+after);
   type.properties.splice(index + 1, 0, ...added);
  }
 }
 for (const type of revision.types) appTypes.set(type.key, type);
 // A later revision that adds a type extends the fields of the earlier ones.
 for (const {key, allowedTypes = [], choices = []} of revision.extendFields ?? []) {
  const field = appFields.get(key);
  if (field) appFields.set(key, {...field, allowedTypes: [...field.allowedTypes, ...allowedTypes],
   ...(choices.length ? {choices: [...(field.choices ?? []), ...choices]} : {})});
 }
 for (const field of [...revision.fields, ...(revision.reviseFields ?? [])]) appFields.set(field.key, field);
}
for (const [key, type] of appTypes) {
 if (!isDeepStrictEqual(type, JSON.parse(JSON.stringify(producerTypes.get(key) ?? null)))) {
  throw new Error('Active Lecturer app type differs from the producer: '+key);
 }
}
for (const [key, field] of appFields) {
 const producerField = producerFields.get(key);
 if (!producerField || !isDeepStrictEqual(field, JSON.parse(JSON.stringify(producerField)))) {
  throw new Error(`Active Lecturer app field differs from the producer: ${key}`);
 }
}
console.log('Current producer projections match source and approved Lecturer app fields');
